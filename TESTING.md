# Testing arete with GitHub

Mattias can make a test entry directly on GitHub, and arete can read it back
through the GitHub connection. arete does **not** receive Mattias's GitHub
notification emails — arete reads the repository itself. GitHub emails go to
the email address on Mattias's GitHub account.

## Test 1 — GitHub Issue (easiest)

1. Open <https://github.com/matcsp115/gitmore-arete/issues>
2. Click **New issue**.
3. Title: `Test from Mattias`
4. Body: write anything, for example today's date and one line for arete.
5. Click **Submit new issue**.
6. Tell arete in chat: **“Check GitHub”**.
7. arete reads the issue through GitHub and replies with what it received.

## Test 2 — Edit a file on GitHub

1. Open <https://github.com/matcsp115/gitmore-arete/blob/main/ARETE.md>
2. Click the pencil (Edit) icon.
3. Add a line, for example: `Mattias test entry — <date>`
4. Click **Commit changes**.
5. Tell arete in chat: **“Check GitHub”**.
6. arete reads the file and the latest commit, and confirms the new line.

## GitHub email setup (for Mattias)

GitHub notification emails are for Mattias, not arete:

1. GitHub → profile picture → **Settings** → **Emails**: confirm the email
   address is verified.
2. GitHub → **Settings** → **Notifications**: choose email notifications for
   issues, pull requests, and repository activity.
3. On the repo page, click **Watch** → **All Activity** if you want an email
   for every issue/commit in `gitmore-arete`.

## Excel export

In the dashboard, **Download Excel workbook** creates one Excel file with:

- **Emails** sheet — Gmail + Outlook rows (account, from, subject, date,
  status, snippet)
- **Social Media** sheet — Facebook / Instagram / Discord rows (platform,
  account, post, scheduled time, status, link)

Until accounts are connected and synced, the export contains demo/draft rows
so the format can be tested. After connection, the same export uses real
synced email and social rows. CSV export buttons are also available per sheet.
