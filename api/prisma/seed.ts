import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { auth } from '../src/auth/auth.config';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

// Permission catalog — product.md "Configurable permission system."
const PERMISSIONS = [
  { key: 'view_reports_all', descriptionAr: 'عرض جميع البلاغات', descriptionEn: 'View all reports' },
  { key: 'view_reports_assigned', descriptionAr: 'عرض البلاغات المسندة فقط', descriptionEn: 'View assigned reports only' },
  { key: 'create_draft', descriptionAr: 'إنشاء مسودة', descriptionEn: 'Create draft' },
  { key: 'edit_own_draft', descriptionAr: 'تعديل المسودة الخاصة', descriptionEn: 'Edit own draft' },
  { key: 'edit_others_draft', descriptionAr: 'تعديل مسودات الآخرين', descriptionEn: "Edit others' drafts" },
  { key: 'review_content', descriptionAr: 'مراجعة المحتوى', descriptionEn: 'Review content' },
  { key: 'publish_content', descriptionAr: 'نشر المحتوى', descriptionEn: 'Publish content' },
  { key: 'assign_reports', descriptionAr: 'إسناد البلاغات', descriptionEn: 'Assign reports to others' },
  { key: 'moderate_comments', descriptionAr: 'إدارة التعليقات', descriptionEn: 'Moderate comments' },
  { key: 'manage_taxonomy', descriptionAr: 'إدارة التصنيفات', descriptionEn: 'Manage categories/verdicts/tags' },
  { key: 'manage_users_roles', descriptionAr: 'إدارة المستخدمين والأدوار', descriptionEn: 'Manage users and roles' },
  { key: 'manage_email', descriptionAr: 'إدارة البريد الإلكتروني', descriptionEn: 'Manage email templates / send newsletters' },
  { key: 'manage_settings', descriptionAr: 'إدارة الإعدادات', descriptionEn: 'Manage site settings' },
] as const;

type PermissionKey = (typeof PERMISSIONS)[number]['key'];

// Default role logic — product.md "Editorial workflow — roles & permissions."
const ROLES: {
  name: string;
  descriptionAr: string;
  descriptionEn: string;
  permissions: PermissionKey[];
}[] = [
  {
    name: 'Trainee',
    descriptionAr: 'متدرب — يعمل فقط على البلاغات المسندة إليه، ولا يُنشر عمله أبدًا',
    descriptionEn: 'Works only on assigned reports; content is never publishable',
    permissions: ['view_reports_assigned', 'create_draft', 'edit_own_draft'],
  },
  {
    name: 'Editor',
    descriptionAr: 'محرر — يعمل على أي بلاغ ويكتب تقارير تحقق تتطلب موافقة المشرف',
    descriptionEn: 'Works on any report; drafts require Supervisor approval to publish',
    permissions: ['view_reports_all', 'create_draft', 'edit_own_draft'],
  },
  {
    name: 'Supervisor',
    descriptionAr: 'مشرف — يسند البلاغات، يراجع عمل المتدربين، وينشر عمل المحررين',
    descriptionEn: "Assigns reports, reviews Trainee drafts, publishes Editors' work",
    permissions: ['view_reports_all', 'assign_reports', 'review_content', 'publish_content', 'moderate_comments'],
  },
  {
    name: 'Admin',
    descriptionAr: 'مسؤول — صلاحية كاملة على المنصة',
    descriptionEn: 'Full platform access',
    permissions: PERMISSIONS.map((p) => p.key),
  },
];

// Real seeded accounts, one per default role — see OPERATIONS.md for credentials.
// Real Better Auth accounts (not hand-rolled password hashing) so login is
// genuinely testable; the dashboard reads each account's real role from its
// real session (see the plan: "UI-level differentiation, not yet server-enforced").
const DEMO_PASSWORD = 'VarDemo123!';
const DEMO_ACCOUNTS: { name: string; email: string; role: string }[] = [
  { name: 'ليلى متدربة', email: 'trainee@var.org', role: 'Trainee' },
  { name: 'عمر محرر', email: 'editor@var.org', role: 'Editor' },
  { name: 'نور مشرفة', email: 'supervisor@var.org', role: 'Supervisor' },
  { name: 'أدمن', email: 'admin@var.org', role: 'Admin' },
];

async function main() {
  console.log('Seeding permissions...');
  for (const p of PERMISSIONS) {
    await prisma.permission.upsert({ where: { key: p.key }, create: p, update: p });
  }

  console.log('Seeding roles + role_permissions...');
  for (const r of ROLES) {
    const role = await prisma.role.upsert({
      where: { name: r.name },
      create: { name: r.name, descriptionAr: r.descriptionAr, descriptionEn: r.descriptionEn, isSystemDefault: true },
      update: { descriptionAr: r.descriptionAr, descriptionEn: r.descriptionEn },
    });
    for (const key of r.permissions) {
      const permission = await prisma.permission.findUniqueOrThrow({ where: { key } });
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
        create: { roleId: role.id, permissionId: permission.id },
        update: {},
      });
    }
  }

  console.log('Seeding demo accounts...');
  for (const acc of DEMO_ACCOUNTS) {
    let user = await prisma.user.findUnique({ where: { email: acc.email } });
    if (!user) {
      await auth.api.signUpEmail({ body: { email: acc.email, password: DEMO_PASSWORD, name: acc.name } });
      user = await prisma.user.findUniqueOrThrow({ where: { email: acc.email } });
      console.log(`  created ${acc.email}`);
    } else {
      console.log(`  ${acc.email} already exists, skipping creation`);
    }
    const role = await prisma.role.findUniqueOrThrow({ where: { name: acc.role } });
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId: role.id } },
      create: { userId: user.id, roleId: role.id },
      update: {},
    });
  }

  console.log('Done.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
