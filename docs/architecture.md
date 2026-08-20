# VAR Platform — Architecture

## Stack

| Layer | Choice |
|---|---|
| Backend API | NestJS + TypeScript |
| Database | PostgreSQL, self-hosted in Docker on the same VPS as the API |
| ORM | Prisma |
| API style | REST, versioned `/api/v1/...`. No GraphQL. |
| Frontend (public + dashboard) | React 19 + TypeScript + Vite + shadcn/ui + Tailwind. No Next.js. |
| i18n | react-i18next, `ar.json`/`en.json` resource files, RTL-first theme |
| Auth | Better Auth via `@thallesp/nestjs-better-auth` |
| Caching / queue | In-process (Node) + Postgres tables with a status column. No Redis. |
| File/media storage | DigitalOcean Spaces (S3-compatible), flat $5/mo plan, built-in CDN |
| Search | PostgreSQL full-text search (tsvector/GIN index). No Elasticsearch. |
| AI provider | Google Gemini API (free tier) primary, Groq (free tier) fallback, behind an internal `AiModule` |
| Email | Nodemailer + free-tier SMTP relay (e.g. Brevo) |

## Why not Supabase

Considered, rejected. Supabase's free tier auto-pauses a project after 7 days of no
activity — not viable for a live public site (would need Pro, $25/mo, as a fixed floor
from day one). Since a VPS is needed for the API regardless, adding Postgres to that
same VPS is free, has no pause behavior, no storage cap, no vendor lock-in. Better Auth
(handles the auth boilerplate) + DigitalOcean Spaces (handles storage) remove the two
things Supabase would have saved anyway.

## Why not Redis

Not needed at this scale. Rate-limiting and caching are in-process Node. The email send
queue and any other queue-like need is a Postgres table with a `status` column + a
scheduled job checking pending rows.

## Auth — Better Auth

Replaces hand-rolled JWT. `@thallesp/nestjs-better-auth` provides a global guard +
decorators (`@Session()`, `@AllowAnonymous()`, `@OptionalAuth()`) on NestJS controllers.

- Same user/session model for public accounts and staff — a staff member is a user with
  roles attached, not a separate auth system.
- Built-in: email/password, session management, email verification, password reset.
- Available later at no architectural cost (plugins): social sign-on, passkeys, 2FA.
- Better Auth ships an access-control/organizations plugin (roles, permissions,
  invitations) — **evaluate using this as the foundation for the Roles & Permissions
  system** (see product.md) rather than building the roles/permissions tables fully from
  scratch.
- Better Auth has an MCP server for its own docs — use it during development to pull
  current plugin/API details instead of relying on possibly-stale training data. This is
  a dev-time tool only, not something that ships in the product.

## Database schema

Core tables (Prisma models). Every content-bearing text field is duplicated per language
with `_ar`/`_en` suffixes (title_ar, title_en, body_ar, body_en, etc.) — not a separate
translations table.

- **users** — managed by Better Auth's user/session tables; extended with
  `locale_preference`, `newsletter_opt_in`.
- **roles** — `id, name, description, is_system_default`. Not a fixed enum — the four
  starter roles (Trainee/Editor/Supervisor/Admin) are rows, fully editable.
- **permissions** — fixed catalog of atomic permissions (see product.md's permission
  catalog list).
- **role_permissions** — join table (role ↔ permissions).
- **user_roles** — join table (user ↔ role(s), many-to-many).
- **submissions** — `submitter_user_id` (FK, required for public submissions),
  `created_by_staff_id` (for team-flagged items), `report_type` (claim/link/photo/
  video/ai_image), status, priority, assignee.
- **submission_notes** — internal discussion thread on a submission.
- **fact_checks** — title/summary/body (bilingual), category_id, verdict_id,
  author/reviewer/supervisor ids, status, `submission_id` (nullable), published_at,
  view_count, SEO fields, `authored_under_role_id` (snapshot at creation),
  `is_publishable` (boolean, set once at creation, never recalculated — see product.md
  "Trainee/Intern" rule).
- **fact_check_sources** — label, url, type, `archived_url`, `is_right_of_reply`.
- **media / fact_check_media** — media library + join table (role: cover/evidence/
  inline, order).
- **articles** — same shape as fact_checks minus verdict.
- **events** (workshops/trainings) — title/description (bilingual), `format`
  (onsite/online/hybrid), `location_or_platform_note`, `online_link` (private, exposed
  only to confirmed registrants), `capacity` (nullable), `registration_open` (boolean),
  `registration_deadline` (nullable), cover image.
- **event_form_fields** — `event_id, field_type` (text/textarea/email/phone/select/
  multi_select/radio/date/file), `label_ar/en, is_required, options` (JSON, for
  choice-based types), `display_order, help_text_ar/en`.
- **event_registrations** — `event_id, user_id` (nullable — guest allowed), `full_name,
  email, answers` (JSON keyed by field id), `status` (registered/waitlisted/cancelled/
  attended), created_at.
- **resources** — title/description (bilingual), file/external_url, category.
- **comments** — `fact_check_id, user_id, body, status` (pending/approved/hidden).
- **error_reports** — reporter info, message, linked fact-check, status.
- **contact_messages** — general contact form submissions.
- **newsletter_subscribers** — email, status, source.
- **email_templates** — `key, subject_ar/en, body_ar/en` (with `{{variable}}`
  placeholders), updated_by/at.
- **email_log** — template_key, recipient, status, sent_at, error.
- **newsletter_campaigns** — subject, body, segment, status, scheduled_at, sent_at.
- **activity_log** — `category, action, actor_user_id, entity_type, entity_id,
  entity_label, before_value, after_value` (nullable), created_at. Indexed by category,
  actor, entity.
- **site_settings** — key/value store, includes branding keys (primary/secondary/CTA
  color, logo URLs).

## API modules (NestJS)

AuthModule (wraps Better Auth) · UsersModule · RolesModule (CRUD roles, assign
permissions, assign roles to users — Admin-only) · CategoriesModule · VerdictsModule ·
TagsModule · SubmissionsModule · FactChecksModule · MediaModule · ArticlesModule ·
EventsModule (extended with form-field CRUD + public registration endpoint,
rate-limited) · ResourcesModule · CommentsModule · ErrorReportsModule · ContactModule ·
NewsletterModule · EmailModule (templates, send, log, campaigns) · SearchModule ·
ActivityLogModule (write-side hooks from every other module; read-side query/filter for
the dashboard log page) · NotificationsModule · SettingsModule (with a `/branding`
sub-resource) · AiModule.

Every module: versioned REST surface, DTO validation, Swagger/OpenAPI auto-generated
from decorators (doubles as the future mobile app's API reference).

## Rendering — Plan A (publish-time static generation)

Public content pages (fact-checks, articles, workshops, resources) are **not**
server-rendered on every request and the frontend is **not** a pure CSR-only SPA either.
Instead: when a page is published or edited, the backend renders that page's HTML + OG
tags once and serves it as a static file. Everything else (filters, search, My Reports,
comments, workshop registration) is a normal React SPA shell.

Why: gets full SEO (Google indexing) and correct social share-preview cards
(WhatsApp/Facebook) without running a persistent SSR Node process — just static files on
a CDN/Nginx, regenerated only when content changes, which fits the editorial
publish-on-approval workflow naturally. Needs to render two static versions per page
(AR + EN).

## Media delivery — CDN-cached, not server-cached

**Do not build a server-side media cache.** Public media URLs point directly at the
DigitalOcean Spaces CDN endpoint — the browser talks to the CDN, never to the NestJS
API, for any published image/video.

- Set a long `Cache-Control` header (e.g. 30 days) at upload time.
- Give every uploaded file a unique, content-hashed filename. If a fact-check's image is
  replaced, it becomes a new file with a new URL — never overwrite an existing filename.
  This means there is no cache-invalidation logic to write, ever.
- **Exception**: private, pre-publish media (a submission's attached photo before its
  fact-check is published, a workshop registrant's uploaded file) is NOT routed through
  the public CDN. Serve these via short-lived signed URLs generated by the API on
  request (check requester's permission, hand back a URL valid a few minutes). This is
  the one case where media requests go through the NestJS server.

## SEO & credibility infrastructure

- `schema.org/ClaimReview` markup per fact-check (bilingual) — this is what makes
  fact-checks eligible for Google's Fact Check rich-result treatment.
- Open Graph / Twitter Card tags generated at publish time (part of Plan A rendering).
- XML sitemap auto-regenerated on publish, submitted to Search Console for both
  language versions.

## Deployment

- **VPS**: Hetzner Cloud, CX32 tier (4 vCPU, 8GB RAM, 80GB disk) recommended, ~$9–13/mo.
  DigitalOcean droplet is a fine alternative if bundling billing with Spaces matters more
  than the price gap.
- **Everything in Docker**: one `docker-compose.yml` — NestJS API, PostgreSQL, static
  file server. Do not install services directly on the host.
- **Coolify** installed on the VPS for deployment: git push → auto rebuild/redeploy,
  automatic HTTPS, env vars managed through a UI instead of manual SSH edits. This is
  what makes a solo/part-time build maintainable day to day.
- **DigitalOcean Spaces**: separate $5/mo flat plan (250GB storage + 1TB transfer +
  free CDN) for all media storage/delivery. Separate bill from the VPS unless VPS is
  also on DigitalOcean.
- **Backups**: nightly `pg_dump` from the Postgres container to the Spaces bucket.
- **Domain**: point an A record at the VPS's IP.

## Budget (infrastructure only, monthly)

| Item | Choice | Cost |
|---|---|---|
| VPS (API + Postgres) | Hetzner/DigitalOcean, ~4GB+ RAM | $10–24 |
| Object storage + CDN | DigitalOcean Spaces flat plan | $5 |
| DNS | Cloudflare free plan | $0 |
| Domain | Annual, amortized | ~$1–2 |
| Transactional/newsletter email | Free-tier SMTP relay (e.g. Brevo) | $0 to start |
| AI API | Gemini free tier + Groq fallback | $0 to start |
| Backups | Included in Spaces plan | — |

**Total: ~$15–30/month.**
