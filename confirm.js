const params = new URLSearchParams(location.search);
const email = (params.get("email") || "").toLowerCase();
const stage = params.get("stage") || "";
const token = params.get("token") || "";
const labels = {
  email_verify: "1 Email verify",
  admin_approval: "2 Admin approval",
  connect_email: "3 Connect email",
  connect_social: "4 Connect social",
  first_post: "5 First post"
};
let users = [];
try { users = JSON.parse(localStorage.getItem("arete-trial-users")) || []; } catch {}
const user = users.find((u) => u.email === email);
const valid = Boolean(user && token && user.confirmTokens?.[stage] === token);
document.getElementById("message").textContent = valid
  ? `Hello ${user.name}, please confirm stage: ${labels[stage] || stage}. After confirming, you can proceed to the next stage in your dashboard.`
  : "This confirmation link is invalid or expired, or trial data is in another browser. Please ask admin to send a new confirmation email.";
document.getElementById("confirm").disabled = !valid;
document.getElementById("confirm").onclick = () => {
  user.confirmations = user.confirmations || {};
  user.confirmations[stage] = new Date().toISOString();
  delete user.confirmTokens[stage];
  localStorage.setItem("arete-trial-users", JSON.stringify(users));
  document.getElementById("message").textContent = `Confirmed ✓ ${labels[stage] || stage}. You may proceed to the next stage.`;
  document.getElementById("confirm").disabled = true;
};
