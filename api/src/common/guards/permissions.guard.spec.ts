import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionsGuard } from './permissions.guard';
import { actionKey, areaKey } from '../access/catalog';

/**
 * Tests for the authorization layer.
 *
 * These exist from day one rather than at the end because permission bugs are
 * the expensive kind — they pass casual clicking-around and fail in a way that
 * matters. Each case corresponds to a rule the product depends on.
 */

jest.mock('better-auth/node', () => ({ fromNodeHeaders: () => ({}) }));

// Hoisted so the auth.config mock can reference it (jest.mock is hoisted above
// const declarations, so a plain const here would be in the temporal dead zone).
const mockGetSession = jest.fn();
jest.mock('../../auth/auth.config', () => ({
  auth: { api: { getSession: (...args: unknown[]) => mockGetSession(...args) } },
}));

type RoleRow = {
  roleId: string;
  role: { name: string; rolePermissions: { permission: { key: string } }[] };
};

function buildGuard(roleRows: RoleRow[]) {
  const reflector = new Reflector();
  const prisma = { userRole: { findMany: jest.fn().mockResolvedValue(roleRows) } } as any;
  return { guard: new PermissionsGuard(reflector, prisma), reflector, prisma };
}

function buildContext(request: Record<string, unknown>): ExecutionContext {
  const handler = function handler() {};
  const cls = class Controller {};
  return {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => handler,
    getClass: () => cls,
  } as unknown as ExecutionContext;
}

function roleWith(name: string, ...keys: string[]): RoleRow[] {
  return [
    { roleId: `role-${name}`, role: { name, rolePermissions: keys.map((key) => ({ permission: { key } })) } },
  ];
}

/** Stands in for what @RequireArea / @RequireAction put on the handler. */
function requiring(reflector: Reflector, ...keys: string[]) {
  jest
    .spyOn(reflector, 'getAllAndOverride')
    .mockImplementation((key) => (key === 'PUBLIC' ? undefined : keys));
}

const signedInUser = { id: 'u1', email: 'a@var.org', name: 'A' };

beforeEach(() => {
  mockGetSession.mockReset();
  mockGetSession.mockResolvedValue(null);
});

describe('PermissionsGuard — authentication', () => {
  it('rejects an anonymous request to a protected route', async () => {
    const { guard } = buildGuard([]);
    await expect(guard.canActivate(buildContext({ headers: {} }))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('allows an anonymous request to an @AllowAnonymous route', async () => {
    const { guard, reflector } = buildGuard([]);
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockImplementation((key) => (key === 'PUBLIC' ? true : undefined));
    await expect(guard.canActivate(buildContext({ headers: {} }))).resolves.toBe(true);
  });

  it('resolves the session itself when another guard has not already run', async () => {
    // Regression test: this guard can run before the auth library's own guard,
    // so trusting request.user alone 401'd every valid session.
    mockGetSession.mockResolvedValue({ user: signedInUser });
    const { guard } = buildGuard(roleWith('Editor', areaKey('fact_checks', 'view')));
    const request: Record<string, unknown> = { headers: {} };

    await expect(guard.canActivate(buildContext(request))).resolves.toBe(true);
    expect(request.user).toEqual(signedInUser);
  });

  it('reuses request.user without a second session lookup', async () => {
    const { guard } = buildGuard(roleWith('Editor'));
    await guard.canActivate(buildContext({ headers: {}, user: signedInUser }));
    expect(mockGetSession).not.toHaveBeenCalled();
  });
});

describe('PermissionsGuard — area access', () => {
  it('allows a role holding the required area at the required level', async () => {
    const { guard, reflector } = buildGuard(
      roleWith('Editor', areaKey('fact_checks', 'view'), areaKey('fact_checks', 'edit')),
    );
    requiring(reflector, areaKey('fact_checks', 'edit'));
    await expect(
      guard.canActivate(buildContext({ headers: {}, user: signedInUser })),
    ).resolves.toBe(true);
  });

  it('refuses view-only access to an edit route', async () => {
    const { guard, reflector } = buildGuard(roleWith('Observer', areaKey('fact_checks', 'view')));
    requiring(reflector, areaKey('fact_checks', 'edit'));
    await expect(
      guard.canActivate(buildContext({ headers: {}, user: signedInUser })),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('refuses access to an area the role has nothing on', async () => {
    const { guard, reflector } = buildGuard(roleWith('Moderator', areaKey('comments', 'edit')));
    requiring(reflector, areaKey('settings', 'view'));
    await expect(
      guard.canActivate(buildContext({ headers: {}, user: signedInUser })),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});

describe('PermissionsGuard — actions', () => {
  it('allows a role holding the required action', async () => {
    const { guard, reflector } = buildGuard(roleWith('Supervisor', actionKey('content.publish')));
    requiring(reflector, actionKey('content.publish'));
    await expect(
      guard.canActivate(buildContext({ headers: {}, user: signedInUser })),
    ).resolves.toBe(true);
  });

  it('refuses a role without it — even with full area access', async () => {
    // The scenario the whole design exists for: an Editor may hold `edit` on
    // fact-checks and still not be allowed to publish, because publishing is a
    // separate grant an admin controls independently.
    const { guard, reflector } = buildGuard(
      roleWith('Editor', areaKey('fact_checks', 'view'), areaKey('fact_checks', 'edit')),
    );
    requiring(reflector, actionKey('content.publish'));
    await expect(
      guard.canActivate(buildContext({ headers: {}, user: signedInUser })),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('treats multiple declared grants as OR, not AND', async () => {
    const { guard, reflector } = buildGuard(roleWith('Editor', areaKey('submissions', 'view')));
    requiring(reflector, areaKey('submissions', 'view'), actionKey('submissions.view_all'));
    await expect(
      guard.canActivate(buildContext({ headers: {}, user: signedInUser })),
    ).resolves.toBe(true);
  });
});

describe('PermissionsGuard — role independence', () => {
  it('authorizes on grants, never on role names', async () => {
    // A role literally called "Admin" with nothing granted must still be
    // refused: role names are labels, the permission set is the behaviour.
    const { guard, reflector } = buildGuard(roleWith('Admin'));
    requiring(reflector, areaKey('settings', 'edit'));
    await expect(
      guard.canActivate(buildContext({ headers: {}, user: signedInUser })),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('unions grants across every role a user holds', async () => {
    const { guard, reflector } = buildGuard([
      ...roleWith('Writer', areaKey('fact_checks', 'edit')),
      { roleId: 'r2', role: { name: 'Publisher', rolePermissions: [{ permission: { key: actionKey('content.publish') } }] } },
    ]);
    requiring(reflector, actionKey('content.publish'));
    await expect(
      guard.canActivate(buildContext({ headers: {}, user: signedInUser })),
    ).resolves.toBe(true);
  });

  it('re-reads grants per request so a revocation takes effect immediately', async () => {
    const { guard, prisma } = buildGuard(roleWith('Editor', areaKey('fact_checks', 'view')));
    await guard.canActivate(buildContext({ headers: {}, user: signedInUser }));
    await guard.canActivate(buildContext({ headers: {}, user: signedInUser }));
    expect(prisma.userRole.findMany).toHaveBeenCalledTimes(2);
  });
});

describe('RequestUser helpers', () => {
  it('exposes can() / levelFor() / hasAction() built from the flat key set', async () => {
    const { guard, reflector } = buildGuard(
      roleWith(
        'Supervisor',
        areaKey('fact_checks', 'view'),
        areaKey('fact_checks', 'edit'),
        areaKey('team', 'view'),
        actionKey('content.publish'),
      ),
    );
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockImplementation((key) => (key === 'PUBLIC' ? true : undefined));

    const request: Record<string, any> = { headers: {}, user: signedInUser };
    await guard.canActivate(buildContext(request));

    expect(request.appUser.can('fact_checks', 'edit')).toBe(true);
    expect(request.appUser.can('team', 'edit')).toBe(false);
    expect(request.appUser.levelFor('fact_checks')).toBe('edit');
    expect(request.appUser.levelFor('team')).toBe('view');
    expect(request.appUser.levelFor('settings')).toBe('none');
    expect(request.appUser.hasAction('content.publish')).toBe(true);
    expect(request.appUser.hasAction('permissions.manage')).toBe(false);
  });
});
