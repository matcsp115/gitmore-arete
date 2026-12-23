// arete private dashboard API on Cloudflare Workers.
// Protect this Worker with Cloudflare Access (only Mattias's emails allowed).
// Secrets (Google/Microsoft client secrets, tokens) live in Cloudflare secrets,
// never in GitHub. Real email rows live in D1; files/exports live in R2.

function json(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}

function isAllowed(request, env) {
  const email = (request.headers.get("cf-access-authenticated-user-email") || "").toLowerCase();
  const allowed = (env.ALLOWED_EMAILS || "")
    .split(",").map((item) => item.trim().toLowerCase()).filter(Boolean);
  // In production Cloudflare Access sets the header. No header = not signed in.
  return Boolean(email && allowed.includes(email));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return json({ ok: true, service: "arete-dashboard", storage: { d1: Boolean(env.DB), r2: Boolean(env.FILES), kv: Boolean(env.CACHE) } });
    }

    if (!isAllowed(request, env)) {
      return json({ error: "private dashboard — sign in with an allowed email" }, 401);
    }

    if (url.pathname === "/api/inbox") {
      if (!env.DB) return json({ emails: [], setup: "Create D1 database and bind it as DB" });
      const { results } = await env.DB.prepare(
        "SELECT id, account, email, sender, subject, received_at, status, snippet FROM emails ORDER BY received_at DESC LIMIT 100"
      ).all();
      return json({ emails: results, checkedAt: new Date().toISOString() });
    }

    if (url.pathname === "/api/accounts") {
      if (!env.DB) return json({ accounts: [], setup: "Create D1 database and bind it as DB" });
      const { results } = await env.DB.prepare(
        "SELECT provider, email, label, connected_at FROM accounts ORDER BY label"
      ).all();
      return json({ accounts: results });
    }

    return json({ error: "not found" }, 404);
  },

  // Cron Trigger (every 15 minutes): sync Gmail/Outlook into D1, then alert.
  // OAuth tokens are read from encrypted D1 rows / Cloudflare secrets only.
  async scheduled(_event, _env, _ctx) {
    // TODO after Cloudflare + Google/Microsoft OAuth setup:
    // 1. Refresh tokens, fetch Gmail API + Microsoft Graph inbox rows.
    // 2. Upsert into D1 emails table, newest first.
    // 3. Notify Mattias for IDs not seen before.
  }
};
