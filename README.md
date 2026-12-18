# VAR Platform

<p>
  <img src="docs/screenshots/home-laptop.webp" width="74%" alt="The home page, on a laptop" />
  <img src="docs/screenshots/home-phone.webp" width="21%" alt="The home page, on a phone" />
</p>
<p>
  <img src="docs/screenshots/fact-checks-laptop.webp" width="74%" alt="The fact-checks, on a laptop" />
  <img src="docs/screenshots/fact-checks-phone.webp" width="21%" alt="The fact-checks, on a phone" />
</p>
<p>
  <img src="docs/screenshots/dashboard-laptop.webp" width="74%" alt="The dashboard, on a laptop" />
  <img src="docs/screenshots/dashboard-phone.webp" width="21%" alt="The dashboard, on a phone" />
</p>

Monorepo for VAR (Validated Arab Reports)'s public website, editorial dashboard, and
backend API. See `CLAUDE.md` and `docs/` for the full spec — this file only records
structural decisions made while building Phase 0 that aren't self-evident from the code.

## Layout

```
/api     — NestJS backend (REST, versioned /api/v1/...)
/web     — React 19 + Vite frontend: public site AND staff dashboard, one app
/docs    — product/architecture/tech-stack spec + phase files
docker-compose.yml
```

## Decisions made in Phase 0

**One `web` app, two route trees, not three separate apps.** Public site routes live
at `/`, the staff dashboard at `/dashboard/*`, in a single Vite app (`web/src/App.tsx`).
Same host/domain, same build, same deploy — separated by routing and (from Phase 4
onward) by auth/role guards, not by being different applications. This was a deliberate
choice over splitting `web`/`dashboard` into two apps: one deploy unit is simpler to
operate part-time, and there's no public/staff domain split to manage in DNS or Coolify.

**Rendering: Vite SPA + Plan A, not Next.js.** `docs/architecture.md`'s "Plan A" —
NestJS renders one static HTML+OG file per fact-check/article/workshop page at publish
time, served by Nginx/CDN with zero persistent SSR process — is what's built here, not
a Next.js app. A Next.js static export was considered (it would also avoid a persistent
SSR process) but rejected: it would require rebuilding the *entire* site on every single
publish/edit, which gets slower as VAR's archive grows and is a poor fit for a
continuously-publishing newsroom workflow. Plan A regenerates only the one page that
changed, so publish-to-live latency stays constant regardless of archive size. `docs/tech-stack.md`'s
"no Next.js / no SSR meta-framework" rule stands as originally written — nothing here is
a deviation from the spec.

**Brand assets are real, not placeholders**, sourced from `var-design-identity/`:
- Colors: `#112445` (navy, primary), `#D3B26B` (gold/beige, secondary + CTA/accent),
  `#EEEEEE` (light gray, neutral) — wired into `web/src/index.css` as the light/dark
  theme tokens. Gold was sampled from `Logo Variation/image.png` (a color-reference
  image only, not a VAR logo — see its git history/commit message) after VAR flagged
  that orange shouldn't be the secondary/CTA color. Orange (`#FD5001`, the identity
  PDF's third swatch) wasn't dropped — it's kept as a separate `--highlight` token
  (`bg-highlight`/`text-highlight` in Tailwind) for narrower future uses like verdict
  badges or alerts, outside the three admin-editable branding fields.
- Fonts: Mortend Bold (headings) and Axiforma (Latin text) are licensed, so they are not in this
  repository: the site falls back to other fonts without them. Noto Kufi Arabic (OFL) is included.
- Logo: the تقارير عربية موثقة ("Verified Arab Reports") tagline lockup is the confirmed
  default, in navy/white/orange variants under `web/src/assets/brand/`. No square
  icon-only mark exists in the delivered raster exports (only full wordmark lockups) —
  the current favicon is shadcn's placeholder until a proper icon-only export is
  produced from `var-design-identity/VAR/Logo Variation/Logo Variation.ai`.

These are Phase 0 build-time defaults (CSS custom properties + files in the repo), not
yet database-backed. `site_settings` and the Branding admin page that make them
runtime-editable are Phase 1+ scope per `docs/phases/phase-0-setup.md` ("no models
beyond a trivial health-check table" this phase) — when that lands, it overrides the
same CSS custom properties at runtime, no code change needed here.

## Local development

```
docker compose up --build     # db + api + web, all three
```

- API: http://localhost:3000/api/v1/health · Swagger at http://localhost:3000/api/docs
- Web (via Nginx, production-like): http://localhost:8080
- Web (Vite dev server, hot reload): `cd web && npm run dev` → http://localhost:5173
  (proxies `/api/*` to `localhost:3000`, see `web/vite.config.ts`)
- API without Docker: `cd api && npm run start:dev` (needs `DATABASE_URL` pointing at a
  reachable Postgres — the `db` service from `docker compose up db` works)

Copy `.env.example` → `.env` at the root, in `api/`, and in `web/` (as `.env.local`)
before running anything — see each file for what's required at this phase vs. later.
