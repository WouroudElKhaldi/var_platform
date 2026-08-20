# VAR Platform — Tech Stack & Tooling Reference

Exhaustive. If a technology choice isn't listed here and isn't in `architecture.md`,
ask before introducing it rather than picking something that seems reasonable —
several "reasonable" defaults (Redis, GraphQL, Supabase, Next.js) were deliberately
evaluated and rejected for this project, see "Forbidden" below.

---

## Backend

- **Runtime**: Node.js (LTS).
- **Framework**: NestJS. Use the standard Nest module structure —
  `src/<feature>/<feature>.module.ts`, `.controller.ts`, `.service.ts`,
  `.dto.ts` per feature. One module per feature area listed in
  `architecture.md`'s "API modules" section.
- **Language**: TypeScript, strict mode on.
- **ORM**: Prisma. Schema lives at `prisma/schema.prisma`. Every model change goes
  through a migration (`prisma migrate dev` locally, `prisma migrate deploy` in
  production) — never hand-edit the database directly.
- **Validation**: `class-validator` + `class-transformer` on DTOs, wired through
  NestJS's `ValidationPipe` globally.
- **Auth**: `@thallesp/nestjs-better-auth` (Better Auth's NestJS integration). Do not
  write custom session/JWT/password-hashing code — Better Auth owns this entirely.
- **API docs**: `@nestjs/swagger`, auto-generated from decorators. Every controller
  needs `@ApiTags`, every route needs `@ApiOperation`.
- **Email**: `nodemailer`, configured against an SMTP relay (connection details from
  environment variables, not hardcoded).
- **Object storage client**: AWS SDK v3 S3 client (`@aws-sdk/client-s3`) pointed at
  DigitalOcean Spaces' S3-compatible endpoint — Spaces is API-compatible with S3, so
  this is the correct client library despite the provider name.
- **Testing**: Jest (ships with Nest's default project template). Write unit tests for
  service-layer business logic, especially the Trainee non-publish rule and permission
  checks — these are exactly the rules that are easy to silently break in a refactor.

## Frontend

- **Framework**: React 19, TypeScript.
- **Build tool**: Vite. Not Next.js, not Create React App.
- **UI components**: shadcn/ui (copied into the repo via its CLI, not installed as an
  opaque npm dependency — this is how shadcn is meant to be used).
- **Styling**: Tailwind CSS. No CSS-in-JS libraries, no separate component library on
  top of shadcn.
- **Routing**: React Router.
- **Data fetching**: TanStack Query (React Query) against the NestJS REST API. No
  Redux, no other global state library — Query's cache is the source of truth for
  server data; use plain React state/context for UI-only state.
- **i18n**: `react-i18next`. Resource files at `src/locales/ar/*.json` and
  `src/locales/en/*.json`, organized by feature (e.g. `ar/fact-checks.json`), not one
  giant file.
- **Forms**: `react-hook-form` + `zod` for validation schemas — this matters
  specifically for the workshop form builder, which needs to construct a Zod schema
  dynamically from a workshop's configured fields at render time.

## Database

- **PostgreSQL**, latest stable major version available in the Docker image used.
- Self-hosted in Docker on the same VPS as the API — not a managed database service.
- Full-text search via PostgreSQL's built-in `tsvector`/`GIN` index. Do not add
  Elasticsearch, Algolia, or Meilisearch.

## Infrastructure

- **Containerization**: Docker + Docker Compose. One `docker-compose.yml` at the repo
  root defining: `api` (NestJS), `db` (Postgres), and a static file server for the
  pre-rendered public pages (e.g. Nginx or Caddy serving a `dist/` folder).
- **VPS**: Hetzner Cloud (or DigitalOcean droplet as an alternative) — see
  `architecture.md` for sizing.
- **Deployment tool**: Coolify, self-hosted on the VPS. Git push to the connected repo
  triggers rebuild/redeploy. Do not set up manual SSH-based deploy scripts as the
  primary deploy path — Coolify is the intended workflow.
- **Object storage**: DigitalOcean Spaces, S3-compatible API, built-in CDN.
- **DNS**: Cloudflare (free plan) — DNS only, no other Cloudflare product is part of
  this stack (not using Cloudflare Workers, R2, Pages, etc.).

## AI

- **Provider**: Google Gemini API (free tier) as primary, Groq (free tier) as fallback.
  Both accessed through a single internal `AiModule` interface in the NestJS backend —
  no direct provider SDK calls from feature modules; everything goes through
  `AiModule` so the provider can be swapped via config.
- Used for: (1) an internal dashboard chatbot for staff, (2) drafting assistance
  during fact-check investigation. Not used for anything public-facing — see
  `product.md`.

## Package management

- `npm` for both backend and frontend, unless the person running this explicitly says
  otherwise. Don't switch to pnpm/yarn mid-project.

---

## Explicitly forbidden — do not introduce these

These were evaluated and deliberately rejected. Do not add them even if a specific task
would be marginally easier with them — if you think one is genuinely necessary, stop
and flag it rather than adding it silently.

| Technology | Why it's off the table |
|---|---|
| **Redis** (or any message broker: BullMQ, RabbitMQ, etc.) | Not needed at this project's scale. Use in-process Node caching and Postgres tables with a `status` column for queue-like needs. |
| **GraphQL** | REST was chosen for simplicity and easier versioning for a future mobile client. Don't add a GraphQL layer alongside or instead of REST. |
| **Next.js** (or any other React meta-framework with built-in SSR) | Explicitly avoided for hosting-cost and simplicity reasons. Use Vite + the publish-time static rendering approach in `architecture.md` instead. |
| **Supabase** | Evaluated and rejected — see `architecture.md` "Why not Supabase." Don't use Supabase Auth, Supabase Storage, or Supabase's Postgres hosting. |
| **AWS S3** (or any storage besides DigitalOcean Spaces) | Storage provider is DigitalOcean Spaces specifically, chosen for flat predictable pricing. The S3-compatible client library is still correct to use — just point it at Spaces' endpoint. |
| **Elasticsearch / Algolia / Meilisearch** | PostgreSQL full-text search is sufficient at this content volume. |
| **A separate public-facing AI chat widget** | Not a technology restriction but a product one — see `product.md`. No AI-facing UI on the public site, ever. |
| **Any browser localStorage/sessionStorage as a source of truth for auth or user data** | Session state goes through Better Auth's mechanisms, not hand-rolled browser storage. |

---

## Coding conventions

- Feature-first folder structure on both backend (`src/<feature>/`) and frontend
  (`src/features/<feature>/`), not a structure organized by technical layer
  (`controllers/`, `services/`, `components/` at the top level).
- Every database field that holds editorial/user-facing text needs `_ar` and `_en`
  variants — see `product.md` and `architecture.md`. Do not add a field in only one
  language "to move faster" — this is exactly the kind of shortcut that's expensive to
  retrofit later.
- Every create/edit/publish/delete action on content, users, roles, settings, or
  registrations should call into the `ActivityLogModule` — check `product.md`'s
  Activity Log categories table before deciding whether an action needs a log entry
  (most do).
- Environment-specific values (API keys, SMTP credentials, database URL, Spaces
  credentials) go in environment variables, never hardcoded or committed.
- Write the RTL (Arabic) layout first for any new UI, then verify the mirrored LTR
  (English) layout — not the reverse order.
