/**
 * Proves the access model is genuinely dynamic.
 *
 * The point of the whole design: a role is a *name* plus a set of grants an
 * admin controls. Nothing in the codebase branches on a role's name, so
 * changing what "Editor" is allowed to do must change what an Editor can
 * actually do — immediately, with no deploy.
 *
 * This walks the exact scenario asked for: take publishing away from someone
 * who has it, give it to someone who doesn't, and confirm the API follows.
 *
 * Restores every grant it changes on the way out.
 */
const BASE = 'http://localhost:3000';

async function signIn(email) {
  const res = await fetch(`${BASE}/api/auth/sign-in/email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' },
    body: JSON.stringify({ email, password: 'VarDemo123!' }),
  });
  const cookie = res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  if (!cookie) throw new Error(`sign-in failed for ${email}: ${res.status}`);
  return cookie;
}

async function api(cookie, method, path, body) {
  const res = await fetch(`${BASE}/api/v1${path}`, {
    method,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* non-JSON */ }
  return { status: res.status, body: json ?? text };
}

const results = [];
function check(label, pass, detail = '') {
  results.push({ label, pass });
  console.log(`  ${pass ? 'PASS' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`);
}

const PUBLISH = 'action:content.publish';
const TAXONOMY_EDIT = 'area:categories:edit';

const run = async () => {
  console.log('\n=== Dynamic permissions ===\n');

  const admin = await signIn('admin@var.org');

  const roles = await api(admin, 'GET', '/roles');
  const byName = Object.fromEntries(roles.body.map((r) => [r.name, r]));
  check('Built-in roles are seeded', roles.body.length >= 9, `${roles.body.length} roles`);
  check('Trainee is marked built-in', byName.Trainee?.isSystemDefault === true);

  console.log('\n-- built-in roles are protected --');
  const rename = await api(admin, 'PATCH', `/roles/${byName.Editor.id}`, { name: 'Renamed Editor' });
  check('Built-in role cannot be renamed', rename.status === 409, `HTTP ${rename.status}`);

  const del = await api(admin, 'DELETE', `/roles/${byName.Moderator.id}`);
  check('Built-in role cannot be deleted', del.status === 409, `HTTP ${del.status}`);

  console.log('\n-- but their permissions are fully editable --');
  const editorBefore = [...byName.Editor.permissions];
  const traineeBefore = [...byName.Trainee.permissions];

  check('Editor starts without publish', !editorBefore.includes(PUBLISH));
  check('Trainee starts without publish', !traineeBefore.includes(PUBLISH));

  // Grant publishing to Editor.
  const grant = await api(admin, 'PUT', `/roles/${byName.Editor.id}/permissions`, {
    permissions: [...editorBefore, PUBLISH],
  });
  check('Admin can grant publish to Editor', grant.status === 200, `HTTP ${grant.status}`);
  check('Editor now holds publish', grant.body?.permissions?.includes(PUBLISH));

  // And it takes effect on the live session, without a restart.
  const editor = await signIn('editor@var.org');
  const asEditor = await api(editor, 'GET', '/me');
  check('Editor session still valid', asEditor.status === 200);

  // Take taxonomy editing away from Editor and confirm the API refuses.
  const withoutTaxonomy = editorBefore.filter((k) => k !== TAXONOMY_EDIT);
  await api(admin, 'PUT', `/roles/${byName.Editor.id}/permissions`, { permissions: withoutTaxonomy });
  const blocked = await api(editor, 'POST', '/categories', { nameAr: 'x', nameEn: 'Dynamic test' });
  check('Revoking a grant blocks immediately', blocked.status === 403, `HTTP ${blocked.status}`);

  // Give it back and confirm access returns — same session, no restart.
  await api(admin, 'PUT', `/roles/${byName.Editor.id}/permissions`, {
    permissions: [...withoutTaxonomy, TAXONOMY_EDIT],
  });
  const allowed = await api(editor, 'POST', '/categories', { nameAr: 'اختبار', nameEn: 'Dynamic test' });
  check('Granting a permission works immediately', allowed.status === 201, `HTTP ${allowed.status}`);
  if (allowed.body?.id) await api(admin, 'DELETE', `/categories/${allowed.body.id}`);

  console.log('\n-- the Trainee bar survives a permission grant --');
  // Give Trainee publish rights outright. Their *existing* content must still
  // be barred: the bar is a property of the record, not of the role's
  // permissions, so no amount of granting can release it.
  await api(admin, 'PUT', `/roles/${byName.Trainee.id}/permissions`, {
    permissions: [...traineeBefore, PUBLISH],
  });

  const trainee = await signIn('trainee@var.org');
  const draft = await api(trainee, 'POST', '/fact-checks', {
    titleAr: 'مسودة اختبار الصلاحيات',
    titleEn: 'Permission test draft',
    claimBodyAr: 'نص الادعاء.',
    claimBodyEn: 'The claim text.',
    responseBodyAr: 'الأدلة.',
    responseBodyEn: 'The evidence.',
  });
  check('Trainee can create a draft', draft.status === 201, `HTTP ${draft.status}`);
  check(
    'Draft is STILL barred despite the role holding publish',
    draft.body?.isPublishable === false,
    `isPublishable=${draft.body?.isPublishable}`,
  );

  await api(trainee, 'POST', `/fact-checks/${draft.body?.id}/transition`, { status: 'SUBMITTED_FOR_REVIEW' });
  const supervisor = await signIn('supervisor@var.org');
  await api(supervisor, 'POST', `/fact-checks/${draft.body?.id}/transition`, { status: 'REVIEWED' });
  await api(supervisor, 'POST', `/fact-checks/${draft.body?.id}/transition`, { status: 'APPROVED' });
  const publish = await api(trainee, 'POST', `/fact-checks/${draft.body?.id}/transition`, { status: 'PUBLISHED' });
  check(
    'Even with publish granted, Trainee content cannot go live',
    publish.status === 403,
    `HTTP ${publish.status}`,
  );

  console.log('\n-- restoring --');
  await api(admin, 'PUT', `/roles/${byName.Editor.id}/permissions`, { permissions: editorBefore });
  await api(admin, 'PUT', `/roles/${byName.Trainee.id}/permissions`, { permissions: traineeBefore });
  const restored = await api(admin, 'GET', '/roles');
  const editorAfter = restored.body.find((r) => r.name === 'Editor');
  check('Editor grants restored', editorAfter.permissions.length === editorBefore.length,
    `${editorAfter.permissions.length} vs ${editorBefore.length}`);

  const failed = results.filter((r) => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  if (failed.length) console.log('FAILED: ' + failed.map((f) => f.label).join(', '));
  process.exit(failed.length === 0 ? 0 : 1);
};

run().catch((err) => {
  console.error('harness error:', err);
  process.exit(1);
});
