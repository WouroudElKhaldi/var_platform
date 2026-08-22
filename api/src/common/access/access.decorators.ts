import { SetMetadata } from '@nestjs/common';
import { areaKey, actionKey, type AccessLevel } from './catalog';

export const REQUIRE_PERMISSIONS_KEY = 'require_permissions';

/**
 * Declares what a route needs. All three decorators compile down to the same
 * metadata — a list of permission keys, any one of which grants access — so the
 * guard stays a single set lookup no matter which is used.
 *
 * OR rather than AND, because that's what the real cases need: a reports list
 * opens for someone who can see *all* reports or only their *assigned* ones;
 * which rows come back is the service's job, not the guard's.
 */

/** Requires a dashboard area at a level. `edit` implies `view` at grant time. */
export const RequireArea = (area: string, level: Exclude<AccessLevel, 'none'> = 'view') =>
  SetMetadata(REQUIRE_PERMISSIONS_KEY, [areaKey(area, level)]);

/** Requires a specific action, e.g. `content.publish`. */
export const RequireAction = (...actions: string[]) =>
  SetMetadata(REQUIRE_PERMISSIONS_KEY, actions.map(actionKey));

/**
 * Requires any one of several grants, mixing areas and actions.
 *
 * Useful where a route is reachable two ways — e.g. the fact-check list, open
 * to anyone who can view the area *or* holds the see-everything action.
 */
export const RequireAny = (...keys: string[]) => SetMetadata(REQUIRE_PERMISSIONS_KEY, keys);
