# Phase 1 — Foundation

**Goal**: authentication, the full bilingual database schema, and i18n scaffolding are
all in place and provably working, before any real feature UI is built.

**Preconditions**: Phase 0 done — Docker Compose stack runs, deploy pipeline works,
Spaces upload confirmed.

Read `docs/architecture.md`'s full schema section before starting step 2 — build the
schema as specified there, don't design it fresh.

---

## Steps

1. **Better Auth wiring.** Install and configure Better Auth in the NestJS API per
   `@thallesp/nestjs-better-auth`'s setup docs (use the Better Auth MCP server if
   available to confirm current setup steps rather than relying on training data).
   Confirm: register, login, email verification, password reset, and logout all work
   end to end (can be tested via Swagger/curl before any frontend UI exists for them).
   Same user/session model must serve both public accounts and staff — do not create a
   second auth system for staff.

2. **Full schema migration.** Implement every table listed in `architecture.md`'s
   "Database schema" section as Prisma models, with `_ar`/`_en` fields on every
   content-bearing text column. Run the initial migration. This includes tables whose
   features aren't built until later phases (e.g. `event_form_fields`,
   `activity_log`) — get the schema right now so later phases aren't doing migrations
   that touch tables in ways that risk data loss on a live system down the line.

3. **Roles seed data.** Seed the four default roles (Trainee/Intern, Editor,
   Supervisor, Admin) and the full permission catalog from `product.md`, plus the
   `role_permissions` rows that encode the default logic described there. The actual
   Roles & Permissions *management UI* is Phase 4 — this step is just correct seed
   data and the underlying tables.

4. **i18n scaffolding.** Set up `react-i18next` in the frontend with the `ar`/`en`
   resource file structure from `tech-stack.md`. Build the language-switch mechanism
   (even if only a couple of test strings exist yet). Confirm RTL layout actually
   applies when Arabic is active — set `dir="rtl"` at the appropriate root level and
   verify Tailwind's RTL-aware utilities (or an RTL plugin) are configured, not just
   the text direction.

5. **Branding settings plumbing.** Implement the `site_settings` table read/write path
   and the mechanism for injecting branding values (primary/secondary/CTA color, logo
   URLs) as CSS custom properties at runtime. The actual Branding *settings page UI*
   can be minimal/unstyled for now — the plumbing (settings stored in DB, consumed by
   the frontend theme) is what this phase needs to prove out.

6. **Base API modules.** Scaffold (routes + DTOs + empty service methods, not full
   business logic) every module listed in `architecture.md`'s "API modules" section,
   so later phases are filling in logic rather than creating modules from scratch.

---

## Allowed

- Minimal/placeholder UI for anything whose real design comes in a later phase —
  the goal here is correct data model and working auth, not finished screens.

## Not allowed

- Building the Roles & Permissions *admin UI* (Phase 4) or the workshop form builder
  (Phase 6) — this phase seeds data and builds tables only for those.
- Any public-facing content pages with real content (Phase 2/3).
- Skipping the `_ar`/`_en` field pattern on any table "to add later" — every table
  from `architecture.md` gets built bilingual now.

## Done when

- [ ] Register/login/verify/reset all work end to end via Better Auth.
- [ ] Every table from `architecture.md` exists via a Prisma migration.
- [ ] Default roles + permission catalog + role_permissions seeded correctly per
      `product.md`'s default role logic.
- [ ] Switching language in the frontend flips both text and layout direction (RTL/LTR)
      correctly.
- [ ] Changing a color in `site_settings` (even via a direct DB edit for this test)
      visibly changes the frontend's rendered theme without a rebuild.
- [ ] Every API module from `architecture.md` exists with at least a scaffolded
      controller/service, visible in Swagger.
