# Extending arete: GitHub → Cloudflare private storage

Goal: keep GitHub as the code home, and extend the live private dashboard to
Cloudflare so Mattias can open it with his own login anywhere.

## Architecture

- **GitHub `matcsp115/gitmore-arete`** — code, design, version history.
  Public test site on GitHub Pages shows design/demo only, never real email.
- **Muse private dashboard** — live real Gmail + Outlook today, only Mattias.
- **Cloudflare Pages** — dashboard front end deployed from GitHub on push.
- **Cloudflare Workers** (`cloudflare/worker.js`) — private API:
  `/api/health`, `/api/inbox`, `/api/accounts`, plus a 15-minute Cron Trigger
  to sync Gmail/Outlook and alert on new mail.
- **Cloudflare Access** — login gate. Only Mattias's allowed emails
  (`ALLOWED_EMAILS`) can open the dashboard/API.
- **Cloudflare D1** (`cloudflare/schema.sql`) — private database:
  accounts, emails, verified_emails, post_queue, settings.
- **Cloudflare R2** — private files: Excel exports, attachments, post media.
- **Cloudflare KV** — cache/session helpers if needed.
- **Cloudflare secrets** — Google/Microsoft client secrets and tokens.
  Never commit secrets or real email data to GitHub.

## Setup order

1. Connect Cloudflare to arete (Muse connector) and confirm the account.
2. Create D1 database `arete-dashboard`, R2 bucket `arete-files`, KV namespace.
3. Fill the binding IDs in `wrangler.toml` (IDs are not secrets).
4. Apply `cloudflare/schema.sql` to D1.
5. Deploy the Worker + Pages front end from GitHub.
6. Put Cloudflare Access in front, allowing only Mattias's emails.
7. Add Google Cloud / Microsoft Entra OAuth apps, store secrets in
   Cloudflare, register callback URLs, connect Gmail 1–4 and Outlook.
8. Turn on the 15-minute Cron sync + new-email alerts.
9. Verify: signed-out visitor sees Access login; Mattias sees combined
   Gmail + Outlook inbox newest first; Excel export saves to R2.

## Safety rules

- Real email, tokens and secrets never go in the public GitHub repo.
- Nothing posts to social media without Mattias's approval.
- Alerts only for new mail in verified/connected accounts.

## Deploy from GitHub to Cloudflare (simple path)

1. Mattias connects Cloudflare to arete and approves creating resources.
2. Cloudflare Pages/Workers Builds connects to GitHub repo
   `matcsp115/gitmore-arete`, branch `main`.
3. Every commit arete pushes to GitHub auto-deploys to Cloudflare.
   Pull requests get preview links for testing before launch.
4. Front end: dashboard/trial/admin pages. API: Cloudflare Worker
   (`cloudflare/worker.js`). Database: D1 (`cloudflare/schema.sql`).
   Files/Excel/media: R2. Secrets: Cloudflare secrets, never GitHub.
5. Cloudflare Access or platform login protects admin/master dashboard.
6. Email confirmation sending: add an email service API key as a
   Cloudflare secret; Worker sends stage emails automatically.

### Free limits (enough for beta)

- Pages static hosting: free, unlimited static requests, 500 builds/month.
- Workers API: 100,000 requests/day free.
- D1 database: 5 GB total, 5M rows read/day, 100K rows written/day free.
- R2 files: 10 GB/month free, free egress.
- Upgrade trigger: sustained thousands of active subscribers or heavy
  email sync; Workers Paid starts around US$5/month.

## Live deployment (2026-12-23)

- Cloudflare Pages project `arete-dashboard`, connected to GitHub
  `matcsp115/gitmore-arete` branch `main`, auto-deploys on commit.
- Live URL: https://arete-dashboard-5su.pages.dev
  (trial at /trial, master dashboard at /admin)
- D1 database `arete-dashboard` created:
  ID 10dea7cf-15b7-4b89-84f4-e4797c5b1377
- R2 bucket not created yet: activating R2 requires Mattias to add a
  payment method (free tier $0/month, charges only beyond free limits).
- Next: bind D1 to Worker/Pages Functions, apply schema, move subscriber
  login/approval/confirmation data from browser storage to D1, add email
  service secret for automatic confirmation emails, protect admin.

- Mattias decision (2026-12-23): no credit card at this stage until
  everything can run. Skip R2; use Pages + Workers + D1 free tier and
  GitHub for code. Revisit R2/Stripe only after the platform works.
