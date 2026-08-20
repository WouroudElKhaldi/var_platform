# VAR Platform — Product Spec

## Context

VAR is an NGO fact-checking platform (Lebanon), similar in space to Fatabyyano.net and
Chayyek.com. Two intake channels feed the editorial pipeline:

1. Public submissions — a logged-in visitor reports a claim, link, photo, deepfake
   video, or AI-generated image.
2. Team-flagged items — staff spot something trending/suspicious themselves and add it
   directly, no public submission involved.

Both funnel into the same review → publish workflow. Output is a public archive of
fact-checks, articles, and workshop/training content, bilingual (AR/EN) from day one.

---

## User types

- **Public visitor** — no account. Browse, search, read.
- **Public registered user** — has an account (Better Auth). Can submit reports, track
  them ("My Reports"), comment where enabled, register for workshops, manage their
  profile/newsletter preference.
- **Staff** — same `users` table as public accounts, distinguished by role assignment
  (see Roles & Permissions below), not a separate auth system.

---

## Public website — pages

| Page | Notes |
|---|---|
| Home | Featured + latest fact-checks feed, live verdict-count widget |
| Fact-checks — listing | Filter by category, verdict, language, date; keyword search |
| Fact-check detail | Claim / Response two-part layout (see "Fact-check content structure" below); sources; right-of-reply; archived evidence links; schema.org/ClaimReview markup |
| Categories & Verdict-type pages | Pre-filtered listings; both taxonomies are admin-editable data, not hardcoded |
| Workshops & Trainings — listing | Filter Upcoming/Past, onsite/online/hybrid |
| Workshop detail | Description, date/time, format, capacity/seats-left, registration status |
| Workshop registration | Dynamically rendered per-workshop form (see "Workshops & Trainings" below) |
| Articles — listing & detail | Opinion/analysis, distinct content type from fact-checks |
| Resources — listing & detail | Downloadable guides/reports |
| About | Mission, vision, team |
| Methodology | Verification steps, two-stage review process — own page, not buried in About |
| Funding Transparency | Dedicated page: funding sources & exclusions |
| Contact | General contact form + "join the team" path |
| Submit a claim | Requires login |
| Register / Login / Forgot password | Better Auth flows |
| My Account | Profile, password, newsletter preference |
| My Reports | Status tracker for every claim/link/photo/deepfake-video/AI-image the user has submitted — filterable by type; each links to the resulting fact-check once published |
| Search results | Site-wide |
| Terms & Conditions | Include VAR's policy on other outlets linking to/citing its work |
| Privacy Policy | |
| Newsletter confirm / unsubscribe | |
| 404 | |
| Comments | Under specific fact-checks, when enabled per-piece (see "Comments" below) |

**No public-facing AI chat widget.** This was considered and explicitly cut — see
"AI Assistant" below.

---

## Fact-check content structure

Every fact-check is authored as two explicit sections, not one freeform body:

1. **Claim** — the claim as it circulated: screenshot, original publisher, date,
   engagement numbers if relevant.
2. **Response** — evidence, sources, verdict.

Additional fields:
- `archived_url` per source — a backup/archive link (Perma.cc/Ghost Archive-style) in
  case the original post gets deleted.
- `is_right_of_reply` flag on a source — when a claim names a specific person/institution,
  the team contacts them and publishes their response inline as a first-class field, not
  an afterthought paragraph.

---

## Editorial workflow — roles & permissions

**This is not a fixed 4-role system. It's fully admin-configurable.** The four roles
below are the *default seed data* the system ships with, expressed as a specific
permission bundle — not hardcoded logic.

### Default role logic

- **Trainee / Intern** — can only see/work on reports specifically assigned to them by
  a Supervisor. A Supervisor can review and even formally approve their drafts, but
  **the content is permanently barred from ever being published, no matter what.**
  This is enforced as a hard flag on the content record itself, set once at creation
  time (`is_publishable = false`, tied to `authored_under_role_id` snapshotted at
  creation) — NOT derived from the author's current role. If the author is later
  promoted to Editor, their old Trainee-era drafts remain non-publishable. If an admin
  later grants the Trainee role publish rights, existing content from before that change
  stays exactly as it was. **Do not implement this as a simple permission check** — a
  permission change must never be able to retroactively make old training content go
  live.
- **Editor** — unrelated to the Trainee track, does not review/approve Trainee work.
  Can see and work on ANY report (not just assigned ones). Drafts a fact-check, which
  requires Supervisor approval — once approved, it publishes live.
- **Supervisor** — assigns reports to Trainees, reviews/gives feedback on Trainee drafts
  (without ever being able to publish them), gives final approval that publishes an
  Editor's work.
- **Admin** — everything above, plus manage users, roles/permissions, site settings,
  branding. Can override any gate in the system.

### Submission → publish state machine

| State | Who acts | Next state(s) |
|---|---|---|
| New Submission | Public user or staff | Triaged |
| Triaged / Assigned | Supervisor assigns to a Trainee, or an Editor picks it up directly | In Draft |
| In Draft | Trainee or Editor writes it | Submitted for Review |
| Reviewed | Supervisor reviews | Trainee draft → Reviewed (archived, never publishable). Editor draft → Approved → Published, or sent back to Draft |
| Published | — | Unpublished / Archived / Updated |
| Rejected / Spam | Any staff with review permission | Archived — submitter notified via email |

### Configurable permission system

An **Admin-only "Roles & Permissions" page** lets admins:
- Create a new role with any name.
- Toggle atomic permissions, grouped: Reports (view all / view assigned-only / assign to
  others), Content (create draft / edit own draft / edit others' drafts / review /
  publish), Comments (moderate), Taxonomy (manage categories/verdicts/tags), People
  (manage users and roles — admin-restricted by default), Communications (manage email
  templates / send newsletters), and per-dashboard-page access.
- Assign the resulting role to any team member.

Permission catalog (for the `permissions` table): `view_reports_all`,
`view_reports_assigned`, `create_draft`, `edit_own_draft`, `edit_others_draft`,
`review_content`, `publish_content`, `assign_reports`, `moderate_comments`,
`manage_taxonomy`, `manage_users_roles`, `manage_email`, `manage_settings`, plus one
per dashboard page for page-level access.

---

## Public accounts ("My Reports")

- Register/Login/Forgot-password/Reset via Better Auth, email verification required.
- "My Account": profile, password change, newsletter opt-in/out.
- "My Reports": every report the user has submitted (claim/link/photo/deepfake
  video/AI-image), each tagged by type for filtering, with status (New / In Review /
  Published / Rejected) and a direct link to the resulting fact-check once live.
- Rate limiting is per-account, not per-IP.

---

## Workshops & Trainings

Replaces Google Forms for VAR's trainings/workshops (onsite + Zoom/Meet). Motivation:
a Google Form is invisible to Google Search; a real page on VAR's own domain is
indexable, so every workshop becomes a way for new people to find VAR through search.
This absorbs and replaces the earlier simple "Events" content type — one system, not two.

### Public side
- Listing: filter Upcoming/Past, onsite/online/hybrid.
- Detail page: description, date/time, format, location (onsite) or platform note
  (online — actual Zoom/Meet link only revealed to confirmed registrants, never public),
  capacity/seats-remaining, registration CTA reflecting real-time status
  (open/closed/full/waitlist).
- **Registration does NOT require an account** (default assumption — confirm with VAR
  before build, easy to flip to login-required later). Just name + email + whatever
  custom fields that workshop asks for. If a logged-in user registers, link it to their
  account.

### Dashboard side — the form builder is the core of this feature
- **Workshops manager**: create/edit — title/description (AR+EN), date/time, format,
  location/platform link (private, exposed only to confirmed registrants), capacity
  (optional), registration open/close toggle, deadline, cover image.
- **Form builder, per workshop**: staff define exactly the fields for that specific
  workshop's registration. Field types: short text, paragraph, email, phone,
  single-select dropdown, multi-select/checkboxes, radio, date, file upload. Each field:
  label (AR+EN), required/optional, order (reorderable), options list for choice types.
  Two baseline fields (name, email) always exist and can't be removed; everything else
  is entirely staff-defined per workshop. **Different workshops can have completely
  different forms** — this is the actual point of the feature, a fixed one-size-fits-all
  form is what Google Forms already did.
- **Registrants list, per workshop**: everyone registered + their answers as columns,
  CSV export, status (registered/waitlisted/cancelled/attended), mark attendance.
- **Capacity + waitlist**: once a capped workshop fills, further registrants are
  waitlisted, not blocked.
- Confirmation/reminder/cancellation emails send automatically via the Email module
  (new template types: workshop registration confirmed, workshop reminder, workshop
  cancelled).

---

## Comments

A comment box under a published fact-check (like YouTube comments). Full Phase 1 scope
(not deferred):
- Off by default per fact-check; staff with the right permission enables it per-piece
  (e.g. leave off for a hate-speech investigation, where comments would just become a
  new venue for the same hate speech).
- Only logged-in Public Registered Users can comment.
- New comments are hidden until approved (dashboard moderation queue: Approve / Hide /
  Delete, pending-count badge) — not auto-live.

---

## Email module (self-built, dashboard-managed)

Nodemailer + any SMTP provider (start with a free-tier transactional relay, e.g. Brevo).
Not a third-party ESP dependency — VAR owns templates and sending from the dashboard.

- **Template library** (DB-stored, not hardcoded): subject + HTML body with variable
  placeholders (`{{user_name}}`, `{{fact_check_title}}`, `{{verdict}}`, etc.), AR+EN
  versions each. Starting set: welcome/verify-email, password reset, submission
  received, submission status changed, fact-check published, newsletter campaign,
  contact-form acknowledgement, workshop registration confirmed, workshop reminder,
  workshop cancelled.
- **Template editor in dashboard**: rich-text + variable-picker (not raw HTML) under
  Settings → Email Templates — non-technical staff can edit wording.
- **Send log**: every send recorded (to, template, status, timestamp).
- **Newsletter campaigns**: composer (pick template or one-off content, pick segment,
  send). Batch-sending via a Postgres queue table with a status column + scheduled job
  — no Redis/message broker.

---

## AI Assistant — internal-only, no public version

A normal chatbot inside the dashboard for logged-in staff only. Grounded in web search +
VAR's own published archive. Can summarize a submitted claim, suggest search angles,
draft a starting structure for a write-up. **Never publishes anything itself** — every
draft, AI-assisted or not, goes through the same review path as everything else.

**There is no public-facing AI widget of any kind.** This was explicitly cut to remove
an entire category of reputational risk (an AI publicly mis-judging a live claim) —
VAR's actual need was a research aid for staff, not a public verification bot. Don't
build one even if it seems like a natural extension.

Provider: Google Gemini API free tier (genuinely ongoing, not a trial) as primary, Groq
free tier as fast fallback, both behind an internal `AiModule` interface so swapping
providers later is a config change.

---

## Activity Log — categorized, detailed

System-wide log, dashboard-viewable (permission-gated), organized by category:

| Category | What gets logged |
|---|---|
| Submissions | Report created (by whom — public user or staff), assigned, status changed, converted to draft |
| Content | Fact-check/article/workshop/resource created, edited (field-level: old → new value), reviewed, published, unpublished, archived — including the author's role at the time |
| Comments | Posted, approved, hidden, deleted, by whom |
| Users & Roles | Account created/deactivated, role assigned/changed, a role's permissions edited (before/after) |
| Communications | Email template edited, newsletter sent (recipient count, template) |
| Registrations | Workshop form fields changed, a registration received/cancelled, attendance marked |
| Settings & Branding | Any change to site settings, branding, integration config |
| Authentication | Login, failed login, password reset requested/completed |

Every entry: timestamp, acting user, category + action, affected item (type, ID,
human-readable label), before/after value where relevant. Dashboard log page filters by
category, user, date range, and specific item.

---

## Branding — runtime setting, not a build-time decision

Settings → Branding tab (Admin only): primary color, secondary color, CTA/accent color,
logo upload (light + dark), favicon. Stored in `site_settings`, injected as CSS custom
properties at runtime — the whole Tailwind/shadcn theme reads from these variables, so
changing a hex code re-themes the entire site immediately, no redeploy. Build against a
sensible default palette now; real brand assets get applied later without touching code.

---

## Dashboard — full page list

Dashboard home · Submission inbox · Submission details · Fact-check editor · All
fact-checks · Review queue · Workshops manager · Workshop form builder · Workshop
registrants · Articles manager · Resources manager · Topics (categories) manager ·
Verdict-labels manager · Tags manager · Media library · Team accounts & roles · Roles &
Permissions (Admin only) · Comment moderation · Error reports · Contact messages ·
Newsletter subscribers · Email templates · Send newsletter · Analytics · Activity log ·
AI chatbot (staff research assistant) · Settings (branding, site details, email/AI
config) · My profile.
