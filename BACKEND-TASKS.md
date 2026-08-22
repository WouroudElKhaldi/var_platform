# Backend Buildout — Status

Living status for the NestJS API build and the migration of the frontend off mock JSON.
Frontend design work is logged separately in `TASKS.md`.

**Plan**: https://claude.ai/code/artifact/038349ed-d7e7-40f8-8ff5-2af5646add54

**Scope decisions** (agreed before starting):
- Build the ~14 modules the frontend actually consumes. Analytics, email campaigns and
  the staff AI assistant are out of scope until there's UI to prove them against.
- Storage and mail sit behind interfaces with dev adapters, so the empty `SPACES_*` /
  `SMTP_*` credentials never block a stage.
- Tests written alongside each module, not deferred to the end.

---

## Progress

| Stage | Name | Status |
|---|---|---|
| 00 | Shared foundation | ✅ Done |
| 01 | Taxonomy | ✅ Done |
| 02 | Identity & roles | ✅ Done |
| 03 | Editorial core | ✅ Done |
| 04 | Secondary content | ✅ Done |
| 05 | Community & comms | ✅ Done |
| 06 | Workshops & form builder | ✅ Done |
| 07 | Cross-cutting reads | ✅ Done |
| 08 | Frontend wiring swap | ✅ Done (in-scope pages) |
| 09 | Dynamic access control | ✅ Done |

**Tests: 78 passing** — 29 unit (Jest), 14 e2e (Trainee rule), 15 e2e (dynamic permissions),
20 e2e (full stack). API and web both typecheck and build clean.
Mock imports down from **31 files to 3** — and those three are the pages whose backend
modules are deliberately out of scope (Analytics, Email templates, Send newsletter).

---

## ✅ Stage 00 — Shared foundation

- [x] `PermissionsGuard` — global, closed-by-default authorization
- [x] Route decorators with OR semantics, `@CurrentUser()`, re-exported `@AllowAnonymous()`
      *(superseded in stage 09 by `@RequireArea` / `@RequireAction`)*
- [x] `ActivityLogService` — audit writes that never break the operation they record
- [x] `StorageService` — interface + local-disk (dev) and Spaces (prod) adapters
- [x] `MailerService` — interface + console (dev) and SMTP (prod) adapters
- [x] `AllExceptionsFilter` — one error envelope; stops raw Prisma errors leaking schema
- [x] `PaginationQueryDto` — shared list envelope, capped at 100/page
- [x] `ThrottlerModule` — 120 req/min baseline, runs before authorization
- [x] 12 unit tests on the guard

**Fixed along the way**: the guard trusted `request.user` from the Better Auth library's
guard, but Nest gives no ordering guarantee between global guards from different modules —
mine ran first, so every valid session got a 401. It now resolves the session itself when
needed. Regression test included.

**Also**: the database had never been seeded. Seeded, and verified against the spec.
*(Counts changed in stage 09 — see the access catalogue below.)*

## ✅ Stage 01 — Taxonomy

- [x] `CategoriesModule` / `VerdictsModule` / `TagsModule` — CRUD, reorder, slug uniqueness
- [x] Delete blocked while content still references a category or verdict
- [x] Unicode-aware slugify (a naive `[^a-z0-9]` slugifier empties Arabic names)
- [x] `prisma/seed-content.ts` — imports the frontend's mock fixtures so the hand-written
      Arabic copy isn't lost. Idempotent, with an encoding self-check.

**Note**: `?????` in early tests was Git Bash mangling inline Arabic, not an API bug.
Confirmed correct storage (10 bytes / 5 chars). Arabic now passed via files.

## ✅ Stage 02 — Identity & roles

- [x] `UsersModule` — list, search, profile update, role assignment, public team endpoint
- [x] `RolesModule` — CRUD, permission grants, before/after audit on permission changes
- [x] `PermissionsController` — read-only catalogue (permissions are code, not data)
- [x] Lockout protection reworked in stage 09 to key off the permissions-management action
- [x] Lockout protection: can't strip the last assigned admin role, or your own admin access

Account *creation* is deliberately absent — Better Auth owns signup.

## ✅ Stage 03 — Editorial core

- [x] `publish-rules.ts` — state machine + the Trainee/Intern publication bar
- [x] `FactChecksService` — CRUD, sources, tags, row-level scoping, status transitions, slugs
- [x] `SubmissionsService` — public intake (rate-limited), triage, assign, notes, counts
- [x] `MediaService` — upload via StorageService, signed URLs for private files
- [x] Submission → draft conversion (carries the claim text across verbatim)
- [x] 15 unit tests + 14 e2e tests, all passing

### The Trainee rule — how it's implemented

The rule CLAUDE.md flags as most dangerous to get wrong, so recording the reasoning:

The spec defines the *behaviour* exactly but never says how to *detect* a training role.
Role names can't be matched on (roles are configurable data), and permissions don't
discriminate it either — Editor also lacks `publish_content`, yet Editor drafts do publish
after approval.

**Resolution**: added `Role.barsPublication`, an explicit admin-editable flag, seeded true
for Trainee. At creation the answer is snapshotted onto the record (`isPublishable`,
`authoredUnderRoleId`) and never recalculated. `violatesPublicationBar()` takes only the
record — it has no actor parameter, so "an admin overrides it" is unrepresentable.

Proven end to end: a Trainee draft stays barred after the author is promoted to Editor,
while a *new* draft by that same now-promoted author is publishable. Admin also refused.

⚠️ **This is an interpretation of an ambiguous spec.** Worth a review.

## ✅ Stage 04 — Secondary content

- [x] `ArticlesModule` — CRUD, state machine, slugs, original-news provenance fields
- [x] `ResourcesModule` — CRUD, distinct-category endpoint (no draft workflow by design)
- [x] `StaticPagesModule` — the About-menu pages, now a real table
- [x] Seed extended: 2 resources, 7 static pages (24 sections) imported from mocks

## ✅ Stage 05 — Community & communications

- [x] `CommentsService` — pre-moderated (PENDING by default), moderation queue
- [x] `FeedbackService` — correction reports, contact inbox, newsletter
- [x] Newsletter subscribe is idempotent and never reveals whether an address is on the
      list — otherwise the endpoint becomes an oracle for checking membership
- [x] All public writes rate-limited to 10/hour

## ✅ Stage 06 — Workshops & the form builder

- [x] `EventsModule` — CRUD, slugs, per-event custom registration fields
- [x] Public registration with server-side answer validation against the form definition
- [x] Over-capacity registrations waitlist rather than being refused
- [x] `onlineLink` stripped from every public response; only confirmed registrants get it
- [x] Form changes refused once anyone has registered (answers are keyed by field id)

## ✅ Stage 07 — Cross-cutting reads

- [x] Activity log read API — filter by category, actor, entity, date range, text
- [x] `SearchController` — bilingual search across fact-checks, articles, resources, workshops

**Deliberate limitation**: search uses `contains`, not PostgreSQL full-text. Postgres ships
no Arabic dictionary, so the default config would give no stemming for the site's primary
language while *looking* like real FTS. Upgrading means `pg_trgm` + trigram indexes — a
schema change, best made against real content volume.

## ✅ Stage 08 — Frontend wiring swap

Done:
- [x] `lib/api-client.ts` — typed client, `ApiError`, cookie auth, pagination envelope
- [x] Hooks: taxonomy, fact-checks, articles, resources, workshops, static pages, search,
      submissions, community (comments/reports/contact/newsletter), activity log, team/roles
- [x] `useDevDataMutations` rewritten as a shim over the real API — the old version wrote to
      JSON files nothing reads any more, so a page would appear to save then show stale data
      on reload. Collections with no endpoint now throw a message naming what's missing,
      instead of silently pretending the write worked.
- [x] Pages converted (22): 3 taxonomy managers, HomePage, FactCheckListingPage, PublicHeader,
      SearchCommand, SearchResultsPage, AboutPage, DashboardHomePage, ActivityLogPage,
      AllFactChecksPage, ReviewQueuePage, CommentModerationPage, ErrorReportsPage,
      ContactMessagesPage, NewsletterSubscribersPage, ArticlesManagerPage,
      ResourcesManagerPage, WorkshopsManagerPage, StaticPagesManagerPage
- [x] Content seed extended — 6 fact-checks, 2 articles, 3 workshops (9 form fields)
- [x] 20 e2e tests through the browser path (`:5173` proxy), all passing

Fixed along the way:
- Drag-reorder made a redundant per-item PATCH pass afterwards; the API persists positions
  transactionally, so that's one call now
- Search covers both languages at once — the old client filter only matched the active
  language's title, so an Arabic reader searching an English term found nothing
- Dashboard "assigned to me" compared against a hardcoded mock user id (`u-karim`); it now
  uses the signed-in user
- Comment moderation fetched every fact-check just to resolve titles; the API nests them
- The e2e harness deleted and recreated a seeded category, which kept the slug but generated
  a fresh id and broke every fixture referencing the original. Harness fixed, and the content
  seed now clears slug conflicts so it can't abort on drift.

Also converted (second pass):
- [x] `FactCheckEditorPage` — now sends the API's write shape. It previously built a whole
      denormalised record client-side *including `isPublishable`*, which would have been a
      way to lift the Trainee publication bar from the browser. Status changes now go through
      the transition endpoint, the single place the bar and publish permissions are enforced.
- [x] `ArticleEditorPage` — same split. Its author dropdown is gone: the API attributes work
      to whoever created it, and letting the client nominate an author misattributes
      editorial work, which for a fact-checking outlet is exactly the provenance that has to
      be trustworthy.
- [x] `RolesPermissionsPage` — the permission checkboxes were pure local state and **never
      persisted**; they now save through `PUT /roles/:id/permissions`, which records a
      before/after audit entry and refuses a change that would lock everyone out.
- [x] `TeamAccountsPage` — rewritten. Its "invite" button faked an account by inserting a
      record with a hand-made user id, producing an entry with no credentials that could
      never sign in; deleting was the same illusion in reverse. Real onboarding is signup +
      role grant, which is what the screen now does.
- [x] `WorkshopFormBuilderPage`, `WorkshopRegistrantsPage` — the latter had three hardcoded
      registrants inline in the file
- [x] Typed write DTOs (`FactCheckInput`, `ArticleInput`) so "don't send `status` or
      `isPublishable`" is a compile error rather than a runtime 400

Remaining (3 files, all out of agreed scope):
- [ ] `AnalyticsPage`, `EmailTemplatesPage`, `SendNewsletterPage` — **no backend module**.
      These stay on mocks until Email/Analytics are built. The `createDevDataMutations` shim
      throws a message naming what's missing if one of them tries to write.
- [ ] Delete `vite-plugins/dev-data-api.ts` + `mocks/data/*.json` — still imported by those
      three, and `mocks/data/*.json` is still the input to `seed-content.ts`
- [ ] Resolve `VITE_DEMO_MODE` — it currently compiles an auth bypass into production builds

---

## Running it

```bash
docker compose up -d db          # Postgres on :5434
cd api
npx prisma migrate deploy        # schema
npm run seed                     # roles, permissions, demo accounts
npm run seed:roles:reset         # re-apply built-in role defaults (DISCARDS admin config)
npm run seed:content             # taxonomy, resources, static pages from mocks
npm run start:dev                # API on :3000

cd ../web && npm run dev         # web on :5173, proxies /api to :3000
```

Tests:
```bash
cd api
npm test                         # 27 unit tests
npm run test:e2e:trainee         # 14 — the publication bar, needs API running
npm run test:e2e:stack           # 20 — full stack, needs API + web running
npm run test:e2e:permissions     # 15 — dynamic access control, needs API running
```

Demo accounts: `trainee@` / `editor@` / `supervisor@` / `admin@var.org`, password
`VarDemo123!` (see `OPERATIONS.md`).

---

## Schema changes made during the build

The schema was described as complete, and was nearly so. Four gaps surfaced:

| Migration | Why |
|---|---|
| `add_role_bars_publication` | The Trainee rule needed an explicit, configurable discriminator |
| `add_slugs_and_video_url` | `FactCheck`/`Article`/`Event` had no `slug`, but the frontend routes on it (`/fact-checks/:slug`) and SEO depends on it. `videoUrl` was in the frontend type but not the model. |
| `static_pages_and_article_origin` | `StaticPage`/`StaticPageSection` tables didn't exist; `Article` was missing its original-news provenance fields |
| `resource_video_url` | `Resource.videoUrl` was in the frontend type only |
| `permission_catalog_metadata` | Permission rows needed kind/area/level/group so the matrix can render and group them from one query |

## ✅ Stage 09 — Dynamic access control

Replaced the 13 flat permission keys with a catalogue an NGO manager actually
controls. The rule underneath: **a role is a name plus whatever is ticked for it.**
Nothing in the codebase branches on a role's name, so changing a role's grants changes
what it can do — immediately, with no deploy.

### Two kinds of permission

- **Areas** (24) — one per dashboard section, granted at `none / view / edit`.
  A page and its feature are the same thing here (the Submissions page *is* the
  submissions feature), so one control governs both rather than two that could
  contradict each other.
- **Actions** (12) — the things that aren't "editing": publish, approve, review,
  assign, moderate, send newsletter, assign roles, and **manage permissions itself**.
  These are the levers worth moving between roles independently.

57 permission keys total. Defined in `api/src/common/access/catalog.ts` — in code, not
the database, because these keys are what the guards check; one invented through the UI
would read as grantable and mean nothing. The seed pushes the catalogue into the table
and prunes anything stale.

### Ten built-in roles

| Role | Grants | Shape |
|---|---|---|
| Admin | 57 | Everything, including settings and the AI assistant |
| Manager | 57 | Everything — the NGO's operational lead, as distinct from the technical owner |
| Supervisor | 35 | Assigns, reviews, approves, publishes |
| Communications Officer | 19 | Newsletter, email, contact inbox, site pages, analytics |
| Observer | 19 | Read-only across the non-admin dashboard (funders, board) |
| Editor | 17 | Drafts fact-checks and articles — no publish |
| Researcher | 16 | Evidence and drafts, can start a draft from a report |
| Translator | 15 | Edits others' text in both languages — never verdicts |
| Moderator | 10 | Comments, error reports, contact inbox |
| Trainee | 10 | Assigned reports only; work is never publishable |

Manager currently duplicates Admin exactly. The intended difference is
organisational rather than technical — narrow it (typically by removing Settings
and the AI assistant) without touching Admin.

"Built-in" means fixed **identity**, not fixed behaviour — they can't be renamed or
deleted (so the system always has known anchors and can't be left with no roles), but
their permissions are fully editable. Custom roles can still be created and deleted
freely.

- [x] `catalog.ts` — areas, actions, key helpers, `edit` implies `view`
- [x] `built-in-roles.ts` — the nine roles and their *starting* grants
- [x] `@RequireArea('x', 'edit')` / `@RequireAction('y')` / `@RequireAny(...)`
- [x] `RequestUser.can()` / `.levelFor()` / `.hasAction()` — services ask the question
      rather than hand-building key strings
- [x] Migrated all 60 controller call sites and 16 service-level checks
- [x] `/me` returns the caller's keys so the dashboard can hide what they can't use
- [x] Sidebar filters by area; **all 30 dashboard routes gated** by `RequireAreaAccess`
- [x] Permissions matrix rebuilt: a three-way select per area, checkboxes for actions,
      grouped in sidebar order, sensitive grants flagged
- [x] Built-in roles refuse rename (409) and delete (409); lockout protection retained
- [x] 15 e2e tests proving the model is genuinely dynamic

### What the e2e test proves

Take publishing away from someone who has it, give it to someone who doesn't, and the
API follows within the same session — no restart, no deploy. And the one thing that
does **not** move: granting Trainee `content.publish` lets it publish going forward but
**cannot release content already written under it**, because the bar is a property of
the record, snapshotted at creation, not of the role's current permissions.

⚠️ **Migration note**: the four original roles briefly had zero permissions after the
catalogue swap — their old keys were pruned as stale. The seed now detects a built-in
role with *no* grants and restores its defaults, logging when it does. A role with even
one grant is left completely alone; that's the admin's configuration.

---

## 🔜 Next: free-tier deploy (requested)

Four asks, plus what each one actually runs into.

### 1. ImgBB image uploads, switchable alongside Spaces

**Straightforward.** `StorageService` is already an interface with two implementations
selected by config, so this is a third adapter (`ImgbbStorage`) plus a `STORAGE_DRIVER`
setting. Worth knowing before relying on it:

- ImgBB has no delete-by-key API in the usual sense — it returns a per-image delete URL at
  upload time, so `StorageService.delete()` needs that URL stored on the Media row.
- Nothing is private. ImgBB URLs are public to anyone holding them, so the "private
  pre-publish media" path (a submission's attached photo before its fact-check is
  published) **cannot** be honoured by this driver. That's a real product difference, not
  a config detail — a reported photo would be publicly reachable from upload.
- Fine for a throwaway test; wrong for production with real submissions.

### 2. Nodemailer for the test phase, switchable alongside SMTP

⚠️ **These are the same thing.** The existing `SmtpMailer` *is* nodemailer — it's the
library the SMTP adapter is built on. What's presumably wanted is a **free mail path for
testing**, which is a different question. Good options:

- **Ethereal** (nodemailer's own test service): captures mail and gives a preview URL,
  nothing is really delivered. Ideal for a demo.
- **Gmail app password**: real delivery, free, low limits.
- **Resend / Brevo free tier**: real delivery, better deliverability than Gmail.

All three are just SMTP credentials into the *existing* adapter — no new code, only
`.env` values. Worth confirming which is meant before building anything.

### 3. Deploy to Vercel free tier

⚠️ **Vercel can host the frontend, but not this API as-is.** Three blockers, all real:

- **The news ticker uses Socket.IO.** Vercel's serverless functions can't hold a WebSocket
  open. The ticker would fall back to its REST polling path and lose live updates.
- **Prisma + serverless needs connection pooling.** Each cold start opens a new Postgres
  connection; a free-tier database runs out of connections quickly. Needs a pooler
  (Prisma Accelerate, Supabase pooler, Neon) — and Supabase is explicitly forbidden by
  `tech-stack.md`.
- **No Postgres on Vercel's free tier.** The database has to live somewhere else — Neon
  and Railway both have usable free tiers.

**Recommended split**: frontend on Vercel (it's a Vite SPA — a perfect fit), API on
Railway or Render free tier (both run a normal long-lived Node process, so Socket.IO and
Prisma work unchanged), Postgres on Neon. All free, and no architectural compromises.

### 4. Deploy without Docker

**Already possible.** Nothing in the API requires containers — `npm run build && node
dist/main.js` is all it needs. Docker is how `architecture.md` specifies *production* on a
VPS; Railway/Render build from source directly.

⚠️ Note that this whole section departs from `architecture.md`, which specifies a Hetzner
VPS running Docker Compose behind Coolify. That's fine for a free test deployment — worth
being explicit that it's a temporary divergence, not a change of plan.

---

## Open questions for review

1. **Trainee rule discriminator** — `Role.barsPublication` is my reading of an ambiguous
   spec (see Stage 03). If VAR intends something different, this is the place to change it.
2. **Activity log category for taxonomy** — product.md's table doesn't name taxonomy.
   Using `CONTENT`; `SETTINGS_BRANDING` is the other candidate.
3. **Publish-time static rendering** — required by `architecture.md` for SEO
   (`ClaimReview` markup, OG tags), not in the nine stages. Still needs a decision.
4. **Empty credentials** — `SPACES_*`, `SMTP_*`, `GEMINI_API_KEY`. Dev adapters are in use,
   so a green test suite does **not** mean uploads or email work in production.
6. **The e2e suite runs against the dev database and pollutes it.** The Trainee harness
   leaves three fact-checks behind per run and can't clean them up through the API (one
   ends PUBLISHED, and deleting published content is correctly refused). Reset command is
   in the harness header. A dedicated test database is the proper fix, and is needed before
   this runs in CI.
5. **`trustedOrigins`** — Better Auth trusts `localhost:5173` but not `127.0.0.1:5173`;
   the two are different origins to its CSRF check. Worth adding both.
