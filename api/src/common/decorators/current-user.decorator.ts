import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { RequestUser } from '../permissions';

/**
 * Injects the resolved caller (id, roles, flattened permissions) that
 * PermissionsGuard attached to the request.
 *
 * Undefined on @Public() routes, which is why the type is optional — a public
 * endpoint may still want to know who's calling (e.g. attributing a comment)
 * without requiring it.
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): RequestUser | undefined =>
    ctx.switchToHttp().getRequest().appUser,
);
