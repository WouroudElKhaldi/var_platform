# Phase 4 — Roles & Permissions System

**Goal**: the fully configurable roles/permissions system is built and enforced
server-side across every endpoint that needs it — including the one hard rule that
isn't a normal permission check.

**Preconditions**: Phases 1–3 done. This phase retrofits real permission enforcement
onto endpoints that were built open (any-authenticated-staff) in earlier phases.

**Read `product.md`'s full "Editorial workflow — roles & permissions" section before
starting.** This is the single most important section of the spec to get exactly
right — misreading it produces a system that looks correct in casual testing but is
wrong in a way that matters (letting Trainee content leak to publish).

---

## Steps

1. **Permission-check infrastructure.** Build a NestJS guard (or interceptor) that
   checks a required permission against the current user's role(s)
   (`user_roles` → `role_permissions` → `permissions`). Apply it via a decorator,
   e.g. `@RequirePermission('publish_content')`, on controller methods.

2. **Wire permission checks into every existing endpoint** from Phases 2–3 that needs
   one: fact-check/article status transitions, media upload, taxonomy management,
   comment moderation (once built in Phase 5), user management. Cross-reference the
   permission catalog in `architecture.md`.

3. **Report visibility scoping.** `view_reports_all` vs `view_reports_assigned` must
   actually filter query results (a Trainee's submission-queue query only returns
   items where `assigned_to = current_user_id`), not just hide UI elements — this is
   a data-filtering rule, not a display rule.

4. **The Trainee non-publish rule — implement exactly as specified, not as a
   permission check.** When a fact-check is created:
   - Snapshot the author's current role into `authored_under_role_id`.
   - If that role is flagged as non-publishable (the Trainee/Intern default), set
     `is_publishable = false` on the fact-check record **permanently**.
   - The publish endpoint must check `is_publishable` on the record itself, in
     addition to (not instead of) the acting user's `publish_content` permission.
     A record with `is_publishable = false` cannot be published by anyone, including
     Admin, without an explicit separate "override" action that itself gets logged
     (don't build silent overrides).
   - **Test this specifically**: create a fact-check as a Trainee, promote that user
     to Editor, confirm the old fact-check is still unpublishable. Separately, grant
     the Trainee role `publish_content` permission and confirm existing
     already-created Trainee-authored content is still unpublishable — only content
     created after the change would even be eligible, and only via the correctly
     re-evaluated flag at creation time going forward.

5. **Roles & Permissions admin page.** Build the actual dashboard UI (Admin-only,
   gated by `manage_users_roles`): create a role, name it, toggle permissions grouped
   as described in `product.md`, assign roles to users. This is the first real
   dashboard screen built in this project — establish the dashboard's shared layout
   shell here since Phase 5 builds many more screens on top of it.

6. **Evaluate Better Auth's access-control plugin** (per `architecture.md`) as a
   possible foundation for steps 1–3 before building the permission-check
   infrastructure fully from scratch. If it fits, use it; if it doesn't cleanly
   support the per-record hard-rule in step 4, that specific piece still needs custom
   logic regardless of what handles the rest.

---

## Allowed

- Building the dashboard's shared layout/navigation shell as part of this phase, since
  the Roles & Permissions page is the first dashboard screen — later phases will add
  to this shell, not replace it.

## Not allowed

- Implementing the Trainee non-publish rule as a permission (e.g. "Trainee role lacks
  publish_content permission") instead of a per-record flag. These produce different
  behavior the moment a role's permissions change, and only the per-record version is
  correct per the spec.
- Silent publish overrides — any path that lets `is_publishable: false` content go
  live must be an explicit, logged action, not a side effect of an admin having broad
  permissions.

## Done when

- [ ] All four default roles exist with correct default permissions per `product.md`.
- [ ] An Admin can create a brand-new custom role, assign specific permissions, and
      assign it to a user — and that user's dashboard access reflects exactly those
      permissions.
- [ ] A Trainee only sees reports assigned to them; an Editor sees all reports.
- [ ] The Trainee non-publish rule passes the specific test scenarios in step 4 above.
- [ ] Every endpoint that should be permission-gated actually rejects an
      insufficiently-permissioned request server-side (not just hidden in the UI).
