import { actionKey, areaKey, levelForArea, type AccessLevel } from './access/catalog';

export { AREAS, ACTIONS, areaKey, actionKey, levelForArea } from './access/catalog';
export type { AccessLevel, AreaDefinition, ActionDefinition } from './access/catalog';

/**
 * The authenticated caller, resolved once per request by PermissionsGuard.
 *
 * `permissions` is the flat union of every key granted by every role the user
 * holds. The helpers on top of it exist so services never hand-build key
 * strings — `user.can('fact_checks', 'edit')` reads as the question being
 * asked, where `user.permissions.has('area:fact_checks:edit')` reads as an
 * implementation detail and is easy to typo into silently granting access.
 */
export interface RequestUser {
  id: string;
  email: string;
  name: string;
  /** Role ids held. Used to snapshot authorship, never to authorize. */
  roleIds: string[];
  /** Role display names — for labelling and audit context only, never access checks. */
  roleNames: string[];
  /** Every permission key granted by every role held. */
  permissions: Set<string>;

  /** True when the caller has at least `level` on `area`. */
  can(area: string, level?: Exclude<AccessLevel, 'none'>): boolean;
  /** The caller's level on an area: 'none' | 'view' | 'edit'. */
  levelFor(area: string): AccessLevel;
  /** True when the caller holds a specific action, e.g. 'content.publish'. */
  hasAction(action: string): boolean;
}

/** Builds the helper-bearing RequestUser from a flat key set. */
export function buildRequestUser(base: {
  id: string;
  email: string;
  name: string;
  roleIds: string[];
  roleNames: string[];
  permissions: Set<string>;
}): RequestUser {
  return {
    ...base,
    can(area, level = 'view') {
      // 'edit' is stored alongside 'view' at grant time, so this stays a single
      // lookup rather than an implication check on every call.
      return base.permissions.has(areaKey(area, level));
    },
    levelFor(area) {
      return levelForArea(area, base.permissions);
    },
    hasAction(action) {
      return base.permissions.has(actionKey(action));
    },
  };
}
