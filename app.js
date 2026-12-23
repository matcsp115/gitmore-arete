const PROVIDERS = [
  { id: "gmail", name: "Gmail", type: "email", icon: "✉️", blurb: "Read, search, draft and send. Needs Google Cloud OAuth.", scopes: "Gmail read + send" },
  { id: "outlook", name: "Outlook", type: "email", icon: "📬", blurb: "Microsoft mail in the same inbox view.", scopes: "Mail read + send" },
  { id: "facebook", name: "Facebook", type: "social", icon: "👍", blurb: "Page posts and comments via Meta.", scopes: "Pages + manage posts" },
  { id: "instagram", name: "Instagram", type: "social", icon: "📷", blurb: "Posts, captions and media via Meta.", scopes: "Instagram basic + publish" },
  { id: "discord", name: "Discord", type: "social", icon: "💬", blurb: "Server/channel posts via bot or webhook.", scopes: "Identify + guilds; bot/webhook to post" }
];

const DEMO_INBOX = [
  { from: "Gmail", title: "Connect Gmail to replace this demo item", tag: "setup" },
  { from: "Outlook", title: "Connect Outlook for a second inbox here", tag: "setup" },
  { from: "arete", title: "Today’s post draft is ready for your approval", tag: "daily" }
];

const $ = (id) => document.getElementById(id);
let connections = {};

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
  } catch {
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
      : `<a class="button" href="/auth/${provider.id}">Connect ${provider.name}</a>`;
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

$("inbox").innerHTML = DEMO_INBOX.map((item) => `
  <li><strong>${escapeHtml(item.from)} · ${escapeHtml(item.tag)}</strong><span>${escapeHtml(item.title)}</span></li>
`).join("");

const params = new URLSearchParams(location.search);
if (params.get("connected")) logActivity(`Connected ${params.get("connected")}`);
if (params.get("error")) logActivity(`Connection problem: ${params.get("error")}`);

renderActivity();
renderQueue();
loadConnections();
