# VAR Platform — Build Instructions

VAR is a Lebanese fact-checking NGO. This repo builds their public website, editorial
dashboard, and backend API, ahead of a future mobile app that will consume the same
API. Read this file fully before writing any code, then work through `docs/phases/`
in order — do not skip ahead or work on a later phase's features early, even if it
seems convenient, because later phases assume specific things were already built
correctly in earlier ones (permission enforcement in particular).

---

## How this spec is organized

- **`docs/product.md`** — what to build: every public page, every dashboard page, the
  full editorial workflow, the roles & permissions logic, workshops/trainings,
  comments, email, the AI assistant, the activity log. This is the "what and why."
- **`docs/architecture.md`** — how to build it: tech stack, full database schema, API
  module breakdown, auth approach, media delivery, rendering strategy, deployment,
  budget. This is the "how."
- **`docs/tech-stack.md`** — the exhaustive, literal list of technologies, packages,
  and conventions to use, plus an explicit table of what's forbidden and why. Treat
  this as binding, not as suggestions.
- **`docs/phases/phase-0-setup.md` through `phase-9-launch.md`** — the build order.
  Each phase file has: a goal, numbered steps, an explicit **Allowed** / **Not
  allowed** section specific to that phase, and a **Done when** checklist. Do not
  consider a phase finished until every item in its checklist is genuinely true, not
  approximately true.

Read `product.md` and `architecture.md` in full once at the start of the project —
they're meant to be read together. Then, before starting each phase, re-read that
phase's file in `docs/phases/` immediately before working on it, since each one
references specific sections of `product.md`/`architecture.md` you'll need fresh.

---

## Working process

1. Work through phases in numeric order. Each phase file states its preconditions —
   don't start a phase whose preconditions aren't actually met.
2. Within a phase, do not mark it done until its **Done when** checklist is verified,
   not assumed. Several checklist items specifically ask you to test something (e.g.
   "create a fact-check as a Trainee, promote them, confirm...") rather than just
   confirm code exists — actually perform that test.
3. If a phase's steps seem to require something forbidden in `tech-stack.md`, stop and
   flag it rather than substituting the forbidden tool silently. There is almost
   always a way to do it within the approved stack; if there genuinely isn't, that's
   worth a real conversation, not a silent workaround.
4. If something in `product.md` or `architecture.md` seems ambiguous or
   self-contradictory, flag it rather than guessing — several rules in this spec
   (the Trainee publish rule especially) are precise on purpose, and a "reasonable"
   guess can easily be the wrong one.

---

## Global rules — apply across every phase

### Stack (see `docs/tech-stack.md` for full detail)

- Backend: NestJS + TypeScript + Prisma + PostgreSQL. REST only, versioned
  `/api/v1/...`.
- Frontend: React 19 + TypeScript + Vite + shadcn/ui + Tailwind.
- Auth: Better Auth via `@thallesp/nestjs-better-auth`. Never hand-roll session/JWT
  logic.
- Storage: DigitalOcean Spaces (S3-compatible SDK), CDN-direct delivery to the
  browser — never proxied through the API for public media.
- Everything runs in Docker; one `docker-compose.yml`.
- Bilingual (`_ar`/`_en` fields) on every content table, from the first migration.
  RTL is the primary layout direction; LTR is the mirrored case.

### Forbidden — do not introduce these anywhere, in any phase

| Not allowed | Use instead |
|---|---|
| Redis / any message broker | In-process Node caching; Postgres table + status column for queue-like needs |
| GraphQL | REST, versioned |
| Next.js / any SSR meta-framework | Vite + publish-time static rendering (see architecture.md "Rendering approach") |
| Supabase (auth, storage, or DB hosting) | Better Auth + DigitalOcean Spaces + self-hosted Postgres |
| AWS S3 or any storage other than DigitalOcean Spaces | DigitalOcean Spaces (S3-compatible client is fine, just point it at Spaces) |
| Elasticsearch / Algolia / Meilisearch | PostgreSQL full-text search |
| A public-facing AI chat widget or "ask VAR" feature | AI assistant is dashboard-only, staff-authenticated, never public |
| Hardcoded roles / a fixed enum of job titles | The configurable roles & permissions system in product.md — even the four "default" roles are just seed data |
| Treating the Trainee/Intern publish restriction as a permission check | It's a hard, permanent, per-record flag set at content-creation time — see product.md and phase-4 |

### Every feature, every phase — check before calling something done

- Is it permission-gated correctly, enforced server-side (not just hidden in the UI)?
- Is it genuinely bilingual — both `_ar` and `_en` populated and correctly rendered,
  RTL layout verified (not just Arabic text dropped into an LTR-shaped component)?
- Does it need an Activity Log entry? (Check the category table in `product.md` —
  most create/edit/publish/delete actions do.)
- If it touches public media, is it served via the Spaces CDN URL directly, never
  proxied through the NestJS API?

---

## When you need current library/API details

For Better Auth specifically, use its MCP server (if available in this environment)
to pull current setup/plugin documentation rather than relying on training data —
it's a fast-moving library and stale assumptions about its API surface are a likely
source of subtle bugs. This is a development-time research tool only; it does not
ship as part of the product.
