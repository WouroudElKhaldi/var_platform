/**
 * End-to-end proof of the Trainee/Intern publication bar against the running API.
 *
 * The unit tests cover the rule in isolation; this checks the whole chain —
 * guard, service, snapshot column, transition endpoint — and specifically the
 * scenario product.md calls out: an author promoted out of the training role
 * must NOT unlock their old drafts.
 *
 * NOTE: this leaves three fact-checks behind on each run (`trainee-draft`,
 * `editor-draft`, `draft-after-promotion`, suffixed on repeat runs). They can't
 * be cleaned up through the API by design — one ends up PUBLISHED, and the API
 * refuses to delete published content because it's part of the public record.
 * That refusal is correct; it just means this harness pollutes the demo dataset.
 * To reset:
 *
 *   docker compose exec -T db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
 *     -c "delete from fact_checks where slug ~ '^(trainee-draft|editor-draft|draft-after-promotion)(-[0-9]+)?$';"
 *
 * A proper fix is a dedicated test database, which is worth doing before this
 * suite runs in CI.
 */
const BASE = 'http://127.0.0.1:3000';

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
    headers: { 'Content-Type': 'application/json; charset=utf-8', Cookie: cookie },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* non-JSON body */ }
  return { status: res.status, body: json ?? text };
}

const results = [];
function check(label, pass, detail = '') {
  results.push({ label, pass, detail });
  console.log(`  ${pass ? 'PASS' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`);
}

const draft = (titleEn) => ({
  titleAr: 'ادعاء تجريبي للتحقق من قاعدة المتدرب',
  titleEn,
  claimBodyAr: 'نص الادعاء كما تم تداوله على وسائل التواصل.',
  claimBodyEn: 'The claim exactly as it circulated on social media.',
  responseBodyAr: 'الأدلة التي جمعناها تظهر أن الادعاء غير دقيق.',
  responseBodyEn: 'The evidence we gathered shows the claim is inaccurate.',
});

const run = async () => {
  console.log('\n=== Trainee publication bar, end to end ===\n');

  const trainee = await signIn('trainee@var.org');
  const supervisor = await signIn('supervisor@var.org');
  const admin = await signIn('admin@var.org');
  const editor = await signIn('editor@var.org');

  // 1. A Trainee's draft is barred at creation.
  const traineeDraft = await api(trainee, 'POST', '/fact-checks', draft('Trainee draft'));
  check('Trainee can create a draft', traineeDraft.status === 201, `HTTP ${traineeDraft.status}`);
  check(
    'Trainee draft is snapshotted isPublishable=false',
    traineeDraft.body?.isPublishable === false,
    `isPublishable=${traineeDraft.body?.isPublishable}`,
  );
  check(
    'Trainee draft records the role it was authored under',
    Boolean(traineeDraft.body?.authoredUnderRole?.name),
    `role=${traineeDraft.body?.authoredUnderRole?.name}`,
  );

  // 2. An Editor's draft is not barred.
  const editorDraft = await api(editor, 'POST', '/fact-checks', draft('Editor draft'));
  check(
    'Editor draft is publishable',
    editorDraft.body?.isPublishable === true,
    `isPublishable=${editorDraft.body?.isPublishable}`,
  );

  const traineeId = traineeDraft.body?.id;
  const editorId = editorDraft.body?.id;

  // 3. Walk the Trainee draft to APPROVED — the bar must not block review.
  await api(trainee, 'POST', `/fact-checks/${traineeId}/transition`, { status: 'SUBMITTED_FOR_REVIEW' });
  const reviewed = await api(supervisor, 'POST', `/fact-checks/${traineeId}/transition`, { status: 'REVIEWED' });
  check('Supervisor can review a Trainee draft', reviewed.status === 201 || reviewed.status === 200, `HTTP ${reviewed.status}`);
  const approved = await api(supervisor, 'POST', `/fact-checks/${traineeId}/transition`, { status: 'APPROVED' });
  check('Supervisor can approve a Trainee draft', approved.status === 201 || approved.status === 200, `HTTP ${approved.status}`);

  // 4. Publishing it must fail — for anyone.
  const supervisorPublish = await api(supervisor, 'POST', `/fact-checks/${traineeId}/transition`, { status: 'PUBLISHED' });
  check('Supervisor CANNOT publish Trainee content', supervisorPublish.status === 403, `HTTP ${supervisorPublish.status}`);

  const adminPublish = await api(admin, 'POST', `/fact-checks/${traineeId}/transition`, { status: 'PUBLISHED' });
  check('Admin CANNOT publish Trainee content', adminPublish.status === 403, `HTTP ${adminPublish.status}`);

  // 5. THE case the spec calls out: promote the author, retry.
  const me = await api(trainee, 'GET', '/me');
  const traineeUserId = me.body?.id;
  const roles = await api(admin, 'GET', '/roles');
  const editorRole = roles.body?.find((r) => r.name === 'Editor');
  const traineeRole = roles.body?.find((r) => r.name === 'Trainee');

  const promote = await api(admin, 'PUT', `/users/${traineeUserId}/roles`, { roleIds: [editorRole.id] });
  check('Trainee promoted to Editor', promote.status === 200, `HTTP ${promote.status}`);

  const afterPromotion = await api(supervisor, 'POST', `/fact-checks/${traineeId}/transition`, { status: 'PUBLISHED' });
  check(
    'Old draft STILL barred after author promoted',
    afterPromotion.status === 403,
    `HTTP ${afterPromotion.status}`,
  );

  // 6. And new content by the now-promoted author is publishable.
  const traineeAfter = await signIn('trainee@var.org');
  const newDraft = await api(traineeAfter, 'POST', '/fact-checks', draft('Draft after promotion'));
  check(
    'NEW draft by the promoted author is publishable',
    newDraft.body?.isPublishable === true,
    `isPublishable=${newDraft.body?.isPublishable}`,
  );

  // 7. Editor content can actually reach publication.
  await api(editor, 'POST', `/fact-checks/${editorId}/transition`, { status: 'SUBMITTED_FOR_REVIEW' });
  await api(supervisor, 'POST', `/fact-checks/${editorId}/transition`, { status: 'REVIEWED' });
  await api(supervisor, 'POST', `/fact-checks/${editorId}/transition`, { status: 'APPROVED' });
  const editorPublish = await api(supervisor, 'POST', `/fact-checks/${editorId}/transition`, { status: 'PUBLISHED' });
  check('Editor content CAN be published', editorPublish.status === 201 || editorPublish.status === 200, `HTTP ${editorPublish.status}`);
  check('Published fact-check has a slug', Boolean(editorPublish.body?.slug), `slug=${editorPublish.body?.slug}`);

  // 8. Arabic survived the round trip.
  const ar = editorPublish.body?.titleAr ?? '';
  check(
    'Arabic stored without corruption',
    Buffer.byteLength(ar, 'utf8') > [...ar].length,
    `${[...ar].length} chars / ${Buffer.byteLength(ar, 'utf8')} bytes`,
  );

  // Restore the demo account so the dataset stays as seeded.
  await api(admin, 'PUT', `/users/${traineeUserId}/roles`, { roleIds: [traineeRole.id] });

  const failed = results.filter((r) => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} passed\n`);
  process.exit(failed.length === 0 ? 0 : 1);
};

run().catch((err) => {
  console.error('harness error:', err);
  process.exit(1);
});
