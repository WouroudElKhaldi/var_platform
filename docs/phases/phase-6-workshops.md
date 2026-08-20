# Phase 6 — Workshops & Trainings

**Goal**: VAR can create a workshop, build a custom registration form for it, and the
public can register — with results manageable from the dashboard. Read `product.md`'s
full "Workshops & Trainings" section before starting; the form builder is the actual
point of this feature, don't under-build it relative to the rest.

**Preconditions**: Phase 5 done (dashboard shell, editor patterns established).

---

## Steps

1. **EventsModule extension.** Implement the extended `events` fields from
   `architecture.md` (format, location/platform note, private online_link, capacity,
   registration_open, registration_deadline). Workshops manager UI in the dashboard:
   create/edit with all these fields, cover image via MediaModule.

2. **event_form_fields CRUD + form builder UI.** This is the core deliverable of this
   phase. Build a dashboard screen, per workshop, where staff:
   - Add a field, choose its type (text/textarea/email/phone/select/multi_select/
     radio/date/file).
   - Set label (AR+EN), required/optional, and — for choice-based types — an editable
     options list.
   - Reorder fields (drag-and-drop or up/down controls).
   - Cannot remove the two baseline fields (name, email).
   Store field definitions in `event_form_fields` with `display_order`.

3. **Dynamic form rendering (public side).** On the public registration page, fetch
   that workshop's `event_form_fields` and render the form dynamically — build the
   Zod validation schema at render time from the field definitions (required/optional,
   type-appropriate validation per field type), not from a hardcoded schema. This is
   the piece that makes "different workshops can ask different questions" actually
   true — verify it by creating two workshops with different field sets and
   confirming both render and validate correctly.

4. **Registration endpoint.** Public, rate-limited, no login required by default (per
   `product.md`'s assumption — confirm this is still correct before building; it's
   flagged as worth confirming with the client). If a logged-in user registers, link
   `user_id`. Store answers as JSON keyed by field id in `event_registrations`.

5. **Capacity + waitlist logic.** When a workshop has a capacity and it's reached,
   new registrations get `status: waitlisted` instead of `registered`, with a clear
   message to the registrant.

6. **Registrants list (dashboard).** Per workshop: table of registrants with their
   answers as columns, status, CSV export, mark-attendance action.

7. **Registration status on public pages.** Workshop listing/detail pages reflect
   real-time status (open/closed/full/waitlist) based on `registration_open`,
   `capacity`, and current registration count.

8. **Email hooks (schema/trigger only — full templates come in Phase 7).** Wire the
   registration endpoint to call the EmailModule for a confirmation send; it's fine
   if the actual template content is placeholder text until Phase 7 builds the real
   template system — the trigger point and data being passed (registrant email,
   workshop details) should be correct now.

---

## Allowed

- Reasonable UX decisions on how the form builder's field-adding interface looks —
  not specified beyond the functional requirements above.

## Not allowed

- A single fixed registration form reused across all workshops — that defeats the
  entire point of this feature, see `product.md`.
- Removing or making the name/email baseline fields optional/deletable.
- Requiring login to register unless this has been explicitly reconfirmed and changed
  from the default in `product.md` — don't silently add a login wall.

## Done when

- [ ] Two different workshops can have completely different registration forms, both
      working correctly end to end (submit, validate, store answers).
- [ ] A capacity-limited workshop correctly waitlists registrants once full.
- [ ] The dashboard registrants list shows real answers per field and exports a
      correct CSV.
- [ ] Workshop listing/detail pages show accurate real-time registration status.
