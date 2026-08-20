# Phase 5 — Dashboard Core

**Goal**: the editorial team can actually do their day-to-day work in the dashboard —
triage submissions, write and review fact-checks, manage taxonomy, moderate comments,
and see a full activity history.

**Preconditions**: Phase 4 done — permission system enforced, dashboard shell exists.

---

## Steps

1. **Submission queue.** Two intake lanes in one view (public submission vs
   team-flagged, per `product.md`), filters (status/priority/assignee/date), bulk
   actions (assign, mark spam). Respect the view-scoping from Phase 4 (a Trainee only
   sees their assigned items).

2. **Submission detail / triage.** Claim text, attached media, submitter info,
   internal notes thread, priority, "Convert to Draft Fact-Check" action (creates a
   linked draft, preserves the `submission_id` reference).

3. **Fact-Check editor.** Full UI for the Claim/Response structure from
   `product.md`/`architecture.md` — this should visually be two distinct sections,
   not one text box with a heading. Verdict selector, category selector, tags, cover
   media (via Phase 2's MediaModule), source list builder (with archived_url and
   right-of-reply fields), SEO fields. Status shown as a visible stepper reflecting
   the state machine.

4. **Review workflow UI.** Implement the actual review screens matching the state
   machine and role logic from Phase 4: a Supervisor's queue shows both "review
   Trainee drafts" (feedback only, no publish action available in the UI at all — not
   just disabled, actually absent, since it's never a valid action) and "review Editor
   drafts" (with a real publish action).

5. **Taxonomy management.** Categories, Verdicts, Tags — create/rename/reorder/
   archive, bilingual fields, verdict color picker.

6. **Comment moderation queue.** Approve/Hide/Delete, pending-count badge, per-fact-
   check toggle for whether comments are enabled at all (staff with the right
   permission per `product.md`).

7. **Activity Log page.** Build the dashboard view over the `activity_log` table:
   filter by category (per the table in `product.md`), by user, by date range, by a
   specific entity. Confirm that actions from steps 1–6 above are actually writing
   log entries — go back and add `ActivityLogModule` calls to any endpoint from this
   phase or earlier that's missing them, cross-checking against the category table in
   `product.md`.

---

## Allowed

- Refining the dashboard shell/navigation built in Phase 4 as more screens are added.

## Not allowed

- A publish button anywhere in the Trainee review flow — this isn't a permissions
  question at this point (Phase 4 already enforced it server-side), it's a UI
  correctness question: don't show a control that would always fail.
- Workshops-related screens — Phase 6.
- Skipping activity-log integration "to add later in bulk" — wire it in per-endpoint
  as each screen is built in this phase; retrofitting logging across many endpoints
  at once later is exactly the kind of cleanup that tends not to happen.

## Done when

- [ ] A full submission → draft → review → publish cycle works end to end through the
      UI for an Editor-authored piece.
- [ ] The same cycle for a Trainee-authored piece correctly dead-ends at "reviewed,"
      with no UI path to publish.
- [ ] Taxonomy changes (e.g. renaming a category) are reflected immediately on the
      public site.
- [ ] A submitted comment can be approved in the dashboard and then appears on the
      public fact-check page.
- [ ] The Activity Log shows real entries for submissions, content changes, and
      comment moderation actions taken during this phase's testing.
