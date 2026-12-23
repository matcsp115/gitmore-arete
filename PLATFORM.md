# arete platform — simple launch plan

Mattias's goal: a feasible web platform with a dashboard where users can
subscribe and manage their social media easily. Not sophisticated first —
launch small, test with real users, then extend.

## How Mattias communicates with arete (global coding communicator)

Use this simple formula for every request:

    Build: <what feature>
    For: <who uses it>
    Test: <how we know it works>
    Limit: <simple / no payment yet / approval needed>

Example:
"Build: user login with email. For: subscribers. Test: I can sign up,
log in, and see only my dashboard. Limit: simple, no payment yet."

arete then: designs first if needed → builds code → tests → commits to
GitHub → gives Mattias a test link → Mattias replies with small corrections.

## MVP (launch version)

1. Landing page — what it does, pricing, Subscribe button.
2. User account — sign up / log in (email), each user sees only their data.
3. Dashboard — connect social accounts, prepare posts, queue, approve.
4. Social connections, in this order:
   - Discord (webhook/bot — fastest)
   - Facebook Page + Instagram (Meta app review needed for public users)
   - Later: Threads, X, LinkedIn, WhatsApp
5. Email inbox — Gmail/Outlook combined, alerts, Excel export (already built
   for Mattias; extend per user).
6. Subscription — free trial first; Stripe payment when users are ready.
7. Admin view for Mattias — users, plans, connected accounts, support.

## Architecture (simple, global)

- GitHub `matcsp115/gitmore-arete` — code home, arete commits, Mattias tests.
- Cloudflare Pages — website/dashboard front end, deployed from GitHub.
- Cloudflare Workers — API + scheduled jobs (post publishing, email sync).
- Cloudflare D1 — users, subscriptions, accounts, posts, emails.
- Cloudflare R2 — images, Excel exports, attachments.
- Cloudflare Access / app login — private user dashboards.
- Stripe — subscriptions (later phase).
- Secrets only in Cloudflare secrets, never in GitHub.

## Phases

- Phase 1 (now): Mattias private dashboard working — Gmail, Outlook, alerts,
  Excel, post queue. Cloudflare extension prepared.
- Phase 2: Cloudflare live — login gate, D1/R2 storage, dashboard on the web.
- Phase 3: Multi-user MVP — sign up, subscribe (trial), connect Discord +
  Facebook/Instagram, schedule posts with approval.
- Phase 4: Payments (Stripe), more platforms, analytics, team accounts.

## Rules

- Simple first. One feature at a time, tested before the next.
- Nothing posts without the user's approval.
- Real user data never in the public GitHub repo.
- Every build ends with: test link + what to click + what to reply.

## Managing hundreds/thousands of subscribers (minimal support)

Subscribers never see GitHub or code. They only see a simple front end:
sign up → choose plan → connect accounts with official sign-in buttons →
write post → approve → done. Mattias manages everything from one Admin
dashboard; arete automates the repetitive work.

### Subscriber journey (no coding, no GitHub)

1. Landing page: clear promise, pricing, "Start free trial".
2. Sign up with email or Google; verify email; choose plan.
3. Onboarding wizard, one step per screen:
   - Connect email (Gmail/Outlook official sign-in, or skip)
   - Connect social (Discord, Facebook Page, Instagram official sign-in)
   - Set daily post time and timezone
   - Write first post with arete help, approve it
4. Daily dashboard: combined inbox, alerts, post queue, Excel export.
5. Help inside the product: short videos, one-tap "Ask arete", status page.

### Approval workflow (efficient for Mattias)

- Auto-approve: verified email + trial plan + connected account = active.
  No manual work for normal subscribers.
- Review queue only for exceptions: payment failed, account flagged,
  social connection rejected by provider, abuse/spam signals, refund request.
- Admin dashboard lists: New today, Trial ending, Payment issues,
  Connection errors, Support requests — each with one-tap actions:
  Approve / Extend trial / Pause / Message user / Refund (Stripe).
- Bulk actions: select many users, send announcement, extend trials,
  export user list to Excel.
- Roles: Owner (Mattias), Support helper (limited), Subscriber.
  Helpers never see subscriber email content or tokens.

### Connection management at scale

- Each subscriber's Gmail/Outlook/social tokens stored encrypted per user;
  users can disconnect anytime; tokens auto-refresh; expired connections
  show a friendly "Reconnect" button to the user, not a support ticket.
- Health checks every 15 minutes: connection OK / needs reconnect /
  provider limit. Admin sees counts, not individual mail.
- Provider app reviews (Meta/Google/Microsoft) done once for the platform,
  so subscribers just tap Connect and approve on the official page.
- Rate limits and queues: posts publish through a queue with retries;
  users see "Scheduled / Published / Needs attention" in plain words.

### Minimal technical support

- Self-service: password reset, reconnect account, change plan, cancel,
  download Excel, delete account and data.
- arete first-line support: in-app help answers common questions, checks
  connection health, and only escalates real problems to Mattias with a
  summary and suggested action.
- Templates: welcome, trial ending, payment failed, reconnect account,
  new feature — sent automatically by email/WhatsApp where consented.
- Status + announcements page reduces "is it down?" messages.

### Business controls

- Plans: Free trial, Basic (1 email + 2 social), Pro (4 email + all social),
  Team later. Stripe handles payment, invoices, failed-payment retries.
- Metrics for Mattias: subscribers, trial→paid %, revenue, active posters,
  connection errors, support tickets per 100 users.
- Safety: privacy policy, terms, data deletion, audit log, backups,
  abuse/spam limits, nothing posts without subscriber approval.

### Scale path

- Cloudflare Pages/Workers/D1/R2 scales from tens to thousands of users
  without servers for Mattias to manage.
- Start invite-only beta (10–50 users), fix onboarding, then open sign-up.

## Simple trial now live in GitHub

`trial.html` + `trial.js` on GitHub Pages: subscriber sign-up, pending
approval, admin approve/reject/pause, approved-user email/social connection
journey, test email handling, post queue with approval, and subscriber CSV
export. Trial data stays in the browser (localStorage) for fast testing;
Cloudflare login + D1 replaces it for real subscribers. Trial admin:
admin@arete.local / admin123 — change before real launch.

## Master dashboard + email confirmation stages

`admin.html` shows all subscribers with pending/approved/paused/rejected
status, search/filter, bulk approve, stage progress (1 email verify,
2 admin approval, 3 connect email, 4 connect social, 5 first post),
subscriber CSV export, and an email-confirmation log. Each stage sends the
subscriber a confirmation email with a `confirm.html` link; the subscriber
confirms to proceed to the next stage. Trial sends via email draft/log in
the same browser; live mode sends automatically from Cloudflare + email
service, with tokens stored in D1.
