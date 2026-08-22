import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivityLogService } from '../../common/services/activity-log.service';
import type { RequestUser } from '../../common/permissions';
import { actionKey } from '../../common/access/catalog';
import type { CreateRoleDto, UpdateRoleDto } from '../dto/identity.dto';

/**
 * The permission that gates the permissions screen itself. Losing every
 * assigned role that holds it locks the whole system out with no way back
 * short of editing the database by hand.
 */
const MANAGE_PERMISSIONS = actionKey('permissions.manage');

/**
 * Roles and their permission grants.
 *
 * The core of product.md's configurable permission system: roles are rows, not
 * an enum, and the four seeded defaults are ordinary records an admin can
 * rename or re-scope. `isSystemDefault` marks them so the UI can warn before
 * changing one — it does not make them immutable, which is the point.
 *
 * The one structural protection here is against lockout: the last role holding
 * the permissions-management action cannot have it removed, or be deleted,
 * because doing so would leave nobody able to administer the system and no way
 * back in short of editing the database by hand.
 */
@Injectable()
export class RolesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLog: ActivityLogService,
  ) {}

  async findAll() {
    const roles = await this.prisma.role.findMany({
      orderBy: [{ isSystemDefault: 'desc' }, { name: 'asc' }],
      include: {
        rolePermissions: { include: { permission: true } },
        _count: { select: { userRoles: true } },
      },
    });
    return roles.map((role) => this.present(role));
  }

  async findOne(id: string) {
    const role = await this.prisma.role.findUnique({
      where: { id },
      include: {
        rolePermissions: { include: { permission: true } },
        _count: { select: { userRoles: true } },
      },
    });
    if (!role) throw new NotFoundException(`Role ${id} not found`);
    return this.present(role);
  }

  async create(dto: CreateRoleDto, actor: RequestUser) {
    const clash = await this.prisma.role.findUnique({ where: { name: dto.name } });
    if (clash) throw new ConflictException(`A role named '${dto.name}' already exists`);

    const role = await this.prisma.role.create({
      data: {
        name: dto.name,
        descriptionAr: dto.descriptionAr ?? null,
        descriptionEn: dto.descriptionEn ?? null,
        // Only the seed creates system defaults; anything made through the API
        // is a custom role.
        isSystemDefault: false,
        rolePermissions: dto.permissions?.length
          ? { create: await this.permissionCreateRows(dto.permissions) }
          : undefined,
      },
      include: {
        rolePermissions: { include: { permission: true } },
        _count: { select: { userRoles: true } },
      },
    });

    await this.activityLog.record({
      category: 'USERS_ROLES',
      action: 'role_created',
      entityType: 'Role',
      entityId: role.id,
      entityLabel: role.name,
      actor,
      after: { name: role.name, permissions: dto.permissions ?? [] },
    });

    return this.present(role);
  }

  async update(id: string, dto: UpdateRoleDto, actor: RequestUser) {
    const existing = await this.findOne(id);

    if (dto.name && dto.name !== existing.name) {
      // Built-in roles keep their name. Their *permissions* stay fully editable
      // — that's the point of them — but the name is an anchor: renaming
      // "Admin" to something else makes the system harder to reason about for
      // no gain, and a custom role can always be created instead.
      if (existing.isSystemDefault) {
        throw new ConflictException(
          `'${existing.name}' is a built-in role and cannot be renamed. ` +
            'You can change what it is allowed to do, or create a custom role.',
        );
      }
      const clash = await this.prisma.role.findUnique({ where: { name: dto.name } });
      if (clash) throw new ConflictException(`A role named '${dto.name}' already exists`);
    }

    const role = await this.prisma.role.update({
      where: { id },
      data: {
        name: dto.name ?? existing.name,
        descriptionAr: dto.descriptionAr ?? existing.descriptionAr,
        descriptionEn: dto.descriptionEn ?? existing.descriptionEn,
      },
      include: {
        rolePermissions: { include: { permission: true } },
        _count: { select: { userRoles: true } },
      },
    });

    await this.activityLog.record({
      category: 'USERS_ROLES',
      action: 'role_updated',
      entityType: 'Role',
      entityId: role.id,
      entityLabel: role.name,
      actor,
      before: { name: existing.name, descriptionEn: existing.descriptionEn },
      after: { name: role.name, descriptionEn: role.descriptionEn },
    });

    return this.present(role);
  }

  /**
   * Replaces a role's permission set wholesale.
   *
   * Product.md wants the before/after recorded for this specifically — changing
   * what a role can do is one of the highest-consequence actions in the system,
   * and "who widened Editor's permissions and when" has to be answerable.
   */
  async setPermissions(id: string, permissions: string[], actor: RequestUser) {
    const existing = await this.findOne(id);
    await this.assertNotRemovingLastAdmin(id, permissions);

    const rows = await this.permissionCreateRows(permissions);

    await this.prisma.$transaction([
      this.prisma.rolePermission.deleteMany({ where: { roleId: id } }),
      ...rows.map((row) =>
        this.prisma.rolePermission.create({ data: { roleId: id, permissionId: row.permissionId } }),
      ),
    ]);

    await this.activityLog.record({
      category: 'USERS_ROLES',
      action: 'role_permissions_changed',
      entityType: 'Role',
      entityId: id,
      entityLabel: existing.name,
      actor,
      before: { permissions: existing.permissions },
      after: { permissions },
    });

    return this.findOne(id);
  }

  async remove(id: string, actor: RequestUser) {
    const existing = await this.findOne(id);

    // Built-in roles are fixed points — deleting one would break the seed's
    // ability to restore a known-good starting state, and there's no need for
    // it: stripping every permission achieves the same thing reversibly.
    if (existing.isSystemDefault) {
      throw new ConflictException(
        `'${existing.name}' is a built-in role and cannot be deleted. ` +
          'Remove its permissions instead, or stop assigning it to anyone.',
      );
    }

    if (existing.userCount > 0) {
      throw new ConflictException(
        `Cannot delete '${existing.name}': ${existing.userCount} user(s) still hold it. Reassign them first.`,
      );
    }
    // Deleting the last administrating role is the same lockout as stripping
    // its permissions, so it gets the same protection.
    await this.assertNotRemovingLastAdmin(id, []);

    await this.prisma.role.delete({ where: { id } });

    await this.activityLog.record({
      category: 'USERS_ROLES',
      action: 'role_deleted',
      entityType: 'Role',
      entityId: id,
      entityLabel: existing.name,
      actor,
      before: { name: existing.name, permissions: existing.permissions },
    });
  }

  /**
   * Refuses a change that would leave no role able to administer users and
   * roles. Without this, one careless edit locks everyone out permanently.
   */
  private async assertNotRemovingLastAdmin(roleId: string, nextPermissions: string[]) {
    const stillAdmin = nextPermissions.includes(MANAGE_PERMISSIONS);
    if (stillAdmin) return;

    const otherAdminRoles = await this.prisma.role.count({
      where: {
        id: { not: roleId },
        rolePermissions: { some: { permission: { key: MANAGE_PERMISSIONS } } },
        // Only roles somebody actually holds count — an unassigned role with
        // the permission is no route back in.
        userRoles: { some: {} },
      },
    });

    if (otherAdminRoles === 0) {
      throw new BadRequestException(
        'This is the only assigned role that can change permissions. ' +
          'Grant that to another role first, or nobody will be able to administer the system.',
      );
    }
  }

  private async permissionCreateRows(keys: string[]) {
    const permissions = await this.prisma.permission.findMany({ where: { key: { in: keys } } });
    const found = new Set(permissions.map((p) => p.key));
    const missing = keys.filter((k) => !found.has(k));
    // Should be unreachable thanks to DTO validation, but a permission present
    // in code and absent from the database means the seed is out of date, and
    // silently granting a subset would be worse than failing.
    if (missing.length > 0) {
      throw new BadRequestException(`Unknown permission key(s): ${missing.join(', ')}`);
    }
    return permissions.map((p) => ({ permissionId: p.id }));
  }

  /** Flattens Prisma's join rows into the shape the dashboard expects. */
  private present(role: {
    id: string;
    name: string;
    descriptionAr: string | null;
    descriptionEn: string | null;
    isSystemDefault: boolean;
    rolePermissions: { permission: { key: string } }[];
    _count: { userRoles: number };
  }) {
    return {
      id: role.id,
      name: role.name,
      descriptionAr: role.descriptionAr,
      descriptionEn: role.descriptionEn,
      isSystemDefault: role.isSystemDefault,
      permissions: role.rolePermissions.map((rp) => rp.permission.key),
      userCount: role._count.userRoles,
    };
  }
}
