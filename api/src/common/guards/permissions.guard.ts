import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { fromNodeHeaders } from 'better-auth/node';
import { auth } from '../../auth/auth.config';
import { PrismaService } from '../../prisma/prisma.service';
import { REQUIRE_PERMISSIONS_KEY } from '../access/access.decorators';
import { buildRequestUser, type RequestUser } from '../permissions';

/**
 * Metadata key set by `@AllowAnonymous()` from @thallesp/nestjs-better-auth.
 *
 * Hardcoded because the library exports the decorator but not the key. Verified
 * against its source (`AllowAnonymous = () => SetMetadata("PUBLIC", true)`); if
 * a future version renames it, the symptom is public routes starting to 401,
 * which the e2e suite will catch.
 */
const ALLOW_ANONYMOUS_KEY = 'PUBLIC';

/**
 * Authorization — the layer above authentication.
 *
 * The Better Auth module already registers a global AuthGuard that decides
 * *whether you're signed in* and attaches `request.user`. This guard decides
 * *what you're allowed to do*, and runs on every route for the same reason:
 * routes are closed by default, so forgetting a decorator produces a loud 403
 * rather than a silent hole.
 *
 * Two deliberate non-responsibilities:
 *
 * 1. It never looks at role *names*. Roles are configurable data — an admin can
 *    rename Editor or invent a new role — so access is decided purely on
 *    permission keys resolved from the user's current role assignments.
 *
 * 2. It does not enforce the Trainee publish rule. That rule is not a
 *    permission check: it's a per-record flag snapshotted at creation
 *    (`FactCheck.isPublishable`) which stays false even after the author is
 *    promoted. Enforcing it here, against the caller's live role, is exactly
 *    the misreading CLAUDE.md warns about. It lives in the fact-check
 *    service's publish path instead.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isAnonymous = this.reflector.getAllAndOverride<boolean>(ALLOW_ANONYMOUS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const request = context.switchToHttp().getRequest();
    const sessionUser = await this.resolveSessionUser(request);

    if (sessionUser) {
      // Attached even on anonymous routes so handlers can personalise — a
      // public endpoint may attribute an action without requiring a session.
      request.appUser = await this.loadRequestUser(sessionUser);
    }

    if (isAnonymous) return true;

    if (!sessionUser) throw new UnauthorizedException('Authentication required');

    const required = this.reflector.getAllAndOverride<string[]>(REQUIRE_PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // No requirement declared means "any authenticated staff member".
    if (!required || required.length === 0) return true;

    const held: Set<string> = request.appUser.permissions;
    // OR semantics — see the decorator's comment for why.
    if (required.some((permission) => held.has(permission))) return true;

    throw new ForbiddenException(
      `Missing required permission: one of ${required.join(', ')}`,
    );
  }

  /**
   * Gets the signed-in user, independent of guard ordering.
   *
   * The library's AuthGuard sets `request.user`, but Nest gives no ordering
   * guarantee between APP_GUARD providers registered in different modules — and
   * in practice this guard runs first, so `request.user` is still undefined here
   * and trusting it alone rejected every valid session with a 401.
   *
   * So: use what's already there when it is, otherwise resolve the session from
   * the request headers. Never more than one session lookup per request either
   * way, and correct regardless of which guard wins the race.
   */
  private async resolveSessionUser(
    request: any,
  ): Promise<{ id: string; email: string; name: string } | null> {
    if (request.user) return request.user;

    const session = await auth.api.getSession({
      headers: fromNodeHeaders(request.headers),
    });
    if (!session?.user) return null;

    // Populate what the library's guard would have, so downstream consumers
    // (including its own @Session() decorator) see a consistent request.
    request.session = session;
    request.user = session.user;
    return session.user as { id: string; email: string; name: string };
  }

  /**
   * Flattens the user's roles into a single permission set.
   *
   * Read fresh per request rather than cached on the session: an admin revoking
   * a permission has to take effect immediately, and a stale cached set is a
   * security bug rather than a performance win. It's one indexed query against
   * small join tables.
   */
  private async loadRequestUser(user: {
    id: string;
    email: string;
    name: string;
  }): Promise<RequestUser> {
    const userRoles = await this.prisma.userRole.findMany({
      where: { userId: user.id },
      include: {
        role: { include: { rolePermissions: { include: { permission: true } } } },
      },
    });

    // Union across roles: holding two roles grants the sum of what they allow.
    const permissions = new Set<string>();
    for (const userRole of userRoles) {
      for (const rolePermission of userRole.role.rolePermissions) {
        permissions.add(rolePermission.permission.key);
      }
    }

    return buildRequestUser({
      id: user.id,
      email: user.email,
      name: user.name,
      roleIds: userRoles.map((ur) => ur.roleId),
      roleNames: userRoles.map((ur) => ur.role.name),
      permissions,
    });
  }
}

/** Registers the guard globally. Imported by AppModule. */
export const permissionsGuardProvider = {
  provide: APP_GUARD,
  useClass: PermissionsGuard,
};
