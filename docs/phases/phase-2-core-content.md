# Phase 2 — Core Content APIs & Media

**Goal**: Fact-Checks, Articles, and Resources can be created, edited, and published
through the API (no UI required yet beyond what's needed to test), media uploads work
end to end through DigitalOcean Spaces, and the publish-time static rendering pipeline
produces real bilingual HTML.

**Preconditions**: Phase 1 done — schema exists, auth works, base modules scaffolded.

---

## Steps

1. **FactChecksModule.** Full CRUD, respecting the Claim/Response two-part content
   structure from `product.md` (two distinct fields/blocks, not one freeform body).
   Implement `fact_check_sources` as a nested resource (add/edit/remove sources on a
   fact-check, including `archived_url` and `is_right_of_reply`). Implement status
   transitions per the state machine in `product.md` — at this phase, transitions can
   be callable by any authenticated staff user; permission-gating each transition by
   role is Phase 4's job, not this one. **Do not skip implementing `is_publishable`
   and `authored_under_role_id`** even though the role system isn't built yet — set
   sensible defaults now (e.g. `is_publishable: true` until Phase 4 wires in the real
   logic) so the schema usage is correct from the start.

2. **ArticlesModule, ResourcesModule.** Same CRUD pattern, simpler (no verdict, no
   two-part structure requirement for articles; resources are mostly file/metadata).

3. **MediaModule.** Upload endpoint accepting images/video, storing to DigitalOcean
   Spaces with a content-hashed filename (never reuse a filename on overwrite — see
   `architecture.md`'s "Media delivery" section) and a long `Cache-Control` header set
   at upload time. Store the resulting public CDN URL (not the raw bucket URL) against
   the `media` table. Confirm the browser can load an uploaded image directly from the
   CDN URL with no involvement from the API after the initial upload.

4. **Categories, Verdicts, Tags modules.** Basic CRUD, bilingual fields, `order`
   field on categories/verdicts for admin-controlled display order.

5. **Publish-time static rendering.** Implement the mechanism described in
   `architecture.md`: when a fact-check/article is published or edited, generate
   static HTML (with correct OG tags and, for fact-checks,
   `schema.org/ClaimReview` markup) for both language versions and write it to the
   location the static file server (from Phase 0's Docker Compose) serves from. Test
   by publishing a real fact-check and confirming the static file exists and renders
   correctly with `curl`, independent of the React app being involved at all.

---

## Allowed

- Building minimal internal/test UI (even a raw form) to exercise these APIs — the
  real dashboard editor UI is Phase 5.

## Not allowed

- Building the public-facing listing/detail pages people will actually browse — that's
  Phase 3. This phase proves the API and rendering pipeline work; Phase 3 builds what
  visitors see.
- Wiring in real role/permission checks on status transitions — Phase 4.
- Skipping the CDN-direct media delivery pattern in favor of "just proxy it through the
  API for now, fix later" — this is the kind of shortcut that's expensive to unwind
  once other code depends on the proxied URL shape.

## Done when

- [ ] A fact-check can be created, given Claim + Response content, sources
      (including an archived_url and a right-of-reply source), and published via API
      calls alone.
- [ ] An uploaded image is retrievable at a CDN URL that never touches the NestJS API.
- [ ] Publishing a fact-check produces a real static HTML file (both AR and EN
      versions) with correct OG tags and ClaimReview markup, verifiable via `curl`.
- [ ] Categories/Verdicts/Tags are all bilingual and admin-orderable via API.
