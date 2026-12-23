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
