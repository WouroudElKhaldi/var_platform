# Phase 9 — Launch (buffer week)

**Goal**: real content is loaded, the editorial team is actually using the system,
and the public site goes live.

**Preconditions**: Phase 8 QA complete.

---

## Steps

1. **Content seeding.** Work with VAR's editorial team to publish an initial batch of
   real fact-checks/articles (not placeholder/lorem-ipsum content) so the public site
   doesn't look empty at launch.

2. **Team onboarding.** Create real staff accounts with correct roles assigned (not
   test accounts) per whoever VAR designates for each of Trainee/Editor/Supervisor/
   Admin.

3. **Branding finalization.** If VAR's real logo/colors have been provided by this
   point, set them via the Branding settings (Phase 1's plumbing, Phase 4's admin UI)
   — this should require zero code changes, confirming that mechanism actually works
   as designed.

4. **DNS + domain cutover.** Point the real domain at the VPS if not already done.
   Confirm HTTPS via Coolify's automatic certificate issuance.

5. **Backups verification.** Confirm the nightly `pg_dump` → Spaces backup job is
   actually running and producing restorable backups — test a real restore into a
   scratch database, don't just confirm the job "completed without error."

6. **Search Console / sitemap submission.** Submit the XML sitemap for both language
   versions to Google Search Console.

7. **Monitoring baseline.** At minimum, confirm Coolify's own health checks/alerts
   are configured so a crashed container is noticed rather than silently down.

8. **Bug fixing against real usage.** As the editorial team starts using the system
   for real work during this week, fix issues as they surface — this is expected,
   not a sign Phase 8 was insufficient.

---

## Done when

- [ ] The public site is live on VAR's real domain with valid HTTPS.
- [ ] Real staff are actively using the dashboard for real submissions/fact-checks.
- [ ] A backup restore has been tested successfully at least once.
- [ ] The sitemap is submitted and Search Console shows no critical errors.
