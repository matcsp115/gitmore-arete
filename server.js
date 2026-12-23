/*
  arete connections dashboard — backend

  Security model:
  - OAuth client secrets live only in .env on the server. Never put them in browser code.
  - The browser never sees access/refresh tokens.
  - This starter keeps tokens in memory only, so restarting the server disconnects
    accounts. For production, store tokens encrypted in a database, add user login,
    HTTPS, CSRF protection, rate limiting, and audit logging.
  - No provider password is ever collected by this app. Users sign in on the
    provider's official OAuth page.
*/

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

// Tiny .env loader (no dependencies). Real deployments should use a secret manager.
try {
  for (const line of fs.readFileSync(path.join(__dirname, ".env"), "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }
} catch { /* .env is optional until a provider is configured */ }

const PORT = Number(process.env.PORT || 3000);
const BASE_URL = (process.env.BASE_URL || `http://localhost:${PORT}`).replace(/\/$/, "");
const META_VERSION = process.env.META_GRAPH_VERSION || "v21.0";

const PROVIDERS = {
  gmail: {
    name: "Gmail",
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    scopes: [
      "openid", "email", "profile",
      "https://www.googleapis.com/auth/gmail.readonly",
      "https://www.googleapis.com/auth/gmail.send"
    ],
    extraAuth: { access_type: "offline", prompt: "consent" },
    pkce: true
  },
  outlook: {
    name: "Outlook",
    clientId: process.env.MICROSOFT_CLIENT_ID,
    clientSecret: process.env.MICROSOFT_CLIENT_SECRET,
    authUrl: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
    tokenUrl: "https://login.microsoftonline.com/common/oauth2/v2.0/token",
    scopes: ["openid", "profile", "offline_access", "User.Read", "Mail.Read", "Mail.Send"],
    pkce: true
  },
  instagram: {
    name: "Instagram",
    clientId: process.env.META_APP_ID,
    clientSecret: process.env.META_APP_SECRET,
    authUrl: `https://www.facebook.com/${META_VERSION}/dialog/oauth`,
    tokenUrl: `https://graph.facebook.com/${META_VERSION}/oauth/access_token`,
    scopes: ["instagram_basic", "instagram_content_publish", "pages_show_list"]
  },
  gmail2: {
    name: "Gmail 2",
    clientId: process.env.GOOGLE2_CLIENT_ID,
    clientSecret: process.env.GOOGLE2_CLIENT_SECRET,
    authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    scopes: [
      "openid", "email", "profile",
      "https://www.googleapis.com/auth/gmail.readonly",
      "https://www.googleapis.com/auth/gmail.send"
    ],
    extraAuth: { access_type: "offline", prompt: "consent" },
    pkce: true
  },
  outlook2: {
    name: "Outlook 2",
    clientId: process.env.MICROSOFT2_CLIENT_ID,
    clientSecret: process.env.MICROSOFT2_CLIENT_SECRET,
    authUrl: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
    tokenUrl: "https://login.microsoftonline.com/common/oauth2/v2.0/token",
    scopes: ["openid", "profile", "offline_access", "User.Read", "Mail.Read", "Mail.Send"],
    pkce: true
  },
  gmail3: {
    name: "Gmail 3",
    clientId: process.env.GOOGLE3_CLIENT_ID,
    clientSecret: process.env.GOOGLE3_CLIENT_SECRET,
    authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    scopes: ["openid", "email", "profile", "https://www.googleapis.com/auth/gmail.readonly", "https://www.googleapis.com/auth/gmail.send"],
    extraAuth: { access_type: "offline", prompt: "consent" },
    pkce: true
  },
  gmail4: {
    name: "Gmail 4",
    clientId: process.env.GOOGLE4_CLIENT_ID,
    clientSecret: process.env.GOOGLE4_CLIENT_SECRET,
    authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    scopes: ["openid", "email", "profile", "https://www.googleapis.com/auth/gmail.readonly", "https://www.googleapis.com/auth/gmail.send"],
    extraAuth: { access_type: "offline", prompt: "consent" },
    pkce: true
  },
  facebook: {
    name: "Facebook",
    clientId: process.env.META_APP_ID,
    clientSecret: process.env.META_APP_SECRET,
    authUrl: `https://www.facebook.com/${META_VERSION}/dialog/oauth`,
    tokenUrl: `https://graph.facebook.com/${META_VERSION}/oauth/access_token`,
    scopes: ["pages_show_list", "pages_manage_posts", "pages_read_engagement"]
  },
  threads: {
    name: "Threads",
    clientId: process.env.THREADS_APP_ID,
    clientSecret: process.env.THREADS_APP_SECRET,
    authUrl: "https://threads.net/oauth/authorize",
    tokenUrl: "https://graph.threads.net/oauth/access_token",
    scopes: ["threads_basic", "threads_content_publish"]
  },
  x: {
    name: "X",
    clientId: process.env.X_CLIENT_ID,
    clientSecret: process.env.X_CLIENT_SECRET,
    authUrl: "https://twitter.com/i/oauth2/authorize",
    tokenUrl: "https://api.twitter.com/2/oauth2/token",
    scopes: ["tweet.read", "tweet.write", "users.read", "offline.access"],
    pkce: true,
    basicAuthToken: true
  },
  linkedin: {
    name: "LinkedIn",
    clientId: process.env.LINKEDIN_CLIENT_ID,
    clientSecret: process.env.LINKEDIN_CLIENT_SECRET,
    authUrl: "https://www.linkedin.com/oauth/v2/authorization",
    tokenUrl: "https://www.linkedin.com/oauth/v2/accessToken",
    scopes: ["openid", "profile", "email", "w_member_social"]
  },
  discord: {
    // OAuth identifies the user and their servers. Posting to a channel is
    // done with a Discord bot added to the server, or a channel webhook URL
    // kept in .env (DISCORD_WEBHOOK_URL) — never in browser code.
    name: "Discord",
    clientId: process.env.DISCORD_CLIENT_ID,
    clientSecret: process.env.DISCORD_CLIENT_SECRET,
    authUrl: "https://discord.com/oauth2/authorize",
    tokenUrl: "https://discord.com/api/oauth2/token",
    scopes: ["identify", "guilds"]
  }
};

// Demo-only token store. Replace with encrypted database storage in production.
const tokens = new Map();       // providerId -> token response (server-side only)
const pendingStates = new Map(); // state -> { providerId, codeVerifier, createdAt }

function redirectUri(providerId) {
  return `${BASE_URL}/auth/${providerId}/callback`;
}
function isConfigured(provider) {
  return Boolean(provider.clientId && provider.clientSecret);
}
function base64url(buffer) {
  return buffer.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function sendJson(res, status, value) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(value));
}
function redirect(res, location) {
  res.writeHead(302, { location, "cache-control": "no-store" });
  res.end();
}
function setupPage(res, providerId, provider) {
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  res.end(`<!doctype html><meta charset="utf-8"><title>${provider.name} setup</title>
    <body style="font-family:system-ui;background:#17100b;color:#fff7e8;padding:40px;line-height:1.6">
    <h1>${provider.name} is not configured yet</h1>
    <p>Create a developer app with ${provider.name}, add this callback URL:</p>
    <p><code>${redirectUri(providerId)}</code></p>
    <p>Then put its client ID and secret in <code>.env</code> (see <code>.env.example</code>) and restart the server.</p>
    <p><a style="color:#e5b95c" href="/">Back to dashboard</a></p></body>`);
}

async function exchangeCode(providerId, provider, code, codeVerifier) {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri(providerId),
    client_id: provider.clientId
  });
  if (!provider.basicAuthToken) body.set("client_secret", provider.clientSecret);
  if (codeVerifier) body.set("code_verifier", codeVerifier);

  const headers = { "content-type": "application/x-www-form-urlencoded", accept: "application/json" };
  if (provider.basicAuthToken) {
    headers.authorization = "Basic " + Buffer.from(`${provider.clientId}:${provider.clientSecret}`).toString("base64");
  }
  const response = await fetch(provider.tokenUrl, { method: "POST", headers, body });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || `Token exchange failed (${response.status})`);
  }
  return data;
}

function accountFromIdToken(token) {
  try {
    if (!token.id_token) return null;
    const payload = JSON.parse(Buffer.from(token.id_token.split(".")[1], "base64url").toString("utf8"));
    return payload.email || payload.preferred_username || payload.upn || null;
  } catch { return null; }
}
async function refreshToken(providerId, provider, token) {
  if (!token.refresh_token) return token;
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: token.refresh_token,
    client_id: provider.clientId,
    client_secret: provider.clientSecret
  });
  const response = await fetch(provider.tokenUrl, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.access_token) throw new Error(data.error_description || "token refresh failed");
  const updated = { ...token, ...data, refresh_token: data.refresh_token || token.refresh_token };
  tokens.set(providerId, updated);
  return updated;
}
async function validToken(providerId, provider) {
  let token = tokens.get(providerId);
  if (!token) return null;
  const expiresAt = token.connectedAt && token.expires_in
    ? Date.parse(token.connectedAt) + Number(token.expires_in) * 1000 : 0;
  if (expiresAt && Date.now() > expiresAt - 60000) token = await refreshToken(providerId, provider, token);
  return token;
}
function headerValue(headers, name) {
  return headers?.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || "";
}
async function fetchGmail(providerId, provider, token) {
  const headers = { authorization: `Bearer ${token.access_token}`, accept: "application/json" };
  const listResponse = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=20&q=in:inbox", { headers });
  const list = await listResponse.json().catch(() => ({}));
  if (!listResponse.ok) throw new Error(list.error?.message || `Gmail sync failed (${listResponse.status})`);
  const account = token.account || provider.name;
  const emails = [];
  for (const message of list.messages || []) {
    const response = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${message.id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
      { headers }
    );
    const data = await response.json().catch(() => ({}));
    if (!response.ok) continue;
    const date = new Date(Number(data.internalDate) || headerValue(data.payload?.headers, "Date") || Date.now());
    emails.push({
      id: `${providerId}:${data.id}`,
      account,
      provider: providerId,
      from: headerValue(data.payload?.headers, "From"),
      subject: headerValue(data.payload?.headers, "Subject") || "(no subject)",
      date: date.toISOString(),
      time: date.toLocaleTimeString("en-HK", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Hong_Kong" }),
      snippet: data.snippet || "",
      unread: (data.labelIds || []).includes("UNREAD")
    });
  }
  return emails;
}
async function fetchOutlook(providerId, provider, token) {
  const response = await fetch(
    "https://graph.microsoft.com/v1.0/me/mailFolders/inbox/messages?$top=20&$orderby=receivedDateTime desc&$select=id,subject,from,receivedDateTime,bodyPreview,isRead",
    { headers: { authorization: `Bearer ${token.access_token}`, accept: "application/json" } }
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error?.message || `Outlook sync failed (${response.status})`);
  const account = token.account || provider.name;
  return (data.value || []).map((message) => {
    const date = new Date(message.receivedDateTime);
    return {
      id: `${providerId}:${message.id}`,
      account,
      provider: providerId,
      from: message.from?.emailAddress?.name || message.from?.emailAddress?.address || "",
      subject: message.subject || "(no subject)",
      date: date.toISOString(),
      time: date.toLocaleTimeString("en-HK", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Hong_Kong" }),
      snippet: message.bodyPreview || "",
      unread: !message.isRead
    };
  });
}
async function fetchInbox() {
  const emailProviders = ["gmail", "outlook", "gmail2", "outlook2", "gmail3", "gmail4"];
  const connectedAccounts = emailProviders.filter((id) => tokens.has(id));
  const emails = [];
  const errors = {};
  for (const providerId of connectedAccounts) {
    const provider = PROVIDERS[providerId];
    try {
      const token = await validToken(providerId, provider);
      const rows = providerId.startsWith("gmail")
        ? await fetchGmail(providerId, provider, token)
        : await fetchOutlook(providerId, provider, token);
      emails.push(...rows);
    } catch (error) {
      errors[providerId] = error.message;
    }
  }
  emails.sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  return { emails, connectedAccounts, errors, checkedAt: new Date().toISOString() };
}

const MIME = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".md": "text/markdown" };
function serveStatic(req, res, pathname) {
  const file = pathname === "/" ? "index.html" : pathname.slice(1);
  if (!["index.html", "styles.css", "app.js"].includes(file)) return false;
  const full = path.join(__dirname, file);
  res.writeHead(200, { "content-type": `${MIME[path.extname(file)]}; charset=utf-8` });
  res.end(fs.readFileSync(full));
  return true;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, BASE_URL);
  const parts = url.pathname.split("/").filter(Boolean);

  try {
    if (url.pathname === "/api/inbox") return sendJson(res, 200, await fetchInbox());
    if (url.pathname === "/api/connections") {
      const connections = Object.fromEntries(Object.entries(PROVIDERS).map(([id, provider]) => [id, {
        configured: isConfigured(provider),
        connected: tokens.has(id),
        // Account labels are filled in by provider profile calls in the next step.
        account: tokens.get(id)?.account || null
      }]));
      return sendJson(res, 200, { connections });
    }

    if (parts[0] === "api" && parts[1] === "disconnect" && req.method === "POST") {
      tokens.delete(parts[2]);
      return sendJson(res, 200, { ok: true });
    }

    if (parts[0] === "auth" && PROVIDERS[parts[1]] && parts.length === 2) {
      const providerId = parts[1];
      const provider = PROVIDERS[providerId];
      if (!isConfigured(provider)) return setupPage(res, providerId, provider);

      const state = base64url(crypto.randomBytes(24));
      let codeVerifier = null;
      const params = new URLSearchParams({
        response_type: "code",
        client_id: provider.clientId,
        redirect_uri: redirectUri(providerId),
        scope: provider.scopes.join(providerId === "instagram" || providerId === "facebook" ? "," : " "),
        state,
        ...(provider.extraAuth || {})
      });
      if (provider.pkce) {
        codeVerifier = base64url(crypto.randomBytes(48));
        const challenge = base64url(crypto.createHash("sha256").update(codeVerifier).digest());
        params.set("code_challenge", challenge);
        params.set("code_challenge_method", "S256");
      }
      pendingStates.set(state, { providerId, codeVerifier, createdAt: Date.now() });
      return redirect(res, `${provider.authUrl}?${params}`);
    }

    if (parts[0] === "auth" && PROVIDERS[parts[1]] && parts[2] === "callback") {
      const providerId = parts[1];
      const provider = PROVIDERS[providerId];
      const code = url.searchParams.get("code");
      const state = url.searchParams.get("state");
      const pending = pendingStates.get(state);
      pendingStates.delete(state);
      if (!code || !pending || pending.providerId !== providerId || Date.now() - pending.createdAt > 10 * 60 * 1000) {
        return redirect(res, `/?error=${encodeURIComponent("invalid or expired OAuth state")}`);
      }
      const token = await exchangeCode(providerId, provider, code, pending.codeVerifier);
      tokens.set(providerId, { ...token, account: accountFromIdToken(token), connectedAt: new Date().toISOString() });
      return redirect(res, `/?connected=${providerId}`);
    }

    if (serveStatic(req, res, url.pathname)) return;
    return sendJson(res, 404, { error: "not found" });
  } catch (error) {
    console.error(error);
    if (parts[0] === "auth") return redirect(res, `/?error=${encodeURIComponent(error.message)}`);
    return sendJson(res, 500, { error: "server error" });
  }
});

server.listen(PORT, () => {
  console.log(`arete dashboard running at ${BASE_URL}`);
  for (const [id, provider] of Object.entries(PROVIDERS)) {
    console.log(`${provider.name}: ${isConfigured(provider) ? "configured" : "setup needed"} — callback ${redirectUri(id)}`);
  }
});
