# Tasks

Living checklist of in-progress work. Updated as items complete.

## Visual "WOW" pass — public site + dashboard

### Phase 0 — Cleanup
- [x] Delete dead `web/src/features/dashboard/DashboardHomePage.tsx` (top-level, unimported)
- [x] Delete empty dirs: `articles-admin/`, `resources-admin/`, `workshops-admin/`, `fact-check-editor/`

### Phase 1 — Shared composites (`web/src/components/composite/`)
- [x] `PageHeader.tsx` — Mortend heading, gold rule, `eyebrow` prop
- [x] `DataTable.tsx` — zebra rows, hover tint, sticky header
- [x] `StatCard.tsx` — `tone` prop (neutral/attention), trend indicator
- [x] `EmptyState.tsx` — `variant` prop (default/public)
- [x] `FormSection.tsx` — `accent` prop (logical gold rail)
- [x] `ContentCard.tsx` — navy placeholder fix, gold hairline accent

### Phase 2 — Dashboard shell (`web/src/components/layout/`)
- [x] `nav-config.ts` — lucide icon per nav item
- [x] `DashboardSidebar.tsx` — icons, gold active-link rail, gold line under logo
- [x] `DashboardTopbar.tsx` — route-derived breadcrumb/section title

### Phase 3 — Public pages
- [x] `FactCheckDetailPage.tsx` — Claim quote-card, Response card container
- [x] `ArticleDetailPage.tsx` — cover image hero, author avatar, drop-cap lead
- [x] `WorkshopDetailPage.tsx` — navy meta info-panel with gold icons
- [x] `ResourceListingPage.tsx` / `ResourceDetailPage.tsx` — type-colored icons/badges, download CTA panel
- [x] `WorkshopListingPage.tsx` — illustrated navy-gradient card imagery
- [x] `AboutPage.tsx` — hero band, pull-quote mission, stat row
- [x] `FactCheckListingPage.tsx` — navy filter pills, heavier search bar

### Phase 4 — Dashboard pages
- [x] `DashboardHomePage.tsx` — "needs attention" queue + activity list
- [x] `AnalyticsPage.tsx` — KPI row, chart-token colors, ranked list
- [x] `FactCheckEditorPage.tsx` — AR/EN visual separation, sticky stepper, accent section
- [x] `SubmissionInboxPage.tsx` / `SubmissionDetailPage.tsx` — color-coded badges, notes timeline
- [x] `TeamAccountsPage.tsx` — avatar chips, role-colored badges
- [x] `RolesPermissionsPage.tsx` — gold-tinted checked cells, role-colored headers
- [x] Spot-check remaining manager pages — confirmed all 16 (Team, ActivityLog, Newsletter,
      ContactMessages, ErrorReports, CommentModeration, Tags/Verdicts/Categories, Workshops/
      Registrants, Resources, Articles, AllFactChecks, DashboardHome, SubmissionInbox) import the
      shared `DataTable`, so all inherited the zebra/hover/sticky-header upgrade automatically.

### Phase 3b — Auth pages (added mid-pass)
- [x] `LoginPage.tsx` / `RegisterPage.tsx` / `ForgotPasswordPage.tsx` / `AuthLayout.tsx` — visual redesign

### Verification
- [x] `npm run build` / `tsc --noEmit` clean (fixed one pre-existing unused-import error unrelated to this pass)
- [ ] Manual spot-check per group, both languages (needs a running dev server + human eyes)
- [x] RTL check — grepped composite components for physical-direction classes (`border-l-`/`border-r-`/`pl-`/`pr-`/`ml-`/`mr-`/`left-`/`right-`): none found
- [ ] Reduced-motion still works (not machine-verifiable, needs manual check)
- [x] Dashboard diff has zero new motion/heavy-transition classes (grepped `features/dashboard`: no `motion/react`, `motion.*`, `whileInView`, `transition-transform`, `transition-all`)

## Global skills installed (this session, `~/.claude/skills/`)

- [x] 23 UI/UX/frontend/a11y skills installed from anthropics/skills, vercel-labs/agent-skills,
      nextlevelbuilder/ui-ux-pro-max-skill, bencium/bencium-marketplace (selective — excluded
      off-topic entries like `negentropy-lens`), and AccessLint/skills. Content-reviewed before
      install, no red flags.
- [x] ~~`frvnkfrmchicago/skills-library-v2` animation-designing skill~~ — confirmed private, user
      said drop it for now.
- [x] Installed all 6 official `better-auth/skills` (best-practices, create-auth,
      email-and-password, organization, two-factor, security) — directly relevant since
      CLAUDE.md mandates Better Auth for this project.

## Auth page layout fix
- [x] `AuthLayout.tsx` — logo was tiny (h-10) and `lg:justify-between` was pinning it to the top
      while shoving the tagline block all the way to the bottom (the "huge gap" reported). Bumped
      logo to h-20 and wrapped the tagline block in `flex-1 items-center` so it's vertically
      centered in the remaining space. Shared by Login/Register/Forgot-password, so fixed for all
      three at once.

## Navbar dropdown fixes
- [x] Redesigned `NavDropdown.tsx` (Fact Checks, Verdict Types) to match `AboutMegaMenu`'s look —
      icon-chip item rows, staggered entrance, navy promo panel with a "view all" CTA.
- [x] Fixed hover-flicker on Fact Checks / Verdict Types / About dropdowns. Real cause was Radix
      `DropdownMenu` defaulting to `modal={true}`, which enables a focus-trap/scroll-lock/dismiss
      layer built for click-driven menus that fights a hover-timer-controlled open state — fixed
      with `modal={false}` on both `NavDropdown.tsx` and `AboutMegaMenu.tsx`. The earlier
      `onOpenAutoFocus` prevention attempt turned out to be a no-op the whole time — `npm run
      build` (which uses `tsc -b`, stricter than the `tsc --noEmit` used for quick checks all
      session) caught that `onOpenAutoFocus` isn't actually a public prop on Radix's
      `DropdownMenuContent` (deliberately kept internal in their types, unlike `onCloseAutoFocus`
      which is public) — removed it from both files since it was silently doing nothing.
- [x] Gave each fact-check category its own icon (Landmark/TrendingUp/BookMarked/Cpu/FlaskConical/
      Trophy/Palette/LayoutGrid/HeartPulse/Leaf) instead of one repeated Tag icon; verdicts keep a
      single fallback icon since they already differentiate by color.

## Content pass — static pages (rephrased from fatabyyano.net reference)
- [x] About / Methodology / Guide / Funding (transparency) / Privacy / Correction Policy — richer,
      original bilingual copy added; Privacy restructured from one paragraph into real sections.

## Homepage additions (new sections)
- [x] "Why VAR exists" — mission/credibility section (eyebrow, heading, body, link to /about)
- [x] "Real news in the age of AI" — deepfakes/AI-generated-media explainer, 3-point icon grid
      (AI text, deepfake video/audio, manipulated images)
- [x] Closing CTA band — "Submit a claim" button to `/submit-claim`, relies on the existing
      `ProtectedRoute` (already wraps that route in App.tsx) for the login-redirect-then-return
      behavior — no bespoke auth check needed on the homepage itself.
      Section order follows the ui-ux-pro-max skill's "Trust & Authority + Conversion" landing
      pattern (Hero → Proof → Credibility → Solution overview → Clear CTA path).

## Accessibility + typography refinement pass (in progress, 3 background agents)
- [x] Public content pages (fact-checks/articles/workshops/resources) — a11y + typography + craft.
      Real bug caught: workshop "registration closed" button was still clickable (`disabled` on
      `Button asChild` doesn't reach the underlying `<a>`); AnimatedCounter no longer spams screen
      readers with every intermediate digit; missing `listing.empty` i18n keys added.
- [x] Dashboard core + shared composites (PageHeader/DataTable/StatCard/EmptyState/FormSection/
      ContentCard) — a11y + typography + craft, zero new motion. Real bugs caught: `DataTable`
      rows with `onRowClick` were mouse-only (keyboard trap, WCAG 2.1.1) — added tabIndex/keydown;
      several pages always rendered `titleAr` regardless of UI language; permission-matrix
      checkboxes had zero accessible name; "new fact-check" button was icon-only with dead margin
      and no visible label; two more contrast failures (PageHeader eyebrow, StatCard trend text).
- [x] Remaining dashboard managers + sidebar/topbar shell — a11y + typography + craft, zero new
      motion. Real bug caught: sidebar group-title text was 4.37:1 contrast (below the 4.5:1 WCAG
      minimum), fixed to 4.99:1; fixed ~10 unassociated Label/Input pairs across Settings/Email
      Templates/My Profile; added aria-live regions (AI chatbot log, form validation).

## Quick fixes (this turn)
- [x] Verdict Types dropdown CTA said "View all fact-checks" (copy-pasted from Fact Checks
      dropdown) — changed to "Browse fact-checks by verdict" (en+ar)
- [x] Public header — logo now paired with the "Validated Arab Reports" slogan underneath

## Cards, media placeholders, and article provenance — done
- [x] `ContentCard.tsx` redesigned: editorial "text-over-image" treatment (gradient scrim, title
      overlaid at the bottom) instead of the old image-then-plain-text layout — used by fact-check
      and article cards.
- [x] Workshop cards redesigned to match (same scrim/overlay treatment, badges moved onto the
      image). Resource cards (list-row style, not image cards) got a matching gold accent edge and
      a video indicator badge.
- [x] Video support added: `FactCheck`/`Article`/`Resource` types gained `videoUrl: string | null`
      (mock data populated on one item each). `ContentCard` shows a play-button overlay + "Video"
      corner badge when present instead of an image; detail pages (`FactCheckDetailPage`,
      `ArticleDetailPage`, `ResourceDetailPage`) render a real `<video controls>` element when
      `videoUrl` is set, falling back to the existing image/placeholder otherwise.
- [x] Articles now carry the original news/claim they're based on — new `Article` fields
      (`originalNewsSummaryAr/En`, `originalNewsUrl`, `originalNewsOrigin: 'SUBMISSION' | 'TEAM'`,
      `originalNewsSubmittedByAr/En`) rendered on `ArticleDetailPage.tsx` as a distinct gold-accent
      panel above the article body, showing what the original claim was and whether it came from a
      public submission or the VAR team itself finding it.
- [x] `npm run build` (full `tsc -b` + `vite build`) clean.

## Live news ticker — done
- [x] Backend: `NewsTickerModule` (`api/src/news-ticker/`) — Prisma model `NewsTickerItem`,
      migrated; polls Google News RSS (ar+en editions) every 5 min via `@nestjs/schedule`, dedupes
      by link, broadcasts new items over a Socket.IO gateway (`/news-ticker` namespace); REST
      `GET /api/v1/news-ticker` (+ `?language=`) and `GET /api/v1/news-ticker/:id`, both
      `@AllowAnonymous()`. Verified live against the real feed — pulling real AP/Yahoo/Al Arabiya
      headlines in both languages.
- [x] Frontend: `NewsTicker.tsx` marquee at the very top of `PublicLayout.tsx` — pure CSS
      `@keyframes marquee` (index.css) so the existing global reduced-motion rule covers it with
      no extra handling; RTL reverses the same keyframe via `[animation-direction:reverse]` rather
      than a second keyframe; pauses on hover. Subscribes to the WS gateway for live updates, REST
      fetch for initial load, filtered to the current UI language. `/news/:id` detail page shows
      the saved item with a clear disclaimer that it's an unverified external headline (not a VAR
      fact-check) and a link to the original publisher.
- [x] Same-origin proxying for the WS path added to both `vite.config.ts` (dev, `ws: true`) and
      `nginx.conf` (prod, upgrade headers) — matches the existing "browser never talks
      cross-origin" convention `auth-client.ts` already established.
- [x] End-to-end smoke-tested: rebuilt+recreated the `api` Docker container, confirmed real news
      items returned from `/api/v1/news-ticker`, confirmed the REST and Socket.IO handshake both
      resolve through the Vite dev proxy.

## Bug fixes (this turn)
- [x] News ticker "glitches"/"takes time to start" on Arabic — it returned `null` while loading,
      so on cold page load (Arabic is the default language) the sticky header jumped down the
      instant data arrived. Now always renders its full-height bar with a loading label in the
      empty state, so there's no layout shift either way.
- [x] Resources page cards had ~0 gap — the wrapping `<Link>` had no `block` class, so it rendered
      as an inline `<a>`, and vertical margin (`space-y-3`) has no effect on inline elements. Added
      `block` and bumped to `space-y-4`.
- [x] Homepage CTA band was visually merging into the footer — `--primary` and `--sidebar` (the
      footer's bg) are the exact same navy hex, so a navy CTA sitting directly above a navy footer
      had no visible seam. Switched the CTA to gold (`bg-accent`, the brand's actual CTA color)
      with a navy button for contrast in both directions.
- [x] Mobile Sheet (public nav + dashboard sidebar, shared component) slide animation smoothed —
      was sliding in from only a partial (`-10`) offset over 200ms; now slides fully off-canvas
      over 300ms with proper ease-out entry / faster ease-in exit.

## Finish all dashboard pages design (in progress, 2 background agents)
- [x] Settings/media/comms group: MediaLibraryPage (was a bare placeholder, now a real dropzone +
      stat row), SettingsPage, EmailTemplatesPage, SendNewsletterPage, NewsletterSubscribersPage,
      AiChatbotPage, MyProfilePage. Zero new motion, `tsc --noEmit` clean.
- [x] Managers/moderation group: ActivityLog (now a real timeline, not a flat table),
      ContactMessages, ErrorReports, CommentModeration (all three got attention-tone stat cards +
      color-coded status), Tags/Verdicts/Categories managers (verdict labels now render as actual
      colored pills), Workshops/Registrants/FormBuilder (form builder now has field-type icons,
      reads as a real tool), Resources/Articles managers (Articles manager was rendering raw
      untranslated status enum text — fixed). All 19 dashboard pages now have full visual
      treatment. Zero new motion, `tsc --noEmit` clean.

## Dark-mode bug: gold-on-gold panels
- [x] Found and fixed a systemic bug across everything built this session: several decorative
      panels used `bg-primary` + `text-accent` together — fine in light mode (`--primary` navy,
      `--accent` gold), but `--primary` flips to gold in dark mode, making the gold accent
      text/icons invisible against a now-gold background. User caught it on the homepage "Why VAR
      exists" panel; found the same bug in `NavDropdown.tsx`/`AboutMegaMenu.tsx`'s promo panels
      and `WorkshopDetailPage.tsx`'s meta panel. Fixed all four by switching to `bg-sidebar`/
      `text-sidebar-foreground`, which stays navy in both themes (same pattern the hero/footer
      already used correctly).

## News ticker — richer detail page
- [x] Google News RSS doesn't include article bodies (aggregator only), but its `<description>`
      field is a real "related coverage" list from other outlets covering the same story — parsed
      that (regex, since it's a small consistent Google-generated snippet, not arbitrary HTML) into
      a new `relatedCoverage Json?` column, migrated. `NewsDetailPage.tsx` now shows it as a real
      list of other real sources, each linking out. Cleared the disposable ticker cache and
      rebuilt+restarted the `api` container so it repopulates with the new field.
- [x] Ticker slowed down (50s → 140s loop) so headlines are actually readable, per feedback.
- [x] Real cause of "Arabic glitches / takes >1min / sometimes doesn't start" — NOT a data problem
      (fetch timing tested at 16-40ms for both languages), purely CSS/RTL. Went through 3
      iterations without a browser to visually confirm each step, so noting the actual sequence:
      (1) forced `dir="ltr"` on just the inner track — fixed the "doesn't start" timing but text
      became fully invisible, because Tailwind's `rtl:` variant matches the nearest `[dir]`
      ancestor in the DOM (still `<html dir="rtl">`), ignoring the track's own `dir="ltr"` — so
      the `rtl:[animation-direction:reverse]` kept firing anyway, now against a box it was never
      designed for; (2) removed the reversal entirely — text became visible and scrolled, but
      vanished exactly at the "Live" label, because the *outer* bar still mirrored under RTL,
      putting the scroll viewport on the opposite physical side from where the LTR-forced track's
      content actually exits; (3) forced `dir="ltr"` on the whole bar, not just the track — same
      fixed physical layout in both languages now, only the text content differs. Confirmed fixed
      by the user.
      Also fixed "shows old language for a second after switching back" — items clear immediately
      on language switch instead of showing stale data until the new fetch resolves.

## Demo setup — flagged issue
- [x] `App.tsx` was hand-edited on disk to unconditionally comment out `<ProtectedRoute>` on
      `/my-account`, `/my-reports`, `/submit-claim` — not something I did. Flagged and reverted:
      that's an always-on bypass with no gate, riskier than it needs to be (would ship unprotected
      in production if ever committed as-is). `ProtectedRoute.tsx`'s `VITE_DEMO_MODE` env-gated
      bypass already covers the same demo need safely (off unless explicitly set).

## Real dashboard CRUD (add/edit/delete/reorder + rich text editor)
User explicitly chose the "quick file-writing hack" over building the real NestJS/Prisma backend
(schema already exists, just not wired to endpoints) — flagged the tradeoff, they made an informed
call given the timeline. Scope: everything, broad pass.

- [x] **Foundation** — extracted all mock data (previously TS literals with helper-function
      relation lookups) to plain `web/src/mocks/data/*.json` via a one-off script using Vite's own
      SSR module loader (guarantees identical resolution to the real app, not hand-transcribed);
      `web/src/mocks/*.ts` are now thin loaders (`export const mockX = xData as X[]`) — zero
      changes needed anywhere else in the app, same exported shape as before.
- [x] **Write layer** — `web/vite-plugins/dev-data-api.ts`, a Vite dev-server-only middleware
      (`apply: 'serve'` — doesn't exist at all in `vite build`) exposing GET/POST/PUT/DELETE/reorder
      on `/__dev-api/<collection>`, read-modify-writing the JSON files directly. Smoke-tested with
      real create+delete round trips, confirmed on disk.
- [x] `web/src/lib/dev-data-client.ts` + `useDevDataMutations.ts` — generic
      create/update/delete/reorder TanStack Query mutation hooks, reusable per collection.
- [x] `web/src/components/composite/RichTextEditor.tsx` — Tiptap (ProseMirror), toolbar
      (bold/italic/strike/code/H2/H3/lists/blockquote/link/image-by-url/undo/redo), bilingual
      `dir` support, styled to match brand. New `ui/toggle.tsx` shadcn primitive added for the
      toolbar buttons.
- [x] `resolveJsonModule: true` added to `tsconfig.app.json` for the JSON imports.
- [x] **Proven end-to-end**: `FactCheckEditorPage.tsx` fully wired — real create/update via the new
      mutation hooks, `RichTextEditor` for claim/response bodies (replacing plain `Textarea`),
      proper payload construction (relations resolved from mock arrays, not stored as raw ids).
      `tsc -b && vite build` passes clean.
- [x] Articles/Workshops/Resources CRUD + editors. New `ArticleEditorPage.tsx` (full editor:
      body via RichTextEditor, cover image, video, and the Original News provenance section).
      Workshops get a real add/edit dialog + the form builder now actually persists (and a
      pre-existing bug was fixed: saving used to duplicate the two baseline fields on every save).
      Resources get add/edit/delete matching the existing file/link/video type-detection logic.
      Reordering here uses up/down buttons, not drag-and-drop, since this agent ran before
      confirming dnd-kit's availability — consistent within itself, just a different interaction
      than the taxonomy managers' drag handles.
- [x] Final integration check: all locale JSON files (3 agents editing `admin.json`/`dashboard.json`
      concurrently) still valid, full `tsc -b && vite build` clean.
- [x] Categories/Verdicts/Tags CRUD + drag-and-drop reorder via dnd-kit. Real bug caught: the
      three manager pages were reading `mockCategories` etc. as static imports with no `useQuery`
      at all, so mutations would've had nothing to invalidate — fixed by wrapping reads in
      `useQuery` matching the mutation hooks' query keys. Reorder persists both array position
      (via the dev-api) and the visible `order` column value. Verdicts got a real color-swatch
      picker. `tsc --noEmit` and `oxlint` both clean.
- [x] Team Accounts / Email Templates / Newsletter / Comment Moderation / Contact Messages / Error
      Reports CRUD and status actions. Team invite/role-change/delete, email templates now save for
      real (RichTextEditor for bodies), newsletter add + subscribe-toggle + delete, comment
      approve/hide/delete, contact messages read/responded/delete, error reports reviewed/
      resolved/delete. `tsc --noEmit` clean. Minor note: ended up with two equivalent "Cancel"
      locale keys (`common.cancel` and `team.cancel`) from two agents working concurrently — not
      broken, just worth consolidating later.

## Submit-claim form richness + dashboard match
- [x] `SubmitClaimPage.tsx` rebuilt beyond text+video: react-hook-form + `useFieldArray` for
      `additionalLinks` (add/remove, URL inputs), a `reasoning` textarea ("why do you think this is
      fake/AI-generated"), grouped into a claim section and an accent-bordered `FormSection` for the
      new detail fields. Persists for real via `createDevDataMutations<Submission>('submissions', ...)`.
      New `Submission` fields: `additionalLinks: string[]`, `reasoning: string | null`.
- [x] `SubmissionDetailPage.tsx` (dashboard) updated to match — shows `reasoning` in an accent-bordered
      box and `additionalLinks` as a clickable list with external-link icons, so staff see everything
      a reporter submitted.

## Email templates — real table
- [x] `EmailTemplatesPage.tsx` rewritten: replaced the old view/edit/delete-button list with a real
      `DataTable` (subject+icon, key badge, last-edited, inline edit/delete icon buttons), a shared
      create/edit `Dialog` (key input, Ar/En `Tabs` with `RichTextEditor` bodies), and an
      `AlertDialog` delete confirmation. Fixed a broken initial `useQuery` (was reading via
      `queryClient.getQueryData` with conflicting `initialData`, would never actually refetch) to
      match the working `queryFn: async () => mockX` pattern used elsewhere. `tsc -b && vite build`
      clean.

## Dashboard design depth pass ("very very very plain" feedback)
- [x] `StatCard.tsx` — added a tone-matched gradient wash, a thin bottom accent rail, and an
      upgraded icon-chip (rounded-xl + ring) so a row of stat cards reads as more than flat white
      tiles. Zero new motion.
- [x] `DashboardHomePage.tsx` — replaced the generic `PageHeader` with a navy hero band (dot-grid
      texture, gold blur accent, user avatar with initials fallback, time-aware greeting, dynamic
      "N items waiting on you" summary line) matching the public site's established hero treatment.
      New locale keys: `home.greetingMorning/Afternoon/Evening`, `home.summaryZero/One/Many` (en+ar).
- [x] Audited the rest of the "very plain" pass against the original design plan: dashboard shell
      (sidebar icons/active rail, topbar breadcrumb), shared composites (DataTable zebra/sticky,
      EmptyState/FormSection/PageHeader accents), `AnalyticsPage.tsx` (KPI row + chart-token colors
      + ranked list), `RolesPermissionsPage.tsx` (role-colored headers + gold-tinted checked cells),
      and `FactCheckEditorPage.tsx` (sticky stepper) were all already implemented in earlier agent
      batches this session — confirmed by direct read, not re-done. `tsc -b && vite build` clean.

## Backlog (not started — needs scoping)

- [ ] Real NestJS/Prisma backend for dashboard CRUD (schema exists, not wired to endpoints) — the
      dev-only file-writing mechanism is an explicitly temporary stand-in per user's own choice,
      not a replacement for it.
- [ ] Consolidate duplicate `common.cancel` / `team.cancel` locale keys (noted above, harmless).
- [ ] Demo tunnel (`DEMO_TUNNEL=1 VITE_DEMO_MODE=true npm run dev` + `cloudflared tunnel`) built and
      ready but never executed — awaiting explicit user go-ahead before exposing the dev server
      publicly.
