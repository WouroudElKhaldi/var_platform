import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { auth } from '../src/auth/auth.config';
import { ACTIONS, AREAS, actionKey, areaKey } from '../src/common/access/catalog';
import { BUILT_IN_ROLES, keysForBuiltInRole } from '../src/common/access/built-in-roles';

/**
 * Installs the access catalogue and the roles VAR ships with.
 *
 * Two things this deliberately does NOT do on re-run:
 *
 * - It never rewrites an existing role's permissions. Those are the admin's to
 *   set, and re-seeding would silently undo their work — the starting grants in
 *   built-in-roles.ts are a starting point, not a definition.
 * - It never deletes a role. Custom roles an NGO created are theirs.
 *
 * Permissions, by contrast, are always resynced: they're code, not data, and a
 * key that exists in a guard but not the table is a permission that can't be
 * granted.
 *
 * Run: npm run seed
 */

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

// Real Better Auth accounts (not hand-rolled password hashing) so login is
// genuinely testable. See OPERATIONS.md for credentials.
const DEMO_PASSWORD = 'VarDemo123!';
const DEMO_ACCOUNTS: { name: string; email: string; role: string }[] = [
  { name: 'ليلى متدربة', email: 'trainee@var.org', role: 'Trainee' },
  { name: 'عمر محرر', email: 'editor@var.org', role: 'Editor' },
  { name: 'نور مشرفة', email: 'supervisor@var.org', role: 'Supervisor' },
  { name: 'أدمن', email: 'admin@var.org', role: 'Admin' },
];

const GROUP_ORDER = [
  'overview', 'editorial', 'workshops', 'taxonomy', 'community', 'communications', 'admin',
];

async function seedPermissions() {
  let order = 0;
  const seenKeys = new Set<string>();

  // Areas first, in sidebar order, so the matrix reads the way the nav does.
  const sortedAreas = [...AREAS].sort(
    (a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group),
  );

  for (const area of sortedAreas) {
    const levels: ('view' | 'edit')[] = area.viewOnly ? ['view'] : ['view', 'edit'];
    for (const level of levels) {
      const key = areaKey(area.key, level);
      seenKeys.add(key);
      const data = {
        descriptionAr: `${level === 'view' ? 'عرض' : 'تعديل'} — ${area.labelAr}`,
        descriptionEn: `${level === 'view' ? 'View' : 'Edit'} — ${area.labelEn}`,
        kind: 'AREA' as const,
        area: area.key,
        level,
        group: area.group,
        sensitive: false,
        sortOrder: order++,
      };
      await prisma.permission.upsert({ where: { key }, create: { key, ...data }, update: data });
    }
  }

  for (const action of ACTIONS) {
    const key = actionKey(action.key);
    seenKeys.add(key);
    const data = {
      descriptionAr: action.labelAr,
      descriptionEn: action.labelEn,
      kind: 'ACTION' as const,
      area: action.area,
      level: null,
      group: action.group,
      sensitive: action.sensitive ?? false,
      sortOrder: order++,
    };
    await prisma.permission.upsert({ where: { key }, create: { key, ...data }, update: data });
  }

  // Anything in the table but no longer in the catalogue is a permission no
  // guard checks — it would sit in the matrix looking grantable and do nothing.
  // Removing it also drops its role grants, which is the correct outcome.
  const stale = await prisma.permission.findMany({
    where: { key: { notIn: [...seenKeys] } },
    select: { id: true, key: true },
  });
  if (stale.length > 0) {
    await prisma.rolePermission.deleteMany({ where: { permissionId: { in: stale.map((p) => p.id) } } });
    await prisma.permission.deleteMany({ where: { id: { in: stale.map((p) => p.id) } } });
    console.log(`  removed ${stale.length} stale permission(s): ${stale.map((p) => p.key).join(', ')}`);
  }

  console.log(`  permissions: ${seenKeys.size} (${AREAS.length} areas, ${ACTIONS.length} actions)`);
}

/**
 * Opt-in: re-apply every built-in role's default grants, discarding whatever an
 * admin has configured.
 *
 * Off by default and deliberately noisy, because it throws away real
 * configuration. It exists for two honest cases: bringing an environment back to
 * a known-good baseline, and picking up widened defaults after the catalogue
 * changes. Custom roles are never touched either way.
 */
const RESET_ROLES = process.argv.includes('--reset-roles');

/** Applies a built-in role's starting grants. */
async function applyDefaultGrants(
  roleId: string,
  role: (typeof BUILT_IN_ROLES)[number],
  { replace = false } = {},
) {
  if (replace) {
    await prisma.rolePermission.deleteMany({ where: { roleId } });
  }
  const keys = keysForBuiltInRole(role);
  const permissions = await prisma.permission.findMany({ where: { key: { in: keys } } });
  await prisma.rolePermission.createMany({
    data: permissions.map((p) => ({ roleId, permissionId: p.id })),
    skipDuplicates: true,
  });
  return permissions.length;
}

async function seedRoles() {
  let created = 0;
  let preserved = 0;
  let healed = 0;
  let reset = 0;

  if (RESET_ROLES) {
    console.log('  --reset-roles: overwriting built-in roles with their defaults');
  }

  for (const role of BUILT_IN_ROLES) {
    const existing = await prisma.role.findUnique({
      where: { name: role.name },
      include: { _count: { select: { rolePermissions: true } } },
    });

    const identity = {
      descriptionAr: role.descriptionAr,
      descriptionEn: role.descriptionEn,
      isSystemDefault: true,
      barsPublication: role.barsPublication ?? false,
    };

    if (existing) {
      await prisma.role.update({ where: { id: existing.id }, data: identity });

      if (RESET_ROLES) {
        const applied = await applyDefaultGrants(existing.id, role, { replace: true });
        console.log(`  reset '${role.name}' -> ${applied} grants`);
        reset++;
        continue;
      }

      // A built-in role with *zero* permissions is an uninitialised state, not
      // a deliberate one — it's what a catalogue change leaves behind when the
      // keys a role held stop existing. Re-apply the defaults so the role still
      // works, and say so, rather than leaving a role that silently does
      // nothing. Any role with even one grant is left completely alone: that's
      // the admin's configuration and the seed has no business rewriting it.
      if (existing._count.rolePermissions === 0) {
        const applied = await applyDefaultGrants(existing.id, role);
        console.log(`  restored defaults for '${role.name}' (had none) — ${applied} grants`);
        healed++;
      } else {
        preserved++;
      }
      continue;
    }

    const record = await prisma.role.create({ data: { name: role.name, ...identity } });
    await applyDefaultGrants(record.id, role);
    created++;
  }

  console.log(
    `  roles: ${created} created, ${reset} reset, ${healed} restored, ` +
      `${preserved} left untouched (admin's grants preserved)`,
  );
}

async function seedDemoAccounts() {
  for (const acc of DEMO_ACCOUNTS) {
    let user = await prisma.user.findUnique({ where: { email: acc.email } });
    if (!user) {
      await auth.api.signUpEmail({ body: { email: acc.email, password: DEMO_PASSWORD, name: acc.name } });
      user = await prisma.user.findUniqueOrThrow({ where: { email: acc.email } });
      console.log(`  created ${acc.email}`);
    }
    const role = await prisma.role.findUniqueOrThrow({ where: { name: acc.role } });
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId: role.id } },
      create: { userId: user.id, roleId: role.id },
      update: {},
    });
  }
}

async function main() {
  console.log('Seeding access catalogue...');
  await seedPermissions();
  console.log('Seeding roles...');
  await seedRoles();
  console.log('Seeding demo accounts...');
  await seedDemoAccounts();
  console.log('Done.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
