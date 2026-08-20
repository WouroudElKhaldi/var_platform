# Phase 8 — Polish & QA

**Goal**: everything built in Phases 1–7 is verified correct, not just "looks like it
works." This phase is testing and fixing, not new features.

**Preconditions**: Phases 1–7 functionally complete.

---

## Steps

1. **SEO verification.** Confirm every published fact-check's static HTML (both
   languages) has correct `schema.org/ClaimReview` markup — validate against Google's
   structured data testing approach, not just eyeballing the JSON-LD. Confirm OG tags
   render correct preview cards (test a real share link in WhatsApp/Facebook's
   debuggers if possible). Confirm the XML sitemap includes both language versions and
   regenerates on publish.

2. **Accessibility pass.** Keyboard navigation through key flows (submit a claim,
   register for a workshop, browse and filter fact-checks). Screen-reader spot-check
   on the public site especially — VAR's reference platforms explicitly market
   screen-reader support as a credibility feature, this isn't optional polish.

3. **Cross-device QA.** Mobile and desktop, both languages, both directions (RTL/LTR)
   — specifically check components that are easy to get subtly wrong in RTL
   (icon-plus-text buttons, form field alignment, the workshop form builder's
   drag-reorder controls).

4. **Bilingual QA — full pass, not spot checks.** Go through every page in
   `product.md`'s two page-inventory lists (public + dashboard) in both languages and
   confirm: no untranslated strings, no layout breakage from longer/shorter text in
   either language, RTL is correct (not just mirrored text with LTR-shaped
   components).

5. **Permission-system QA.** Re-verify every acceptance item from Phase 4's "Done
   when" list against the now-complete system, plus: log in as each of the four
   default roles and confirm the dashboard shows exactly the screens/actions each
   should have access to, nothing more.

6. **Form-builder QA.** Every field type from Phase 6, end to end: create a field of
   each type, confirm required/optional validation, confirm the registrants list
   displays and exports each type's data correctly (especially file uploads and
   multi-select).

7. **Activity log audit.** Spot-check that a representative action from every
   category in `product.md`'s Activity Log table actually produced a log entry during
   this phase's testing. Fix any gaps found.

8. **Security pass.** Confirm rate limiting is active on public endpoints
   (submission, registration, contact, login). Confirm private/pre-publish media
   (per `architecture.md`'s exception) is genuinely inaccessible without a valid
   signed URL — try guessing/constructing a direct Spaces URL for an unpublished
   item's media and confirm it fails.

---

## Allowed

- Fixing bugs found during this phase, including refactors if a bug reveals a
  structural issue (e.g. a permission check that was applied inconsistently).

## Not allowed

- New features. If something looks missing, check whether it's actually specified in
  `product.md`/`architecture.md` before building it — this phase is about the spec as
  written, not expanding scope.

## Done when

- [ ] All items in this phase's steps are verified, not just assumed working.
- [ ] Every "Done when" checklist from Phases 1–7 re-passes against the final
      integrated system (not just in isolation when each phase was first built).
