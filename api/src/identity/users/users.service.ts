import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivityLogService } from '../../common/services/activity-log.service';
import type { RequestUser } from '../../common/permissions';
import { actionKey } from '../../common/access/catalog';
import { paginate, type PaginatedResult, type PaginationQueryDto } from '../../common/dto/pagination.dto';
import type { UpdateUserDto } from '../dto/identity.dto';

/** The user shape the dashboard consumes. Deliberately excludes auth internals. */
export interface PresentedUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  localePreference: string | null;
  roles: { id: string; name: string }[];
}

/**
 * Team accounts and their role assignments.
 *
 * Account *creation* is deliberately absent: Better Auth owns signup, and
 * hand-inserting a User row here would produce an account with no credential
 * record that can never sign in. Staff are onboarded by signing up and then
 * being granted roles.
 */
@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLog: ActivityLogService,
  ) {}

  async findAll(query: PaginationQueryDto, search?: string): Promise<PaginatedResult<PresentedUser>> {
    const where = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' as const } },
            { email: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip: query.skip,
        take: query.take,
        orderBy: { createdAt: 'asc' },
        include: { userRoles: { include: { role: true } } },
      }),
      this.prisma.user.count({ where }),
    ]);

    return paginate(users.map((u) => this.present(u)), total, query);
  }

  /** Staff only — everyone holding at least one role. Backs the public About page's team grid. */
  async findTeam(): Promise<PresentedUser[]> {
    const users = await this.prisma.user.findMany({
      where: { userRoles: { some: {} } },
      orderBy: { createdAt: 'asc' },
      include: { userRoles: { include: { role: true } } },
    });
    return users.map((u) => this.present(u));
  }

  async findOne(id: string): Promise<PresentedUser> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { userRoles: { include: { role: true } } },
    });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return this.present(user);
  }

  async update(id: string, dto: UpdateUserDto, actor: RequestUser): Promise<PresentedUser> {
    const existing = await this.findOne(id);

    const user = await this.prisma.user.update({
      where: { id },
      data: {
        name: dto.name ?? undefined,
        localePreference: dto.localePreference ?? undefined,
        themePreference: dto.themePreference ?? undefined,
        newsletterOptIn: dto.newsletterOptIn ?? undefined,
      },
      include: { userRoles: { include: { role: true } } },
    });

    // Preference-only edits (theme, locale) are excluded from the audit log —
    // they're per-user UI settings with no security meaning, and logging every
    // theme toggle would bury the entries that matter.
    if (dto.name && dto.name !== existing.name) {
      await this.activityLog.record({
        category: 'USERS_ROLES',
        action: 'user_updated',
        entityType: 'User',
        entityId: id,
        entityLabel: user.email,
        actor,
        before: { name: existing.name },
        after: { name: user.name },
      });
    }

    return this.present(user);
  }

  /**
   * Replaces a user's role assignments.
   *
   * Note what this does *not* do: it never revisits content the user has
   * already authored. A fact-check written under a Trainee role stays
   * unpublishable after promotion, because that flag was snapshotted onto the
   * record at creation. Recalculating it here — which would feel like the
   * helpful thing to do — is precisely the bug the spec warns about.
   */
  async assignRoles(userId: string, roleIds: string[], actor: RequestUser): Promise<PresentedUser> {
    const existing = await this.findOne(userId);

    const roles = await this.prisma.role.findMany({ where: { id: { in: roleIds } } });
    if (roles.length !== roleIds.length) {
      const found = new Set(roles.map((r) => r.id));
      throw new BadRequestException(
        `Unknown role id(s): ${roleIds.filter((id) => !found.has(id)).join(', ')}`,
      );
    }

    await this.assertNotRemovingOwnAdmin(userId, roleIds, actor);

    await this.prisma.$transaction([
      this.prisma.userRole.deleteMany({ where: { userId } }),
      ...roleIds.map((roleId) => this.prisma.userRole.create({ data: { userId, roleId } })),
    ]);

    await this.activityLog.record({
      category: 'USERS_ROLES',
      action: 'user_roles_assigned',
      entityType: 'User',
      entityId: userId,
      entityLabel: existing.email,
      actor,
      before: { roles: existing.roles.map((r) => r.name) },
      after: { roles: roles.map((r) => r.name) },
    });

    return this.findOne(userId);
  }

  /**
   * Stops an admin removing their own administrative access — an easy misclick
   * that immediately locks them out of the screen they'd need to undo it.
   * Another admin can still demote them, which keeps the action possible
   * without making it self-inflicted.
   */
  private async assertNotRemovingOwnAdmin(userId: string, nextRoleIds: string[], actor: RequestUser) {
    if (userId !== actor.id) return;
    if (!actor.hasAction('team.assign_roles')) return;

    const nextRolesGrantAdmin = await this.prisma.role.count({
      where: {
        id: { in: nextRoleIds },
        rolePermissions: { some: { permission: { key: actionKey('team.assign_roles') } } },
      },
    });

    if (nextRolesGrantAdmin === 0) {
      throw new BadRequestException(
        'You cannot remove your own ability to assign roles. Ask another administrator to do it.',
      );
    }
  }

  private present(user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
    localePreference: string | null;
    userRoles: { role: { id: string; name: string } }[];
  }): PresentedUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      localePreference: user.localePreference,
      roles: user.userRoles.map((ur) => ({ id: ur.role.id, name: ur.role.name })),
    };
  }
}
