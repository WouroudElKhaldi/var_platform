# Phase 3 — Public Site

**Goal**: the actual public-facing website — everything a visitor can browse, search,
and do without staff access — is built and usable in both languages.

**Preconditions**: Phase 2 done — content APIs and static rendering work.

Build the full public page list from `product.md`'s "Public website — pages" table.
This phase is large; work through it in the order below rather than jumping around.

---

## Steps

1. **Layout shell.** Header/footer/navigation, language switcher, RTL/LTR-correct at
   every breakpoint. Get this right once, before building individual pages against it.

2. **Home.** Featured + latest fact-checks feed, live verdict-count widget (query the
   `fact_checks` table grouped by verdict).

3. **Fact-checks listing + detail.** Filter by category/verdict/language/date,
   keyword search (Postgres full-text). Detail page renders the Claim/Response
   structure, sources, right-of-reply, archived-evidence links. Confirm this page
   matches what Phase 2's static rendering actually produces — the React route and the
   pre-rendered static file need to agree on URL structure.

4. **Categories & Verdict-type pages.** Pre-filtered versions of the listing page.

5. **Articles listing + detail, Resources listing + detail.** Same pattern as
   fact-checks, simpler.

6. **About, Methodology, Funding Transparency, Contact, Terms, Privacy.** Mostly
   static content pages — but Contact needs a working form (submits to
   `ContactModule`) including the "join the team" path from `product.md`.

7. **Register / Login / Forgot password / My Account.** Build the frontend flows
   against Better Auth's endpoints from Phase 1. My Account: profile, password
   change, newsletter opt-in/out.

8. **Submit a claim (requires login).** The public submission form —
   text/link/photo/video, tagged by `report_type`. Gate behind login; if not logged
   in, redirect to login/register with a return path back to the form.

9. **My Reports.** List every submission by the logged-in user, filterable by
   `report_type`, showing status, linking to the resulting fact-check once published.

10. **Search results page.** Site-wide, across fact-checks/articles/resources at
    minimum.

11. **Newsletter confirm/unsubscribe, 404.** Small but don't skip — these are real
    URLs people land on from email links and broken links respectively.

12. **Comment box UI (submission only).** Build the comment form and display on
    fact-check detail pages, gated to logged-in users. The moderation queue is
    Phase 5 — for now comments can default to a "pending" status with no way to
    approve them yet; that's expected and fine at this point.

---

## Allowed

- Reasonable UI/UX judgment on layout and component design not otherwise specified —
  this project has creative freedom on visual design (see `product.md`/branding notes),
  just build against the runtime branding-settings mechanism from Phase 1, not hardcoded
  colors.

## Not allowed

- A public-facing AI chat widget of any kind — see `tech-stack.md` and `product.md`.
  This is a hard rule, not a placeholder-for-now situation.
- Workshops/Trainings pages — that's Phase 6, on purpose (needs the form-builder
  backend from that phase to render correctly).
- Any dashboard/staff-only screens — Phase 5 onward.

## Done when

- [ ] Every page in `product.md`'s public page table exists and works in both
      languages, with correct RTL/LTR layout.
- [ ] A real user can register, log in, submit a claim with a photo, and see it
      appear on their My Reports page with status "New."
- [ ] Search returns real results from published content.
- [ ] Comment submission works (even though nothing is visible publicly yet, since
      moderation/approval doesn't exist until Phase 5).
