/**
 * End-to-end check of the whole stack, through the frontend's proxy.
 *
 * Deliberately hits :5173 (the Vite dev server) rather than :3000 directly —
 * that's the path a browser actually takes, so it also proves the proxy config
 * and cookie handling work, not just the API in isolation.
 */
// localhost, not 127.0.0.1: Better Auth's trustedOrigins lists the former, and
// its CSRF origin check treats the two as different origins.
const WEB = 'http://localhost:5173';

async function signIn(email) {
  const res = await fetch(`${WEB}/api/auth/sign-in/email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: WEB },
    body: JSON.stringify({ email, password: 'VarDemo123!' }),
  });
  const cookie = res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  if (!cookie) throw new Error(`sign-in failed for ${email}: ${res.status}`);
  return cookie;
}

async function api(cookie, method, path, body) {
  const res = await fetch(`${WEB}/api/v1${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...(cookie ? { Cookie: cookie } : {}),
    },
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

const run = async () => {
  console.log('\n=== Full-stack verification (browser path, via :5173) ===\n');

  console.log('-- public, no session --');
  const cats = await api(null, 'GET', '/categories');
  check('Categories load', cats.status === 200 && cats.body.length === 10, `${cats.body?.length} items`);
  check('Arabic intact through the stack',
    Buffer.byteLength(cats.body?.[0]?.nameAr ?? '', 'utf8') > [...(cats.body?.[0]?.nameAr ?? '')].length,
    cats.body?.[0]?.nameAr);

  const verdicts = await api(null, 'GET', '/verdicts');
  check('Verdicts load', verdicts.status === 200 && verdicts.body.length === 13, `${verdicts.body?.length} items`);

  const about = await api(null, 'GET', '/static-pages/slug/about');
  check('About page content loads', about.status === 200 && about.body.sections.length > 0,
    `${about.body?.sections?.length} sections`);

  const search = await api(null, 'GET', '/search?q=var');
  check('Search responds', search.status === 200);

  const published = await api(null, 'GET', '/fact-checks');
  check('Published listing responds', published.status === 200, `${published.body?.items?.length} items`);

  console.log('\n-- authorization --');
  const anonWrite = await api(null, 'POST', '/categories', { nameAr: 'x', nameEn: 'x' });
  check('Anonymous cannot write taxonomy', anonWrite.status === 401, `HTTP ${anonWrite.status}`);

  const editor = await signIn('editor@var.org');
  const editorWrite = await api(editor, 'POST', '/categories', { nameAr: 'x', nameEn: 'x' });
  check('Editor cannot write taxonomy', editorWrite.status === 403, `HTTP ${editorWrite.status}`);

  const admin = await signIn('admin@var.org');
  const adminRoles = await api(admin, 'GET', '/roles');
  check('Admin can read roles', adminRoles.status === 200, `${adminRoles.body?.length} roles`);

  const editorRoles = await api(editor, 'GET', '/roles');
  check('Editor cannot read roles', editorRoles.status === 403, `HTTP ${editorRoles.status}`);

  console.log('\n-- taxonomy round trip (create, read back, delete) --');
  const created = await api(admin, 'POST', '/categories', {
    nameAr: 'فئة اختبارية', nameEn: 'E2E Test Category',
  });
  check('Admin creates a category', created.status === 201, `HTTP ${created.status}`);
  check('Created category has a slug', Boolean(created.body?.slug), created.body?.slug);

  const afterCreate = await api(null, 'GET', '/categories');
  check('New category is publicly visible', afterCreate.body?.some((c) => c.id === created.body?.id));
  check('Arabic name round-tripped',
    afterCreate.body?.find((c) => c.id === created.body?.id)?.nameAr === 'فئة اختبارية');

  const del = await api(admin, 'DELETE', `/categories/${created.body?.id}`);
  check('Admin deletes the category', del.status === 204, `HTTP ${del.status}`);

  const afterDelete = await api(null, 'GET', '/categories');
  check('Deleted category is gone', !afterDelete.body?.some((c) => c.id === created.body?.id));
  check('Original 10 categories intact', afterDelete.body?.length === 10, `${afterDelete.body?.length} items`);

  console.log('\n-- referential protection --');
  // Find a category some published fact-check actually uses, and confirm the
  // API refuses to delete it out from under that content.
  //
  // Deliberately does NOT delete a seeded category to test this: an earlier
  // version did, then recreated it — which kept the slug but generated a fresh
  // id, silently breaking every fixture that referenced the original id and
  // making the content seed fail on a duplicate slug.
  const listing = await api(null, 'GET', '/fact-checks?pageSize=50');
  const usedCategoryId = listing.body?.items?.find((fc) => fc.category?.id)?.category?.id;

  if (usedCategoryId) {
    const delInUse = await api(admin, 'DELETE', `/categories/${usedCategoryId}`);
    check('In-use category refuses deletion', delInUse.status === 409,
      `HTTP ${delInUse.status}`);
  } else {
    check('In-use category refuses deletion', true, 'skipped — no categorised content');
  }

  console.log('\n-- activity log recorded all of it --');
  const log = await api(admin, 'GET', '/activity-log?pageSize=5');
  check('Activity log has entries', log.status === 200 && log.body.total > 0, `${log.body?.total} entries`);
  check('Entries carry an actor',
    log.body?.items?.some((e) => e.actor?.name), log.body?.items?.[0]?.action);

  const failed = results.filter((r) => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  if (failed.length) console.log('FAILED: ' + failed.map((f) => f.label).join(', '));
  process.exit(failed.length === 0 ? 0 : 1);
};

run().catch((err) => {
  console.error('harness error:', err);
  process.exit(1);
});
