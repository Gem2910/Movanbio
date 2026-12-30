async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}

export async function onRequest(context) {
  const { request, next, env } = context;
  const url = new URL(request.url);
  const expectedPass = env.BIO_PASS;
  if (!expectedPass) {
    return new Response("Auth not configured", { status: 500 });
  }

  const expectedToken = await sha256("movan_bio_salt_" + expectedPass);
  const cookie = request.headers.get("Cookie") || "";

  if (cookie.includes("bio_auth=" + expectedToken)) {
    return next();
  }

  if (request.method === "POST" && url.pathname === "/__auth") {
    const form = await request.formData();
    if (form.get("pass") === expectedPass) {
      return new Response(null, {
        status: 302,
        headers: {
          Location: "/",
          "Set-Cookie": `bio_auth=${expectedToken}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=604800`,
        },
      });
    }
  }

  const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Movan Bio - Đăng nhập</title>
<style>body{font-family:system-ui,sans-serif;background:#0f172a;color:#e2e8f0;display:flex;align-items:center;justify-content:center;height:100vh;margin:0}
form{background:#1e293b;padding:28px;border-radius:12px;width:290px;box-shadow:0 10px 25px rgba(0,0,0,.4)}
h2{margin:0 0 16px;font-size:18px;text-align:center}
input{width:100%;box-sizing:border-box;padding:10px;margin-bottom:12px;border-radius:6px;border:1px solid #334155;background:#0f172a;color:#e2e8f0}
button{width:100%;padding:10px;border:none;border-radius:6px;background:#3b82f6;color:#fff;font-weight:600;cursor:pointer}</style></head>
<body><form method="POST" action="/__auth" autocomplete="off"><h2>Movan Bio</h2>
<input name="pass" type="password" placeholder="Nhập mật khẩu" autocomplete="off" required autofocus>
<button type="submit">Vào trang</button></form></body></html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Frame-Options": "DENY",
    },
  });
}
