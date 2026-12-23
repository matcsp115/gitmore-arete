const PROVIDERS = [
  { id: "gmail", name: "Gmail 1", type: "email", icon: "✉️", blurb: "Read, search, draft and send. Needs Google Cloud OAuth.", scopes: "Gmail read + send" },
  { id: "outlook", name: "Outlook", type: "email", icon: "📬", blurb: "Microsoft mail in the same inbox view.", scopes: "Mail read + send" },
  { id: "gmail2", name: "Gmail 2", type: "email", icon: "✉️", blurb: "Second Gmail account. Needs its own Google Cloud OAuth client.", scopes: "Gmail read + send" },
  { id: "outlook2", name: "Outlook 2", type: "email", icon: "📬", blurb: "Second Outlook / Microsoft account.", scopes: "Mail read + send" },
  { id: "gmail3", name: "Gmail 3", type: "email", icon: "✉️", blurb: "Third Gmail account, combined by time below.", scopes: "Gmail read + send" },
  { id: "gmail4", name: "Gmail 4", type: "email", icon: "✉️", blurb: "Fourth Gmail account, combined by time below.", scopes: "Gmail read + send" },
  { id: "facebook", name: "Facebook", type: "social", icon: "👍", blurb: "Page posts and comments via Meta.", scopes: "Pages + manage posts" },
  { id: "instagram", name: "Instagram", type: "social", icon: "📷", blurb: "Posts, captions and media via Meta.", scopes: "Instagram basic + publish" },
  { id: "discord", name: "Discord", type: "social", icon: "💬", blurb: "Server/channel posts via bot or webhook.", scopes: "Identify + guilds; bot/webhook to post" }
];

// Final inbox model: accounts stay separate, mail is combined newest first.
const DEMO_INBOX = [
  { account: "Gmail 2", from: "GitHub", title: "Your email was verified", tag: "verified", time: "17:20" },
  { account: "Gmail 1", from: "Google", title: "Security alert: new sign-in", tag: "security", time: "17:05" },
  { account: "Gmail 4", from: "Discord", title: "New message in your server", tag: "social", time: "16:48" },
  { account: "Gmail 3", from: "Outlook team", title: "Welcome to your combined inbox", tag: "setup", time: "16:30" },
  { account: "Outlook", from: "Microsoft", title: "Account activity summary", tag: "daily", time: "15:12" },
  { account: "Gmail 1", from: "arete", title: "Today’s post draft is ready for your approval", tag: "daily", time: "09:00" }
];

const $ = (id) => document.getElementById(id);
let connections = {};
let backendAvailable = false;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}
function store(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function save(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

function tick() {
  const now = new Date();
  $("time").textContent = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit", minute: "2-digit", timeZone: "Asia/Hong_Kong"
  }).format(now);
  $("date").textContent = new Intl.DateTimeFormat("en-GB", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Hong_Kong"
  }).format(now);
}
tick();
setInterval(tick, 30000);

function logActivity(text) {
  const items = store("arete-activity", []);
  items.unshift({ text, at: new Date().toISOString() });
  save("arete-activity", items.slice(0, 6));
  renderActivity();
}
function renderActivity() {
  const items = store("arete-activity", []);
  $("activity").innerHTML = items.length
    ? items.map((item) => `<li><strong>${escapeHtml(item.text)}</strong><span>${new Date(item.at).toLocaleString()}</span></li>`).join("")
    : "<li><strong>No activity yet</strong><span>Connect an account or queue a post to begin.</span></li>";
}

async function loadConnections() {
  try {
    const response = await fetch("/api/connections", { headers: { accept: "application/json" } });
    if (!response.ok) throw new Error("backend unavailable");
    connections = (await response.json()).connections || {};
    backendAvailable = true;
  } catch {
    backendAvailable = false;
    connections = Object.fromEntries(PROVIDERS.map((p) => [p.id, { connected: false, configured: false }]));
  }
  renderProviders();
}

function renderProviders() {
  $("providers").innerHTML = PROVIDERS.map((provider) => {
    const state = connections[provider.id] || {};
    const status = state.connected
      ? `Connected${state.account ? ` as ${escapeHtml(state.account)}` : ""}`
      : state.configured ? "Ready to connect" : "Setup needed in .env";
    const action = state.connected
      ? `<button type="button" class="ghost" data-disconnect="${provider.id}">Disconnect</button>`
      : backendAvailable
        ? `<a class="button" href="/auth/${provider.id}">Connect ${provider.name}</a>`
        : `<button type="button" data-connect-soon="${provider.id}">Connect ${provider.name}</button>`;
    return `
      <article class="provider">
        <div class="provider-top"><span class="provider-icon" aria-hidden="true">${provider.icon}</span>
        <span class="pill ${state.connected ? "on" : ""}">${provider.type}</span></div>
        <h3>${provider.name}</h3>
        <p>${provider.blurb}</p>
        <p class="muted small">${provider.scopes}</p>
        <p class="status">${status}</p>
        ${action}
      </article>`;
  }).join("");

  document.querySelectorAll("[data-connect-soon]").forEach((button) => {
    button.addEventListener("click", () => {
      const provider = PROVIDERS.find((item) => item.id === button.dataset.connectSoon);
      const message = `${provider.name} connection needs the dashboard backend running with OAuth setup. GitHub Pages is the test/design version, so Connect cannot sign in here yet — no 404, nothing is broken. Test verified emails, alerts, post queue and Excel here first.`;
      logActivity(message);
      alert(message);
    });
  });
  document.querySelectorAll("[data-disconnect]").forEach((button) => {
    button.addEventListener("click", async () => {
      await fetch(`/api/disconnect/${button.dataset.disconnect}`, { method: "POST" }).catch(() => {});
      logActivity(`Disconnected ${button.dataset.disconnect}`);
      loadConnections();
    });
  });
}

let queue = store("arete-post-queue", []);
function renderQueue() {
  $("stat-queue").textContent = queue.length;
  $("queue").innerHTML = queue.length
    ? queue.map((post, index) => `
      <li><strong>${escapeHtml(post.time)} · ${post.channels.map(escapeHtml).join(", ")}</strong>
      <span>${escapeHtml(post.text)}</span>
      <span><button type="button" class="ghost small-button" data-approve="${index}">Approve</button>
      <button type="button" class="ghost small-button" data-remove="${index}">Remove</button>
      ${post.approved ? " Approved ✓" : ""}</span></li>`).join("")
    : "<li><strong>Queue is empty</strong><span>Add today’s post above.</span></li>";

  document.querySelectorAll("[data-approve]").forEach((button) => {
    button.addEventListener("click", () => {
      queue[Number(button.dataset.approve)].approved = true;
      save("arete-post-queue", queue);
      logActivity("Approved a queued post");
      renderQueue();
    });
  });
  document.querySelectorAll("[data-remove]").forEach((button) => {
    button.addEventListener("click", () => {
      queue.splice(Number(button.dataset.remove), 1);
      save("arete-post-queue", queue);
      renderQueue();
    });
  });
}

function selectedChannels() {
  return [...document.querySelectorAll(".channel.active")].map((b) => b.dataset.channel);
}
document.querySelectorAll(".channel").forEach((button) => {
  button.addEventListener("click", () => button.classList.toggle("active"));
});

function updateCount() { $("count").textContent = `${$("draft").value.length} characters`; }
$("draft").value = store("arete-daily-draft", $("draft").value);
$("draft").addEventListener("input", () => { save("arete-daily-draft", $("draft").value); updateCount(); });
updateCount();

$("post-time").value = store("arete-post-time", "09:00");
$("post-time-label").textContent = $("post-time").value;
$("post-time").addEventListener("change", () => {
  save("arete-post-time", $("post-time").value);
  $("post-time-label").textContent = $("post-time").value;
});

$("queue-post").addEventListener("click", () => {
  const text = $("draft").value.trim();
  const channels = selectedChannels();
  if (!text || !channels.length) {
    $("draft-status").textContent = "Write a post and choose at least one channel.";
    return;
  }
  queue.push({ text, channels, time: $("post-time").value, approved: false, createdAt: new Date().toISOString() });
  save("arete-post-queue", queue);
  $("draft-status").textContent = "Added to queue. Approve it when ready.";
  logActivity(`Queued a post for ${channels.join(", ")}`);
  renderQueue();
});

$("improve").addEventListener("click", () => {
  const ideas = [
    "Good morning from arete 🌿 One small olive today: pick one clear priority, do it with care, and grow a leaf. What is your one thing today? #arete #OneSmallOlive",
    "arete means excellence, not perfection. Today’s small step: clear your inbox, choose one priority, prepare one good post. #arete #DailyDashboard",
    "Dark brown roots, olive leaves, gold AP. arete is preparing today’s post — simple, honest, useful. What should we share today?"
  ];
  $("draft").value = ideas[Math.floor(Math.random() * ideas.length)];
  save("arete-daily-draft", $("draft").value);
  updateCount();
  $("draft-status").textContent = "arete suggested a new draft. Edit it before approving.";
});

function renderInbox(filter = "all") {
  const items = DEMO_INBOX
    .filter((item) => filter === "all" || item.account === filter)
    .slice()
    .sort((a, b) => String(b.time).localeCompare(String(a.time)));
  $("inbox").innerHTML = items.length ? items.map((item) => `
    <li><strong>${escapeHtml(item.time)} · ${escapeHtml(item.account)} · ${escapeHtml(item.from)}</strong><span>${escapeHtml(item.title)} · ${escapeHtml(item.tag)}</span></li>
  `).join("") : "<li><strong>No mail</strong><span>No demo mail for this account yet.</span></li>";
}
document.querySelectorAll("[data-inbox-filter]").forEach((button) => {
  button.addEventListener("click", () => renderInbox(button.dataset.inboxFilter));
});
renderInbox();

const params = new URLSearchParams(location.search);
if (params.get("connected")) logActivity(`Connected ${params.get("connected")}`);
if (params.get("error")) logActivity(`Connection problem: ${params.get("error")}`);

renderActivity();
renderQueue();
loadConnections();

// ---- Excel export: one workbook, Emails sheet + Social Media sheet ----
// Demo rows are exported until Gmail/Outlook/social accounts are connected
// and synced by the backend; then the same export uses the synced rows.
function emailRows() {
  const verified = store("arete-verified-emails", []).map((item) => ({
    Account: item.label || "Verified email",
    From: item.email,
    Subject: "Verified email account",
    Date: item.addedAt ? item.addedAt.slice(0, 10) : "",
    Status: "verified",
    Snippet: "Added by Mattias after verification. Connect OAuth to sync real mail."
  }));
  return [...verified, ...DEMO_INBOX.map((item) => ({
    Account: item.account || item.from,
    From: item.from,
    Subject: item.title,
    Date: `${new Date().toISOString().slice(0, 10)} ${item.time || ""}`.trim(),
    Status: item.tag,
    Snippet: "Demo row — connect Gmail/Outlook to export real mail."
  }))];
}
function socialRows() {
  const rows = [];
  for (const post of queue) {
    for (const channel of post.channels) {
      rows.push({
        Platform: channel,
        Account: "",
        Post: post.text,
        ScheduledTime: post.time,
        Status: post.approved ? "approved" : "queued",
        Link: ""
      });
    }
  }
  if (!rows.length) {
    for (const platform of ["facebook", "instagram", "discord"]) {
      rows.push({
        Platform: platform,
        Account: "",
        Post: $("draft").value.trim(),
        ScheduledTime: $("post-time").value,
        Status: "draft",
        Link: ""
      });
    }
  }
  return rows;
}
function xmlEscape(value) {
  return String(value ?? "").replace(/[<>&"']/g, (c) => ({
    "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;"
  }[c]));
}
function sheetXml(name, rows) {
  const headers = rows.length ? Object.keys(rows[0]) : ["No data"];
  const headerRow = `<Row>${headers.map((h) => `<Cell><Data ss:Type="String">${xmlEscape(h)}</Data></Cell>`).join("")}</Row>`;
  const bodyRows = rows.map((row) =>
    `<Row>${headers.map((h) => `<Cell><Data ss:Type="String">${xmlEscape(row[h])}</Data></Cell>`).join("")}</Row>`
  ).join("");
  return `<Worksheet ss:Name="${xmlEscape(name)}"><Table>${headerRow}${bodyRows}</Table></Worksheet>`;
}
function download(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
function toCsv(rows) {
  const headers = rows.length ? Object.keys(rows[0]) : [];
  const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [headers.join(","), ...rows.map((row) => headers.map((h) => cell(row[h])).join(","))].join("\n");
}
$("export-excel").addEventListener("click", () => {
  const workbook = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
${sheetXml("Emails", emailRows())}
${sheetXml("Social Media", socialRows())}
</Workbook>`;
  download("arete-emails-social.xls", workbook, "application/vnd.ms-excel");
  $("export-status").textContent = "Excel workbook downloaded: Emails sheet + Social Media sheet.";
  logActivity("Exported Excel workbook");
});
$("export-emails-csv").addEventListener("click", () => {
  download("arete-emails.csv", toCsv(emailRows()), "text/csv");
  $("export-status").textContent = "Emails CSV downloaded.";
});
$("export-social-csv").addEventListener("click", () => {
  download("arete-social-media.csv", toCsv(socialRows()), "text/csv");
  $("export-status").textContent = "Social Media CSV downloaded.";
});

// ---- Verified email list (addresses only, never passwords) ----
let verifiedEmails = store("arete-verified-emails", []);
function renderVerifiedEmails() {
  $("verified-emails").innerHTML = verifiedEmails.length
    ? verifiedEmails.map((item, index) => `
      <li><strong>${escapeHtml(item.label || "Verified email")} · verified ✓</strong>
      <span>${escapeHtml(item.email)}</span>
      <span><button type="button" class="ghost small-button" data-remove-email="${index}">Remove</button></span></li>`).join("")
    : "<li><strong>No verified emails added yet</strong><span>Add each verified address above; it will be included in Excel.</span></li>";
  document.querySelectorAll("[data-remove-email]").forEach((button) => {
    button.addEventListener("click", () => {
      verifiedEmails.splice(Number(button.dataset.removeEmail), 1);
      save("arete-verified-emails", verifiedEmails);
      renderVerifiedEmails();
    });
  });
}
$("add-verified-email").addEventListener("click", () => {
  const email = $("verified-email").value.trim().toLowerCase();
  const label = $("verified-label").value.trim() || "Verified email";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    $("export-status").textContent = "Please enter a valid email address.";
    return;
  }
  if (verifiedEmails.some((item) => item.email === email)) {
    $("export-status").textContent = "That email is already included.";
    return;
  }
  verifiedEmails.push({ email, label, addedAt: new Date().toISOString() });
  save("arete-verified-emails", verifiedEmails);
  $("verified-email").value = "";
  $("verified-label").value = "";
  $("export-status").textContent = `${email} included as verified. It will appear in the Excel Emails sheet.`;
  logActivity(`Added verified email ${email}`);
  renderVerifiedEmails();
});
renderVerifiedEmails();

// ---- Email alerts for verified accounts ----
let alertsEnabled = store("arete-email-alerts-enabled", false);
let seenEmailIds = new Set(store("arete-seen-email-ids", []));
function renderAlertStatus(message) {
  $("alert-status").textContent = message || (alertsEnabled
    ? "Email alerts on. Checking connected verified accounts every minute."
    : "Alerts off.");
}
function showEmailAlert(email) {
  const item = document.createElement("li");
  item.innerHTML = `<strong>New email · ${escapeHtml(email.account || "verified email")}</strong><span>${escapeHtml(email.from || "")} — ${escapeHtml(email.subject || "(no subject)")}</span>`;
  $("email-alerts").prepend(item);
  logActivity(`New email alert: ${email.subject || email.from || "new email"}`);
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification("arete — new email", {
      body: `${email.account || "Verified email"}: ${email.from || ""} ${email.subject || ""}`.trim()
    });
  }
}
async function checkEmailAlerts() {
  if (!alertsEnabled) return;
  try {
    const response = await fetch("/api/inbox", { headers: { accept: "application/json" } });
    if (!response.ok) throw new Error("inbox unavailable");
    const data = await response.json();
    const verified = new Set(verifiedEmails.map((item) => item.email));
    for (const email of data.emails || []) {
      const id = String(email.id || `${email.account}-${email.date}-${email.subject}`);
      const isVerifiedAccount = !verified.size || verified.has(String(email.account || "").toLowerCase())
        || ["gmail", "outlook", "gmail2", "outlook2", "gmail3", "gmail4"].includes(email.account);
      if (isVerifiedAccount && !seenEmailIds.has(id)) {
        seenEmailIds.add(id);
        showEmailAlert(email);
      }
    }
    save("arete-seen-email-ids", [...seenEmailIds].slice(-500));
    renderAlertStatus(data.connectedAccounts?.length
      ? `Email alerts on for ${data.connectedAccounts.join(", ")}. Last checked ${new Date(data.checkedAt).toLocaleTimeString()}.`
      : "Email alerts on. Waiting for a verified email account to be connected and synced.");
  } catch {
    renderAlertStatus("Email alerts on. Waiting for the dashboard backend / mail sync — GitHub Pages alone cannot read your inbox.");
  }
}
$("enable-alerts").addEventListener("click", async () => {
  alertsEnabled = !alertsEnabled;
  save("arete-email-alerts-enabled", alertsEnabled);
  $("enable-alerts").textContent = alertsEnabled ? "Turn off email alerts" : "Enable email alerts";
  if (alertsEnabled && "Notification" in window && Notification.permission === "default") {
    await Notification.requestPermission();
  }
  renderAlertStatus();
  if (alertsEnabled) checkEmailAlerts();
});
$("test-alert").addEventListener("click", () => {
  showEmailAlert({ account: "verified email", from: "arete test", subject: "Email alerts are working" });
});
if (alertsEnabled) $("enable-alerts").textContent = "Turn off email alerts";
renderAlertStatus();
setInterval(checkEmailAlerts, 60000);
checkEmailAlerts();
