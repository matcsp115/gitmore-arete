const PROVIDERS = [
  { id: "gmail", name: "Gmail", type: "email", icon: "✉️", blurb: "Read, search, draft and send Gmail.", scopes: "Gmail read + send" },
  { id: "outlook", name: "Outlook", type: "email", icon: "📬", blurb: "Microsoft 365 and Outlook mail.", scopes: "Mail read + send" },
  { id: "instagram", name: "Instagram", type: "social", icon: "📷", blurb: "Profile, media and publishing via Meta.", scopes: "Instagram basic + publish" },
  { id: "facebook", name: "Facebook", type: "social", icon: "👍", blurb: "Pages and posts via Meta.", scopes: "Pages list + manage posts" },
  { id: "threads", name: "Threads", type: "social", icon: "🧵", blurb: "Threads profile and posts.", scopes: "Threads basic + publish" },
  { id: "x", name: "X", type: "social", icon: "𝕏", blurb: "Posts and profile via X API.", scopes: "Tweet read + write" },
  { id: "linkedin", name: "LinkedIn", type: "social", icon: "💼", blurb: "Profile and member posts.", scopes: "Profile + post" }
];

const DEMO_INBOX = [
  { from: "arete", title: "Connect Gmail or Outlook to replace this demo inbox", tag: "setup" },
  { from: "arete", title: "Connect Instagram, Facebook, Threads, X or LinkedIn", tag: "social" },
  { from: "gitmore-arete", title: "Your dashboard code is ready to grow", tag: "repo" }
];

const $ = (id) => document.getElementById(id);
let filter = "all";
let connections = {}; // { providerId: { connected, configured, account } }
let backendOnline = false;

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
  const items = JSON.parse(localStorage.getItem("arete-activity") || "[]");
  items.unshift({ text, at: new Date().toISOString() });
  localStorage.setItem("arete-activity", JSON.stringify(items.slice(0, 8)));
  renderActivity();
}
function renderActivity() {
  const items = JSON.parse(localStorage.getItem("arete-activity") || "[]");
  $("activity").innerHTML = items.length
    ? items.map((item) => `<li><span>${escapeHtml(item.text)}</span><time>${new Date(item.at).toLocaleString()}</time></li>`).join("")
    : "<li>No activity yet. Connect an account to begin.</li>";
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

async function loadConnections() {
  try {
    const response = await fetch("/api/connections", { headers: { accept: "application/json" } });
    if (!response.ok) throw new Error("backend unavailable");
    const data = await response.json();
    connections = data.connections || {};
    backendOnline = true;
  } catch {
    backendOnline = false;
    connections = Object.fromEntries(PROVIDERS.map((p) => [p.id, { connected: false, configured: false }]));
  }
  render();
}

function render() {
  const query = $("search").value.trim().toLowerCase();
  const visible = PROVIDERS.filter((provider) => {
    const state = connections[provider.id] || {};
    if (filter === "email" && provider.type !== "email") return false;
    if (filter === "social" && provider.type !== "social") return false;
    if (filter === "connected" && !state.connected) return false;
    return !query || `${provider.name} ${provider.blurb}`.toLowerCase().includes(query);
  });

  $("providers").innerHTML = visible.map((provider) => {
    const state = connections[provider.id] || {};
    const status = state.connected
      ? `Connected${state.account ? ` as ${escapeHtml(state.account)}` : ""}`
      : state.configured ? "Ready to connect" : "Setup needed in .env";
    const action = state.connected
      ? `<button type="button" class="ghost" data-disconnect="${provider.id}">Disconnect</button>`
      : `<a class="button" href="/auth/${provider.id}">Connect ${provider.name}</a>`;
    return `
      <article class="provider card">
        <div class="provider-top">
          <span class="provider-icon" aria-hidden="true">${provider.icon}</span>
          <span class="pill ${state.connected ? "on" : ""}">${provider.type}</span>
        </div>
        <h3>${provider.name}</h3>
        <p>${provider.blurb}</p>
        <p class="muted small">${provider.scopes}</p>
        <p class="status">${status}</p>
        ${action}
      </article>`;
  }).join("") || `<article class="card"><h3>No matches</h3><p class="muted">Try another search or filter.</p></article>`;

  const connected = PROVIDERS.filter((p) => connections[p.id]?.connected);
  $("stat-connected").textContent = connected.length;
  $("stat-email").textContent = connected.filter((p) => p.type === "email").length;
  $("stat-social").textContent = connected.filter((p) => p.type === "social").length;
  $("stat-ready").textContent = PROVIDERS.filter((p) => connections[p.id]?.configured && !connections[p.id]?.connected).length;

  document.querySelectorAll("[data-disconnect]").forEach((button) => {
    button.addEventListener("click", async () => {
      const id = button.dataset.disconnect;
      await fetch(`/api/disconnect/${id}`, { method: "POST" }).catch(() => {});
      logActivity(`Disconnected ${id}`);
      loadConnections();
    });
  });
}

document.querySelectorAll("[data-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    filter = button.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((b) => b.classList.toggle("active", b === button));
    render();
  });
});
$("search").addEventListener("input", render);

$("inbox").innerHTML = DEMO_INBOX.map((item) => `
  <li><strong>${escapeHtml(item.from)}</strong><span>${escapeHtml(item.title)}</span><em>${escapeHtml(item.tag)}</em></li>
`).join("");

$("draft").value = localStorage.getItem("arete-draft") || "";
$("save-draft").addEventListener("click", () => {
  localStorage.setItem("arete-draft", $("draft").value);
  $("draft-status").textContent = `Saved ${$("draft-channel").value.toLowerCase()} in this browser.`;
  logActivity(`Saved a ${$("draft-channel").value.toLowerCase()}`);
});

const params = new URLSearchParams(location.search);
if (params.get("connected")) logActivity(`Connected ${params.get("connected")}`);
if (params.get("error")) logActivity(`Connection problem: ${params.get("error")}`);

renderActivity();
loadConnections();
