# Phase 0 — Environment & Repo Setup

**Goal**: a running, empty skeleton — API, database, and frontend all talk to each
other and deploy successfully — before any feature/business logic is written.

**Preconditions**: none. This is the first phase.

Read `docs/tech-stack.md` in full before starting. Do not pick alternate tools for
anything covered there, even if they seem faster to set up.

---

## Steps

1. **Repo structure.** Create a monorepo with two top-level app folders and a shared
   docker-compose at the root:
   ```
   /api          — NestJS backend
   /web          — React/Vite frontend (public site + dashboard, see note below)
   /docs         — already exists, this spec
   docker-compose.yml
   CLAUDE.md
   ```
   Decide and document (in a short `README.md`) whether the public site and the
   dashboard are two separate Vite apps or one app with two route trees. Either is
   fine; pick one and note the reasoning in the README so it's not re-litigated later.

2. **Backend init.** `nest new api` (or equivalent manual setup matching Nest's
   standard structure). Install: Prisma, `class-validator`, `class-transformer`,
   `@nestjs/swagger`, `@thallesp/nestjs-better-auth`, `@aws-sdk/client-s3`,
   `nodemailer`. Set up the global `ValidationPipe` and Swagger module immediately —
   don't defer this to "later."

3. **Prisma init.** `prisma init`. Point `DATABASE_URL` at an environment variable.
   Do not write any models yet beyond a trivial health-check table — schema design is
   Phase 1.

4. **Frontend init.** `npm create vite@latest` with the React + TypeScript template.
   Install Tailwind, initialize shadcn/ui via its CLI, install `react-router`,
   `@tanstack/react-query`, `react-i18next`, `react-hook-form`, `zod`.

5. **Docker Compose.** Write `docker-compose.yml` with three services: `db` (Postgres
   image, named volume for data persistence), `api` (builds from `/api`), and a static
   file service for the eventual pre-rendered public pages (can be a placeholder Nginx
   config for now — real content comes in Phase 2). Confirm `docker compose up` brings
   up all three and the API can reach the database.

6. **VPS + Coolify.** If not already done outside this repo: provision the VPS
   (Hetzner or DigitalOcean per `architecture.md`), install Coolify, connect it to
   this repo. Confirm a push to the main branch triggers a successful (even if
   near-empty) deploy.

7. **DigitalOcean Spaces.** Create the Spaces bucket, generate API credentials, store
   them as environment variables (never committed). Confirm the API can successfully
   upload and retrieve a test file via the S3 client pointed at the Spaces endpoint.

8. **Environment variable baseline.** Create `.env.example` files for both `/api` and
   `/web` listing every variable that will be needed (DATABASE_URL, Better Auth
   secrets, Spaces credentials, SMTP credentials, Gemini/Groq API keys) even before
   all of them are used — this gives whoever configures the server a single checklist.

---

## Allowed

- Installing any package explicitly named in `docs/tech-stack.md`.
- Making reasonable folder-structure decisions not otherwise specified, as long as
  they're feature-first (see conventions in `tech-stack.md`) and documented in the
  README.

## Not allowed

- Writing any feature/business logic — no fact-check model, no auth flows beyond
  confirming Better Auth is wired up, no UI beyond a placeholder page. This phase is
  infrastructure only.
- Introducing anything from the "Explicitly forbidden" table in `tech-stack.md`.
- Skipping the Docker/Coolify setup to "come back to it later" — later phases assume
  a working deploy pipeline exists.

## Done when

- [ ] `docker compose up` starts db + api + static service with no errors.
- [ ] API has Swagger docs reachable at its `/api` (or configured) docs route.
- [ ] Frontend dev server runs and can successfully make one round-trip request to the
      API (a health-check endpoint is enough).
- [ ] A push to the repo's main branch successfully deploys via Coolify.
- [ ] Spaces upload/download confirmed working from the API.
- [ ] `.env.example` exists for both apps.
