# gitmore-arete

Dashboard apps for arete.

**arete daily dashboard** manages email and social media in one place:
Gmail, Outlook, Facebook, Instagram, and Discord — and prepares a post each day.
(The backend also keeps Threads, X, and LinkedIn provider configs for later.)

## What v1 does

- Connection cards for each email/social provider, with search and filters
- Connection summary: connected, email, social, ready-to-connect counts
- Official OAuth sign-in per provider (the dashboard never asks for a password)
- Backend OAuth authorization-code flow, with PKCE where the provider supports it
- Unified inbox area (demo items until Gmail/Outlook sync is added)
- Daily post composer: write once, choose Facebook / Instagram / Discord,
  set a daily time, add to a queue, and approve before anything posts
- “Ask arete to improve” draft suggestions
- Activity log saved in the browser
- No frontend dependencies; backend uses only Node.js built-ins

## Run it

Requires Node.js 18+.

```bash
cp .env.example .env   # then fill in the providers you want
npm start
```

Open <http://localhost:3000>.

Without any `.env` values the dashboard still runs; clicking Connect shows the
exact callback URL and setup needed for that provider.

## Connect a provider

For each provider: create a developer app, register the callback URL, put the
client ID/secret in `.env`, restart the server, then click **Connect** in the
dashboard and approve access on the provider's own sign-in page.

| Provider | Developer console | Callback URL (local) | Env vars |
| --- | --- | --- | --- |
| Gmail | Google Cloud Console | `http://localhost:3000/auth/gmail/callback` | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| Outlook | Microsoft Entra ID | `http://localhost:3000/auth/outlook/callback` | `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` |
| Instagram | Meta for Developers | `http://localhost:3000/auth/instagram/callback` | `META_APP_ID`, `META_APP_SECRET` |
| Facebook | Meta for Developers | `http://localhost:3000/auth/facebook/callback` | `META_APP_ID`, `META_APP_SECRET` |
| Threads | Meta for Developers | `http://localhost:3000/auth/threads/callback` | `THREADS_APP_ID`, `THREADS_APP_SECRET` |
| X | X Developer Portal | `http://localhost:3000/auth/x/callback` | `X_CLIENT_ID`, `X_CLIENT_SECRET` |
| LinkedIn | LinkedIn Developers | `http://localhost:3000/auth/linkedin/callback` | `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET` |
| Discord | Discord Developer Portal | `http://localhost:3000/auth/discord/callback` | `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_WEBHOOK_URL` |

For production, set `BASE_URL` to your public HTTPS URL and register the
matching production callback URLs with each provider. Several providers require
app review before scopes such as publishing or mail sending work for other users.

## Security notes

- Secrets live only in `.env` on the server. `.env` is git-ignored; never commit it.
- Access/refresh tokens are never sent to the browser.
- This starter keeps tokens **in memory only** — restarting disconnects accounts.
  Before real use, add: user login, encrypted token storage in a database, HTTPS,
  CSRF protection, rate limiting, token refresh/revocation, and audit logging.
- Request the smallest scopes you need. Read-only first is a good default.

## Files

- `index.html` — dashboard structure
- `styles.css` — dark-brown / olive / gold AP theme
- `app.js` — provider cards, filters, inbox, drafts, activity
- `server.js` — static server + OAuth connect/callback/disconnect endpoints
- `.env.example` — provider credentials template (no real secrets)

## Next steps

1. Fetch account profile after OAuth so cards show the connected username/email.
2. Sync Gmail/Outlook messages into the unified inbox.
3. Add social post scheduling and per-account analytics.
4. Move tokens to encrypted database storage with refresh handling.

## Daily post workflow

1. arete drafts today’s post (text, image idea, hashtags).
2. Mattias edits and approves it in the queue. Nothing posts without approval.
3. After Facebook/Instagram/Discord are connected, approved posts publish or
   schedule at the daily time set in the dashboard.

Discord note: OAuth identifies the user and their servers. Posting to a channel
uses a Discord bot added to the server, or a channel webhook URL stored only in
`.env` as `DISCORD_WEBHOOK_URL`.

Google Cloud note: only Gmail needs Google Cloud (a project with the Gmail API
enabled and an OAuth web client). The dashboard design, Outlook, Meta, and
Discord connections do not need Google Cloud.

## Excel export and GitHub test entries

- **Download Excel workbook** in the dashboard exports one Excel file with an
  **Emails** sheet (Gmail + Outlook) and a **Social Media** sheet (Facebook,
  Instagram, Discord). Demo/draft rows are used until accounts are connected
  and synced; then the same export uses real rows. Per-sheet CSV buttons are
  also available.
- See [TESTING.md](TESTING.md) for how Mattias can make a test entry directly
  on GitHub (issue or file edit) and have arete read it back, plus GitHub
  email notification setup. Note: arete reads the repository through GitHub;
  GitHub notification emails go to Mattias, not arete.

## Multiple verified emails

The dashboard includes Gmail, Outlook, Gmail 2, and Outlook 2 connection
cards. In **My verified emails**, Mattias can add every email address he has
verified (address + label only, never a password). Those verified emails are
included in the Excel **Emails** sheet. Live mail sync for each account still
needs that account's OAuth connection (Google Cloud for Gmail accounts,
Microsoft Entra for Outlook accounts).

## Email alerts

Click **Enable email alerts** in the dashboard to be alerted anytime a new
email arrives in a verified email account (Gmail / Outlook / Gmail 2 /
Outlook 2). The dashboard checks `GET /api/inbox` every minute and shows a
browser notification plus an in-dashboard alert for each new message.
GitHub Pages alone cannot read an inbox: alerts need the Node backend running
with the email account connected via OAuth and mail sync enabled. For alerts
in arete chat even when the dashboard is closed, connect Gmail to arete and
ask arete to watch for new mail.

## Final Gmail view (3–4 Gmail accounts)

Each Gmail account connects separately (Gmail 1–4 cards, each with its own
connected status and address). The unified inbox then combines mail from all
connected Gmail/Outlook accounts into one list sorted newest first, with a
label showing which account each email belongs to. Filter buttons show All
accounts or one account only. Excel export includes every account in the
Emails sheet with account, time, sender, subject and status.

## Real Gmail + Outlook sync

`GET /api/inbox` now syncs real mail from every connected Gmail 1–4 and
Outlook 1–2 account (Gmail API + Microsoft Graph), combines it newest first,
labels each row with its account, and refreshes expired tokens server-side.
To turn it on: run this backend on an HTTPS host, create a Google Cloud OAuth
client (Gmail API enabled) and a Microsoft Entra app registration, put the
client IDs/secrets in server-side `.env`, register each
`/auth/<provider>/callback` URL, then click Connect in the dashboard and sign
in on Google/Microsoft. Alternatively, connect Gmail/Outlook to arete in Muse
for chat alerts and mail help without hosting the dashboard backend.
