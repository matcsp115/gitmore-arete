# Free cloud storage options — no credit card stage

Mattias decision: no credit card until everything can run. Cloudflare R2 is
skipped for now because activation requires a payment method.

## Candidates to test

| Service | Free space | Best for arete | Catch |
|---|---|---|---|
| Cloudflare D1 (already created) | 5 GB database | Subscribers, approval, stages | API permissions/browser setup |
| Supabase | 500 MB Postgres + 1 GB files, 50k auth users | Login, email confirmation, storage in one | Free project pauses after 7 idle days |
| Neon | 1 GB Postgres/project, 5 GB object storage | Database + files, many projects | Compute sleeps when idle |
| Turso | 5 GB SQLite, 100 databases | Simple subscriber database | Database only, no file storage/auth |
| Appwrite Cloud | 2 GB storage, 75k users | Auth + database + files | Pauses after 1 idle week |
| Backblaze B2 | 10 GB object storage | Excel, attachments, media files | File storage only |
| Tigris | 5 GB object storage | S3-style files, zero egress | Small monthly operation limits |
| Cloudinary | 25 credits/month (~25 GB storage/bandwidth mix) | Post images/video | Credits shared across usage |

## Recommended test order

1. Supabase first: built-in auth + email confirmation + file storage solves
   subscriber login and confirmation email without a card.
2. Keep Cloudflare Pages front end + D1 as the main platform record.
3. Backblaze B2 or Tigris later for Excel/attachment files if needed.
4. Cloudinary only when subscribers upload post images/video.

## Test checklist for each

- Sign up with gitmore2@gmail.com, confirm no card requested.
- Create project/bucket, upload a test Excel and image, download them back.
- Create a test subscriber, send confirmation email, confirm stage.
- Check limits, pause/idle behaviour, and export/delete data.
- Record result here before choosing for production.

## Decision update (2026-12-23)

Mattias has tried Supabase before and finds it good enough, better than
Cloudflare for this stage. Pivot: Supabase as main backend (auth, email
confirmation, Postgres database, file storage), Cloudflare Pages as front
end host connected to GitHub. Keep D1 as backup/record only unless needed.
No credit card until everything runs.

## Supabase project created (2026-12-23)

- Organisation: arete (Free plan, no credit card)
- Project: arete-dashboard, ref grmwqjsqiezgxhwueibz
- URL: https://grmwqjsqiezgxhwueibz.supabase.co
- Region: Southeast Asia (Singapore) ap-southeast-1
- Auth: email provider enabled, sign-up allowed, confirm email on
- Storage: private bucket arete-files created
- Schema: supabase/schema.sql ready to apply in SQL Editor
- Next: apply schema, get anon/publishable key, connect trial/admin
  front end to Supabase Auth + subscribers table, test stoneverse sign-up
  confirmation email end to end.

## Brevo SMTP live (2026-12-24)
- Brevo Free account gitmore2@gmail.com, sender verified, 300 emails/day, no card.
- Supabase custom SMTP enabled via Brevo (smtp-relay.brevo.com:587, sender arete <gitmore2@gmail.com>), email rate limit 100/hour.
- SMTP key stored only in Supabase/Brevo, never in GitHub.
- Dashboards: Master navy Modern SaaS compact; Subscriber clean white/green, own data only.
