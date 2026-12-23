const $ = (id) => document.getElementById(id);
const store = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const esc = (value) => String(value ?? "").replace(/[<>&"']/g, (c) => ({"<":"&lt;",">":"&gt;", "&":"&amp;", '"':"&quot;", "'":"&#39;"}[c]));
let users = store("arete-trial-users", []);
let session = store("arete-trial-session", null);
let inbox = store("arete-trial-inbox", [
  { account: "Gmail", from: "arete", subject: "Welcome to your trial dashboard", time: "09:00" },
  { account: "Outlook", from: "GitHub", subject: "Verify your email address", time: "08:45" }
]);
let queue = store("arete-trial-queue", []);
const providers = ["Gmail", "Outlook", "Facebook", "Instagram", "Discord"];

function currentUser() { return users.find((u) => u.email === session) || null; }
function isAdmin() { return session === "admin@arete.local"; }
function persist() { save("arete-trial-users", users); save("arete-trial-session", session); save("arete-trial-inbox", inbox); save("arete-trial-queue", queue); }

function render() {
  const user = currentUser();
  $("auth-status").textContent = isAdmin()
    ? "Logged in as Admin. Approve subscribers on the right."
    : user ? `Logged in as ${user.name} (${user.email}) · Plan: ${user.plan} · Status: ${user.status}`
    : "Not logged in. Trial data stays in this browser only — real accounts come with Cloudflare login.";

  const steps = [
    ["1. Sign up", Boolean(user || isAdmin())],
    ["2. Admin approval", Boolean(isAdmin() || user?.status === "approved")],
    ["3. Connect email", Boolean(user?.connections?.Gmail || user?.connections?.Outlook)],
    ["4. Connect social", Boolean(user?.connections?.Facebook || user?.connections?.Instagram || user?.connections?.Discord)],
    ["5. Test email + queue post", inbox.length > 2 || queue.length > 0]
  ];
  $("journey").innerHTML = steps.map(([label, done]) =>
    `<li><strong>${done ? "✓" : "○"} ${label}</strong><span>${done ? "Done" : "Waiting"}</span></li>`).join("");

  const pending = users.filter((u) => u.status === "pending").length;
  const approved = users.filter((u) => u.status === "approved").length;
  $("admin-stats").textContent = `${users.length} subscribers · ${pending} pending approval · ${approved} approved`;
  $("admin-users").innerHTML = users.length ? users.map((u, i) => `
    <li><strong>${esc(u.name)} · ${esc(u.status)}</strong>
    <span>${esc(u.email)} · ${esc(u.plan)} · Connected: ${Object.keys(u.connections || {}).filter((k) => u.connections[k]).join(", ") || "none"}</span>
    <span>
      <button type="button" data-approve="${i}">Approve</button>
      <button type="button" class="ghost" data-reject="${i}">Reject</button>
      <button type="button" class="ghost" data-pause="${i}">Pause</button>
    </span></li>`).join("")
    : "<li><strong>No subscribers yet</strong><span>Sign up on the left or add a demo subscriber.</span></li>";

  document.querySelectorAll("[data-approve]").forEach((b) => b.onclick = () => { users[+b.dataset.approve].status = "approved"; persist(); render(); });
  document.querySelectorAll("[data-reject]").forEach((b) => b.onclick = () => { users[+b.dataset.reject].status = "rejected"; persist(); render(); });
  document.querySelectorAll("[data-pause]").forEach((b) => b.onclick = () => { users[+b.dataset.pause].status = "paused"; persist(); render(); });

  $("connections").innerHTML = providers.map((name) => {
    const on = Boolean(user?.connections?.[name]);
    return `<button type="button" class="${on ? "" : "ghost"}" data-connect="${name}">${on ? "✓ " : "Connect "}${name}</button>`;
  }).join("");
  document.querySelectorAll("[data-connect]").forEach((b) => b.onclick = () => {
    if (!user) return alert("Sign up and log in first.");
    if (user.status !== "approved") return alert("Waiting for admin approval first.");
    user.connections = user.connections || {};
    user.connections[b.dataset.connect] = !user.connections[b.dataset.connect];
    persist(); render();
  });

  $("inbox").innerHTML = inbox.map((m) =>
    `<li><strong>${esc(m.time)} · ${esc(m.account)} · ${esc(m.from)}</strong><span>${esc(m.subject)}</span></li>`).join("");
  $("queue").innerHTML = queue.length ? queue.map((p, i) => `
    <li><strong>${esc(p.time)} · ${esc(p.channels.join(", "))} · ${p.approved ? "approved" : "queued"}</strong>
    <span>${esc(p.text)}</span>
    <span><button type="button" data-approve-post="${i}">Approve post</button></span></li>`).join("")
    : "<li><strong>Queue empty</strong><span>Add today’s post above.</span></li>";
  document.querySelectorAll("[data-approve-post]").forEach((b) => b.onclick = () => { queue[+b.dataset.approvePost].approved = true; persist(); render(); });
}

$("signup").onclick = () => {
  const name = $("name").value.trim(), email = $("email").value.trim().toLowerCase(), password = $("password").value;
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || password.length < 6) return alert("Enter name, valid email, and password of 6+ characters.");
  if (users.some((u) => u.email === email)) return alert("This email already signed up. Log in instead.");
  const user = { name, email, password, plan: $("plan").value, status: "pending", connections: {}, confirmations: {}, confirmTokens: {}, createdAt: new Date().toISOString() };
  const confirmToken = Math.random().toString(36).slice(2) + Date.now().toString(36);
  user.confirmTokens.email_verify = confirmToken;
  users.push(user);
  const link = `${location.origin}${location.pathname.replace(/trial\.html$/, "")}confirm.html?email=${encodeURIComponent(email)}&stage=email_verify&token=${confirmToken}`;
  const log = store("arete-email-log", []);
  log.unshift({ to: email, name, stage: "1 Email verify", subject: "arete: please confirm — 1 Email verify",
    body: `Hello ${name},\n\nPlease confirm your email to proceed:\n${link}\n\nThank you,\narete`, link, at: new Date().toLocaleString("en-HK") });
  save("arete-email-log", log);
  session = email; persist(); render();
  alert("Signed up. Confirmation email created (see Master dashboard email log). Status: pending admin approval.");
};
$("login").onclick = () => {
  const email = $("email").value.trim().toLowerCase(), password = $("password").value;
  if (email === "admin@arete.local" && password === "admin123") { session = email; persist(); render(); return; }
  const user = users.find((u) => u.email === email && u.password === password);
  if (!user) return alert("Login not found. Sign up first, or check email/password.");
  session = email; persist(); render();
};
$("logout").onclick = () => { session = null; persist(); render(); };
$("seed-demo").onclick = () => {
  const n = users.length + 1;
  users.push({ name: `Demo Subscriber ${n}`, email: `demo${n}@example.com`, password: "demo123", plan: "Free trial", status: "pending", connections: {}, createdAt: new Date().toISOString() });
  persist(); render();
};
$("export-users").onclick = () => {
  const rows = [["Name","Email","Plan","Status","Connections","Created"],
    ...users.map((u) => [u.name, u.email, u.plan, u.status, Object.keys(u.connections || {}).filter((k) => u.connections[k]).join("; "), u.createdAt])];
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "arete-subscribers.csv"; a.click(); URL.revokeObjectURL(a.href);
};
$("add-test-email").onclick = () => {
  const user = currentUser();
  if (!user || user.status !== "approved") return alert("Approved subscriber login needed for email test.");
  inbox.unshift({
    account: user.connections?.Outlook && !user.connections?.Gmail ? "Outlook" : "Gmail",
    from: $("test-from").value.trim() || "customer@example.com",
    subject: $("test-subject").value.trim() || "Test email received",
    time: new Date().toLocaleTimeString("en-HK", { hour: "2-digit", minute: "2-digit", hour12: false })
  });
  persist(); render();
  alert("Test email received in combined inbox.");
};
$("queue-post").onclick = () => {
  const user = currentUser();
  if (!user || user.status !== "approved") return alert("Approved subscriber login needed to queue posts.");
  const channels = [...document.querySelectorAll("#channels input:checked")].map((i) => i.value);
  if (!$("post").value.trim() || !channels.length) return alert("Write a post and choose a channel.");
  queue.unshift({ text: $("post").value.trim(), channels, time: $("post-time").value, approved: false });
  persist(); render();
};
render();
