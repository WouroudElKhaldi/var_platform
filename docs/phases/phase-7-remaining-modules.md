# Phase 7 — Remaining Modules

**Goal**: the Email module is fully real (not placeholder templates), Articles/
Resources have full dashboard CMS screens, Analytics exists, and the internal
staff-only AI chatbot is built.

**Preconditions**: Phase 6 done.

---

## Steps

1. **Email template system.** Dashboard screen under Settings → Email Templates:
   rich-text + variable-picker editor (not raw HTML) for each template in the starting
   set from `product.md` (welcome/verify, password reset, submission received,
   submission status changed, fact-check published, newsletter campaign, contact
   acknowledgement, workshop confirmed/reminder/cancelled). AR+EN per template.
   Replace Phase 6's placeholder workshop emails with real templates now.

2. **Send log.** Every send recorded (to, template, status, timestamp) in
   `email_log`, viewable in the dashboard.

3. **Newsletter composer + campaigns.** Pick a template or write one-off content,
   pick a subscriber segment, send. Batch-sending via a Postgres-table queue (a
   `status` column + a scheduled job) — no Redis/message broker, per `tech-stack.md`.

4. **Articles & Resources full CMS.** Dashboard create/edit/publish screens matching
   the pattern established for Fact-Checks in Phase 5, simpler content model.

5. **Analytics dashboard.** Verdict distribution, submissions-per-week trend,
   most-viewed fact-checks, category breakdown — reasonable simple charts, no need
   for a dedicated analytics platform, query the existing tables directly.

6. **Internal AI chatbot.** Dashboard-only, staff-authenticated, behind the
   `AiModule` from `architecture.md` (Gemini primary, Groq fallback). Grounded in web
   search plus VAR's own published archive. Build the chat UI in the dashboard;
   **do not build any equivalent surface on the public site** — re-read `product.md`'s
   AI Assistant section if there's any temptation to add a "quick help" version for
   visitors. The chatbot never has a publish action — it only assists drafting; the
   human still goes through the normal review workflow with whatever it helped
   produce.

---

## Allowed

- Using a straightforward charting library for Analytics (e.g. one already common in
  the React ecosystem) — not specified elsewhere, low-risk choice.

## Not allowed

- Any public-facing AI surface, chat widget, or "ask VAR" feature — this has been
  stated multiple times across the spec because it's the single most likely feature
  to get accidentally half-built by extending the internal chatbot outward. Don't.
- A newsletter/email sending mechanism that depends on Redis or an external queue
  service — the Postgres-table approach from `tech-stack.md` is the whole design.

## Done when

- [ ] Every email template in the starting set is real, editable by non-technical
      staff, and bilingual.
- [ ] A test newsletter campaign sends successfully to a test subscriber list.
- [ ] Articles and Resources have full dashboard CRUD matching the Fact-Check
      editor's quality bar.
- [ ] Analytics page shows real numbers from the actual database.
- [ ] The AI chatbot works in the dashboard for a staff user and is completely
      unreachable/nonexistent for a logged-out or public-only user.
