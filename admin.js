const $ = (id) => document.getElementById(id);
const store = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const esc = (v) => String(v ?? "").replace(/[<>&"']/g, (c) => ({"<":"&lt;",">":"&gt;", "&":"&amp;", '"':"&quot;", "'":"&#39;"}[c]));
let users = store("arete-trial-users", []);
let emailLog = store("arete-email-log", []);
const stages = [
  ["email_verify", "1 Email verify"],
  ["admin_approval", "2 Admin approval"],
  ["connect_email", "3 Connect email"],
  ["connect_social", "4 Connect social"],
  ["first_post", "5 First post"]
];

function token() { return Math.random().toString(36).slice(2) + Date.now().toString(36); }
function stageDone(user, key) {
  if (key === "email_verify") return Boolean(user.confirmations?.email_verify);
  if (key === "admin_approval") return user.status === "approved" && Boolean(user.confirmations?.admin_approval);
  if (key === "connect_email") return Boolean(user.connections?.Gmail || user.connections?.Outlook);
  if (key === "connect_social") return Boolean(user.connections?.Facebook || user.connections?.Instagram || user.connections?.Discord);
  if (key === "first_post") return Boolean(user.firstPostApproved);
  return false;
}
function sendConfirmation(user, stageKey, stageLabel) {
  user.confirmations = user.confirmations || {};
  user.confirmTokens = user.confirmTokens || {};
  const t = token();
  user.confirmTokens[stageKey] = t;
  const link = `${location.origin}${location.pathname.replace(/admin\.html$/, "")}confirm.html?email=${encodeURIComponent(user.email)}&stage=${stageKey}&token=${t}`;
  const subject = `arete: please confirm — ${stageLabel}`;
  const body = `Hello ${user.name},\n\nPlease confirm this stage to proceed with your arete dashboard:\n${stageLabel}\n\nConfirm here:\n${link}\n\nThank you,\narete`;
  emailLog.unshift({ to: user.email, name: user.name, stage: stageLabel, subject, body, link, at: new Date().toLocaleString("en-HK") });
  save("arete-trial-users", users); save("arete-email-log", emailLog);
  return link;
}
function persistRender() { save("arete-trial-users", users); save("arete-email-log", emailLog); render(); }

function render() {
  const counts = { total: users.length, pending: 0, approved: 0, paused: 0, rejected: 0 };
  users.forEach((u) => { if (counts[u.status] !== undefined) counts[u.status]++; });
  $("stats").innerHTML = [
    [counts.total, "subscribers"], [counts.pending, "pending approval"],
    [counts.approved, "approved"], [counts.paused, "paused"], [counts.rejected, "rejected"]
  ].map(([n, label]) => `<article><strong>${n}</strong><span>${label}</span></article>`).join("");

  const q = $("search").value.trim().toLowerCase();
  const filter = $("filter").value;
  const rows = users.map((u, i) => ({ u, i }))
    .filter(({ u }) => filter === "all" || u.status === filter)
    .filter(({ u }) => !q || `${u.name} ${u.email}`.toLowerCase().includes(q));

  $("users").innerHTML = rows.length ? rows.map(({ u, i }) => `
    <article class="provider" style="margin:12px 0">
      <div class="provider-top"><strong>${esc(u.name)}</strong><span class="pill ${u.status === "approved" ? "on" : ""}">${esc(u.status)}</span></div>
      <p>${esc(u.email)} · ${esc(u.plan)} · Joined ${esc((u.createdAt || "").slice(0, 10))}</p>
      <p class="muted small">Connected: ${Object.keys(u.connections || {}).filter((k) => u.connections[k]).join(", ") || "none"}</p>
      <p>${stages.map(([key, label]) => `<span class="pill ${stageDone(u, key) ? "on" : ""}">${stageDone(u, key) ? "✓" : "○"} ${label}</span>`).join(" ")}</p>
      <div class="row">
        <button type="button" class="btn-wait" data-approve="${i}">${u.status==="pending"?"⏳ Wait approve":"Approve + email"}</button>
        <button type="button" class="btn-approved" data-approve="${i}">✓ Approve</button>
        <button type="button" class="btn-pend" data-pause="${i}">● Pend</button>
        <select data-stage="${i}">
          ${stages.map(([key, label]) => `<option value="${key}">${label}</option>`).join("")}
        </select>
        <button type="button" class="ghost" data-send="${i}">Send confirmation email</button>
      </div>
    </article>`).join("")
    : "<p class='muted'>No subscribers match. Sign up in the trial or clear search/filter.</p>";

  document.querySelectorAll("[data-approve]").forEach((b) => b.onclick = () => {
    const u = users[+b.dataset.approve]; u.status = "approved";
    sendConfirmation(u, "admin_approval", "2 Admin approval");
    persistRender(); alert(`Approved ${u.email}. Confirmation email created in the log below.`);
  });
  document.querySelectorAll("[data-reject]").forEach((b) => b.onclick = () => { users[+b.dataset.reject].status = "rejected"; persistRender(); });
  document.querySelectorAll("[data-pause]").forEach((b) => b.onclick = () => { users[+b.dataset.pause].status = "paused"; persistRender(); });
  document.querySelectorAll("[data-send]").forEach((b) => b.onclick = () => {
    const i = +b.dataset.send;
    const key = document.querySelector(`[data-stage="${i}"]`).value;
    const label = stages.find(([k]) => k === key)[1];
    sendConfirmation(users[i], key, label); persistRender();
    alert(`Confirmation email created for ${users[i].email}: ${label}`);
  });

  $("email-log").innerHTML = emailLog.length ? emailLog.slice(0, 20).map((m) => `
    <li><strong>${esc(m.at)} · ${esc(m.stage)}</strong>
    <span>To: ${esc(m.to)} · ${esc(m.subject)}</span>
    <span><a href="mailto:${encodeURIComponent(m.to)}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}">Open email draft</a>
    · <a href="${esc(m.link)}">Confirmation link</a></span></li>`).join("")
    : "<li><strong>No confirmation emails yet</strong><span>Approve a subscriber or send a stage confirmation.</span></li>";
}

$("search").addEventListener("input", render);
$("filter").addEventListener("change", render);
$("approve-all").onclick = () => {
  let n = 0;
  users.forEach((u) => { if (u.status === "pending") { u.status = "approved"; sendConfirmation(u, "admin_approval", "2 Admin approval"); n++; } });
  persistRender(); alert(`Approved ${n} pending subscribers and created confirmation emails.`);
};
$("export").onclick = () => {
  const rows = [["Name","Email","Plan","Status","Stage progress","Connections","Created"],
    ...users.map((u) => [u.name, u.email, u.plan, u.status,
      stages.filter(([k]) => stageDone(u, k)).length + "/5",
      Object.keys(u.connections || {}).filter((k) => u.connections[k]).join("; "), u.createdAt])];
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "arete-master-subscribers.csv"; a.click(); URL.revokeObjectURL(a.href);
};
render();

// --- Supabase live master dashboard ---
const SB_URL = "https://grmwqjsqiezgxhwueibz.supabase.co";
const SB_KEY = "sb_publishable_bVHUvLwshPjYw-Ru3ZD22w_kd-hDl1q";
let sbToken = localStorage.getItem("arete-admin-token") || "";
const ADDONS = ["AI Post Writer", "Extra Email Inboxes", "Excel Reports", "WhatsApp Alerts", "Referral Partner"];
async function sbFetch(path, options = {}) {
  const res = await fetch(`${SB_URL}${path}`, { ...options, headers: {
    apikey: SB_KEY, Authorization: `Bearer ${sbToken}`, "Content-Type": "application/json", ...(options.headers || {}) } });
  const data = await res.json().catch(() => []);
  if (!res.ok) throw new Error(data.message || data.msg || "Supabase request failed");
  return data;
}
async function loadSupabaseSubscribers() {
  if (!sbToken) return;
  const rows = await sbFetch("/rest/v1/subscribers?select=*&order=created_at.asc");
  users = rows.map((r) => ({ name: r.name, email: r.email, plan: r.plan, status: r.status,
    connections: r.connections || {}, addons: r.addons || {}, referral_code: r.referral_code || "",
    confirmations: { email_verify: r.stage_email_verify, admin_approval: r.stage_admin_approval },
    firstPostApproved: r.stage_first_post, createdAt: r.created_at, _id: r.id }));
  save("arete-trial-users", users);
  $("admin-status").textContent = `Live Supabase: ${users.length} subscribers loaded.`;
  render();
  document.querySelectorAll("#users .provider").forEach((card, idx) => {
    const u = users[idx]; if (!u) return;
    const div = document.createElement("div");
    const link = `${location.origin}/trial?ref=${encodeURIComponent(u.referral_code || "")}`;
    div.innerHTML = `<p class="muted small">Referral link: <a href="${link}">${link}</a></p>
      <div class="row">${ADDONS.map((a) => `<button type="button" class="${u.addons?.[a] ? "" : "ghost"}" data-addon="${esc(a)}">${u.addons?.[a] ? "✓ " : "Promote "}${esc(a)}</button>`).join("")}</div>`;
    card.appendChild(div);
    div.querySelectorAll("[data-addon]").forEach((b) => b.onclick = async () => {
      u.addons = u.addons || {}; u.addons[b.dataset.addon] = !u.addons[b.dataset.addon];
      await sbFetch(`/rest/v1/subscribers?id=eq.${u._id}`, { method: "PATCH", body: JSON.stringify({ addons: u.addons }) });
      loadSupabaseSubscribers();
    });
  });
  // Override approve/reject/pause to write to Supabase
  const bind = (attr, status, extra = {}) => document.querySelectorAll(`[data-${attr}]`).forEach((b) => b.onclick = async () => {
    const u = users[+b.dataset[attr]];
    await sbFetch(`/rest/v1/subscribers?id=eq.${u._id}`, { method: "PATCH",
      body: JSON.stringify({ status, ...extra }) });
    loadSupabaseSubscribers();
  });
  bind("approve", "approved", { stage_admin_approval: true });
  bind("reject", "rejected"); bind("pause", "paused");
}
$("admin-login").onclick = async () => {
  try {
    const res = await fetch(`${SB_URL}/auth/v1/token?grant_type=password`, { method: "POST",
      headers: { apikey: SB_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ email: $("admin-email").value.trim(), password: $("admin-password").value }) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.msg || data.message || "Login failed");
    sbToken = data.access_token; localStorage.setItem("arete-admin-token", sbToken);
    await loadSupabaseSubscribers();
  } catch (e) { $("admin-status").textContent = e.message; }
};
if (sbToken) loadSupabaseSubscribers().catch(() => {});
