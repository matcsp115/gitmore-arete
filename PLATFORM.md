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
