# Manual infrastructure setup

Everything in this file happens outside the repo (web consoles, SSH) and can't be done
by Claude Code. Work through it top to bottom — later phases assume a working deploy
pipeline exists (see `docs/phases/phase-0-setup.md`).

## Demo accounts (local/dev only)

Seeded via `api/prisma/seed.ts` (`npx ts-node --transpile-only prisma/seed.ts` from
`api/`, against a running Postgres) — real Better Auth accounts, real roles, so login
is genuinely testable. Password is the same for all four: **`VarDemo123!`**

| Email | Role |
|---|---|
| `trainee@var.org` | Trainee |
| `editor@var.org` | Editor |
| `supervisor@var.org` | Supervisor |
| `admin@var.org` | Admin |

Not for production — these exist to demo how the dashboard differs per role.

## 1. Hetzner VPS

- [ ] Create a Hetzner Cloud account: https://console.hetzner.cloud
- [ ] New server: **CX32** (4 vCPU / 8GB RAM / 80GB disk), Ubuntu 24.04 LTS, closest
      region to your users (Hetzner has no Middle East region — pick the lowest-latency
      EU one, or use a DigitalOcean droplet instead if bundling billing with Spaces
      matters more, per `docs/architecture.md`).
- [ ] Add your SSH public key during creation (`ssh-keygen -t ed25519` locally first if
      you don't have one).
- [ ] Note the server's public IPv4 address.
- [ ] Recommended hardening: create a non-root sudo user, disable root SSH login, enable
      `ufw` allowing ports 22 (SSH), 80 (HTTP), 443 (HTTPS), and 8000 (Coolify UI,
      temporarily — see below).

## 2. DNS — Cloudflare (free plan)

- [ ] Add your domain to Cloudflare, update nameservers at your registrar to Cloudflare's.
- [ ] Add one **A record** for the domain (e.g. `var.org` or `app.var.org`) pointing at
      the VPS IP. One record is enough — the `web` container proxies `/api/*` to the
      `api` container internally (see `web/nginx.conf`), so there's a single origin.
- [ ] Keep the record **DNS only** (grey cloud, not orange-cloud/proxied) until Coolify's
      automatic HTTPS (Let's Encrypt) is confirmed working — proxying through Cloudflare
      first can break Let's Encrypt's domain validation.

## 3. Coolify (on the VPS)

- [ ] SSH into the VPS, run the official installer:
      `curl -fsSL https://cdn.coollabs.io/coolify/install.sh | bash`
- [ ] Visit `http://<VPS-IP>:8000`, complete the initial admin account setup.
- [ ] Optional: point a subdomain (e.g. `coolify.var.org`) at the VPS for the Coolify UI
      itself, instead of using the bare IP long-term.

## 4. Connect this repo to Coolify

- [ ] Push this repo to a GitHub/GitLab remote (ask Claude to do this once you've
      created the remote — nothing has been pushed anywhere yet).
- [ ] In Coolify: **New Resource → Docker Compose**, connect your Git provider, point it
      at this repo's `main` branch and root `docker-compose.yml`.
- [ ] Set environment variables in Coolify's UI (Settings → Environment Variables) —
      match `.env.example`, `api/.env.example`. At minimum for Phase 0:
      `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`. Add the rest (Better Auth,
      Spaces, SMTP, AI keys) as each later phase starts needing them — the compose file
      already passes them through to the `api` service, so no docker-compose.yml edits
      needed later, just fill in values in Coolify.
- [ ] Attach your domain to the `web` service, enable Coolify's automatic HTTPS.
- [ ] Trigger the first deploy manually. Once it's healthy, enable auto-deploy on push
      to `main` (this is what phase-0's "Done when" checklist means by "a push to main
      successfully deploys via Coolify").

## 5. DigitalOcean Spaces

- [ ] Create a DigitalOcean account, create a **Spaces bucket** (pick a region, e.g.
      `fra1`).
- [ ] Enable the bucket's built-in CDN.
- [ ] API → Spaces Keys → generate an access key + secret.
- [ ] Note the endpoint (`https://<region>.digitaloceanspaces.com`) and CDN endpoint
      (`https://<bucket>.<region>.cdn.digitaloceanspaces.com`).
- [ ] Set `SPACES_ENDPOINT`, `SPACES_REGION`, `SPACES_BUCKET`, `SPACES_ACCESS_KEY_ID`,
      `SPACES_SECRET_ACCESS_KEY` in Coolify (and in `api/.env` locally if you want to
      test uploads from your machine).

## 6. Brevo SMTP (transactional email)

- [ ] Sign up at https://www.brevo.com (free tier).
- [ ] Verify your sending domain (add the SPF/DKIM records Brevo gives you via
      Cloudflare DNS) — needed for deliverability, not just for sending to succeed.
- [ ] Settings → SMTP & API → SMTP: note the host (`smtp-relay.brevo.com`), port
      (`587`), login, and SMTP key.
- [ ] Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` in Coolify.

## 7. AI provider keys

- [ ] Gemini (primary): https://aistudio.google.com → Get API key (free tier).
- [ ] Groq (fallback): https://console.groq.com → API Keys → create new key (free tier).
- [ ] Set `GEMINI_API_KEY`, `GROQ_API_KEY` in Coolify.

---

Once 1–4 are done, Phase 0's "Done when" checklist item "a push to the repo's main
branch successfully deploys via Coolify" can actually be verified. 5–7 can happen any
time before the phase that first needs them (Phase 1 for Spaces/auth, later for
email/AI) — nothing blocks on them today.
