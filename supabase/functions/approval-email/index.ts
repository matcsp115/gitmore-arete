const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const auth = req.headers.get("Authorization") || "";
  const payload = JSON.parse(atob(auth.replace("Bearer ","").split(".")[1] || "e30="));
  if (payload.email !== "gitmore2@gmail.com") return Response.json({error:"admin only"},{status:403,headers:cors});
  const { email, name } = await req.json();
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": Deno.env.get("BREVO_API_KEY")!, "Content-Type": "application/json" },
    body: JSON.stringify({
      sender: { name: "arete", email: "gitmore2@gmail.com" },
      to: [{ email, name: name || email }],
      subject: "arete: you are approved — welcome",
      htmlContent: `<p>Hi ${name || ""},</p><p>Good news — Mattias approved your arete subscriber account.</p><p>Log in here: <a href="https://arete-dashboard-5su.pages.dev/trial">arete subscriber dashboard</a></p><p>Next: connect your email and social accounts, then prepare your first post for approval.</p><p>— arete</p>`
    })
  });
  const data = await res.text();
  return Response.json({ ok: res.ok, brevo: data }, { status: res.ok ? 200 : 502, headers: cors });
});
