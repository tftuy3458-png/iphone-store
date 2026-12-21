const SESSION_COOKIE = "ais_session";
const SESSION_SECONDS = 8 * 60 * 60;
const MAX_BODY_BYTES = 1024 * 1024;
const ORDER_STATUSES = new Set([
  "รอตรวจสอบการชำระเงิน",
  "ชำระเงินแล้ว",
  "กำลังเตรียมสินค้า",
  "รอจัดส่ง",
  "จัดส่งแล้ว",
  "สำเร็จ",
  "ยกเลิก",
]);

const securityHeaders = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), geolocation=(), microphone=()",
  "Content-Security-Policy":
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; connect-src 'self'",
};

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...securityHeaders,
      ...extraHeaders,
    },
  });
}

function safeEqual(left, right) {
  if (typeof left !== "string" || typeof right !== "string" || left.length !== right.length) {
    return false;
  }
  let difference = 0;
  for (let i = 0; i < left.length; i += 1) {
    difference |= left.charCodeAt(i) ^ right.charCodeAt(i);
  }
  return difference === 0;
}

function bytesToBase64(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(value) {
  return Uint8Array.from(atob(value), character => character.charCodeAt(0));
}

async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const derived = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 310000, hash: "SHA-256" },
    key,
    256,
  );
  return `pbkdf2_sha256$${bytesToBase64(salt)}$${bytesToBase64(new Uint8Array(derived))}`;
}

async function verifyPassword(stored, password) {
  const [algorithm, saltText, expected] = String(stored || "").split("$");
  if (algorithm !== "pbkdf2_sha256" || !saltText || !expected) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const derived = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: base64ToBytes(saltText), iterations: 310000, hash: "SHA-256" },
    key,
    256,
  );
  return safeEqual(bytesToBase64(new Uint8Array(derived)), expected);
}

function cookieValue(request, name) {
  const cookies = request.headers.get("Cookie") || "";
  for (const part of cookies.split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return value.join("=");
  }
  return "";
}

async function readJson(request) {
  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > MAX_BODY_BYTES) {
    return { error: "ข้อมูลไม่ถูกต้องหรือมีขนาดใหญ่เกินกำหนด" };
  }
  const text = await request.text();
  if (!text || new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) {
    return { error: "ข้อมูลไม่ถูกต้องหรือมีขนาดใหญ่เกินกำหนด" };
  }
  try {
    const value = JSON.parse(text);
    return value && typeof value === "object" && !Array.isArray(value)
      ? { body: value }
      : { error: "รูปแบบข้อมูลไม่ถูกต้อง" };
  } catch {
    return { error: "รูปแบบข้อมูลไม่ถูกต้อง" };
  }
}

async function getSession(request, env) {
  const token = cookieValue(request, SESSION_COOKIE);
  if (!token) return null;
  const tokenHash = await sha256(token);
  const session = await env.DB.prepare(
    "SELECT username, csrf_hash, expires_at FROM admin_sessions WHERE token_hash = ?",
  ).bind(tokenHash).first();
  if (!session) return null;
  if (session.expires_at <= Math.floor(Date.now() / 1000)) {
    await env.DB.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").bind(tokenHash).run();
    return null;
  }
  return { ...session, tokenHash };
}

async function requireAdmin(request, env, csrfRequired = false) {
  const session = await getSession(request, env);
  if (!session) return null;
  if (csrfRequired) {
    const csrf = request.headers.get("X-CSRF-Token") || "";
    if (!csrf || !safeEqual(await sha256(csrf), session.csrf_hash)) return null;
  }
  return session;
}

async function audit(env, actor, action, details) {
  await env.DB.prepare(
    "INSERT INTO audit_log(actor, action, details) VALUES (?, ?, ?)",
  ).bind(actor, action, JSON.stringify(details).slice(0, 500)).run();
}

async function trackLoginFailure(env, ip) {
  const now = Math.floor(Date.now() / 1000);
  const attempt = await env.DB.prepare(
    "SELECT failures, window_started FROM login_attempts WHERE ip = ?",
  ).bind(ip).first();
  if (attempt && now - attempt.window_started < 900 && attempt.failures >= 5) return false;
  await env.DB.prepare(`
    INSERT INTO login_attempts(ip, failures, window_started) VALUES (?, 1, ?)
    ON CONFLICT(ip) DO UPDATE SET
      failures = CASE WHEN ? - window_started >= 900 THEN 1 ELSE failures + 1 END,
      window_started = CASE WHEN ? - window_started >= 900 THEN ? ELSE window_started END
  `).bind(ip, now, now, now, now).run();
  return true;
}

async function login(request, env) {
  const parsed = await readJson(request);
  if (parsed.error) return json({ error: parsed.error }, 400);
  const username = String(parsed.body.username || "").trim();
  const password = String(parsed.body.password || "");
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const limit = await trackLoginFailure(env, ip);
  if (!limit) return json({ error: "เข้าสู่ระบบเกินกำหนด กรุณาลองใหม่ภายหลัง" }, 429);

  let admin = await env.DB.prepare(
    "SELECT username, password_hash FROM admin_users WHERE username = ?",
  ).bind(username).first();
  if (!admin) {
    const count = await env.DB.prepare("SELECT COUNT(*) AS count FROM admin_users").first();
    const bootstrapPassword = env.ADMIN_BOOTSTRAP_PASSWORD;
    if (count.count === 0 && username === "admin") {
      if (!bootstrapPassword || bootstrapPassword.length < 12) {
        return json({ error: "ผู้ดูแลยังไม่ได้ตั้งรหัสผ่านใน Cloudflare Pages Secrets" }, 503);
      }
    }
    if (count.count === 0 && username === "admin" && safeEqual(password, bootstrapPassword)) {
      const passwordHash = await hashPassword(password);
      await env.DB.prepare(
        "INSERT INTO admin_users(username, password_hash) VALUES ('admin', ?)",
      ).bind(passwordHash).run();
      admin = { username: "admin", password_hash: passwordHash };
    }
  }
  if (!admin || !(await verifyPassword(admin.password_hash, password))) {
    await audit(env, username || "unknown", "login_failed", { ip });
    return json({ error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" }, 401);
  }

  await env.DB.prepare("DELETE FROM login_attempts WHERE ip = ?").bind(ip).run();
  const token = bytesToBase64(crypto.getRandomValues(new Uint8Array(32)))
    .replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
  const csrf = bytesToBase64(crypto.getRandomValues(new Uint8Array(32)))
    .replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  await env.DB.prepare(
    "INSERT INTO admin_sessions(token_hash, username, csrf_hash, expires_at) VALUES (?, ?, ?, ?)",
  ).bind(await sha256(token), username, await sha256(csrf), expiresAt).run();
  await audit(env, username, "login_success", { ip });
  return json({ ok: true, csrf }, 200, {
    "Set-Cookie": `${SESSION_COOKIE}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_SECONDS}`,
  });
}

async function createOrder(request, env) {
  const parsed = await readJson(request);
  if (parsed.error) return json({ error: parsed.error }, 400);
  const body = parsed.body;
  const required = ["id", "product_id", "name", "phone", "address"];
  if (required.some(key => !String(body[key] ?? "").trim())) {
    return json({ error: "ข้อมูลคำสั่งซื้อไม่ครบถ้วน" }, 400);
  }
  const phone = String(body.phone).replace(/\D/g, "");
  const productId = Number(body.product_id);
  const id = String(body.id).slice(0, 30);
  const name = String(body.name).trim();
  const address = String(body.address).trim();
  if (!/^AIS-[A-Za-z0-9-]{1,25}$/.test(id) || !Number.isInteger(productId)) {
    return json({ error: "ข้อมูลคำสั่งซื้อไม่ถูกต้อง" }, 400);
  }
  if (phone.length < 9 || phone.length > 10 || name.length > 120 || address.length > 500) {
    return json({ error: "ข้อมูลติดต่อไม่ถูกต้อง" }, 400);
  }
  const product = await env.DB.prepare(
    "SELECT id, price FROM products WHERE id = ? AND status = 'พร้อมขาย'",
  ).bind(productId).first();
  if (!product) return json({ error: "สินค้านี้ไม่มีพร้อมขาย" }, 409);

  await env.DB.prepare(`
    INSERT INTO orders(id, product_id, customer_name, phone, address, amount)
    VALUES (?, ?, ?, ?, ?, ?)
  `).bind(id, product.id, name, phone, address, product.price).run();
  await audit(env, "customer", "order_created", { order_id: id, product_id: product.id });
  return json({ ok: true, id }, 201);
}

async function trackOrder(request, env) {
  const parsed = await readJson(request);
  if (parsed.error) return json({ error: parsed.error }, 400);
  const id = String(parsed.body.id || "").trim().slice(0, 30);
  const phone = String(parsed.body.phone || "").replace(/\D/g, "");
  const order = await env.DB.prepare(`
    SELECT id, order_status, payment_status, created_at
    FROM orders WHERE id = ? AND phone = ?
  `).bind(id, phone).first();
  if (!order) return json({ error: "ไม่พบคำสั่งซื้อหรือข้อมูลยืนยันไม่ถูกต้อง" }, 404);
  return json(order);
}

async function createClaim(request, env) {
  const parsed = await readJson(request);
  if (parsed.error) return json({ error: parsed.error }, 400);
  const body = parsed.body;
  if (["id", "order_id", "name", "detail"].some(key => !String(body[key] ?? "").trim())) {
    return json({ error: "ข้อมูลแจ้งเคลมไม่ครบถ้วน" }, 400);
  }
  const id = String(body.id).slice(0, 30);
  const orderId = String(body.order_id).slice(0, 30);
  const name = String(body.name).slice(0, 120);
  const detail = String(body.detail).slice(0, 2000);
  const order = await env.DB.prepare(
    "SELECT id FROM orders WHERE id = ? AND customer_name = ?",
  ).bind(orderId, name).first();
  if (!order) return json({ error: "ไม่พบคำสั่งซื้อที่ตรงกับข้อมูล" }, 404);
  await env.DB.prepare(
    "INSERT INTO claims(id, order_id, customer_name, detail) VALUES (?, ?, ?, ?)",
  ).bind(id, orderId, name, detail).run();
  await audit(env, "customer", "claim_created", { claim_id: id });
  return json({ ok: true, id }, 201);
}

async function handleApi(request, env) {
  const { pathname } = new URL(request.url);
  const method = request.method;
  if (!env.DB) return json({ error: "ฐานข้อมูล D1 ยังไม่ได้เชื่อมต่อ" }, 503);

  if (pathname === "/api/products" && method === "GET") {
    const { results } = await env.DB.prepare("SELECT * FROM products ORDER BY id").all();
    return json(results);
  }
  if (pathname === "/api/admin/login" && method === "POST") return login(request, env);
  if (pathname === "/api/admin/session" && method === "GET") {
    const session = await getSession(request, env);
    if (!session) return json({ authenticated: false }, 401);
    return json({ authenticated: true, username: session.username });
  }
  if (pathname === "/api/admin/logout" && method === "POST") {
    const session = await requireAdmin(request, env, true);
    if (session) await env.DB.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").bind(session.tokenHash).run();
    return json({ ok: true }, 200, {
      "Set-Cookie": `${SESSION_COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`,
    });
  }
  if (pathname === "/api/orders" && method === "POST") return createOrder(request, env);
  if (pathname === "/api/orders/track" && method === "POST") return trackOrder(request, env);
  if (pathname === "/api/claims" && method === "POST") return createClaim(request, env);

  if (method === "GET" && ["/api/orders", "/api/claims", "/api/settings"].includes(pathname)) {
    const session = await requireAdmin(request, env);
    if (!session) return json({ error: "ต้องเข้าสู่ระบบผู้ดูแล" }, 401);
    if (pathname === "/api/orders") {
      const { results } = await env.DB.prepare(`
        SELECT o.id, o.customer_name AS name, p.model AS product, o.amount AS price,
               o.phone, o.address, o.payment_status, o.order_status AS status, o.created_at
        FROM orders o LEFT JOIN products p ON p.id = o.product_id ORDER BY o.created_at DESC
      `).all();
      return json(results);
    }
    if (pathname === "/api/claims") {
      const { results } = await env.DB.prepare("SELECT * FROM claims ORDER BY created_at DESC").all();
      return json(results);
    }
    const { results } = await env.DB.prepare("SELECT key, value FROM settings").all();
    return json(Object.fromEntries(results.map(row => [row.key, row.value])));
  }

  if (method === "POST" && pathname.startsWith("/api/admin/")) {
    const session = await requireAdmin(request, env, true);
    if (!session) return json({ error: "สิทธิ์ผู้ดูแลไม่ถูกต้อง" }, 403);
    const parsed = await readJson(request);
    if (parsed.error) return json({ error: parsed.error }, 400);
    const body = parsed.body;
    if (pathname === "/api/admin/settings") {
      const entries = Object.entries(body);
      if (entries.some(([key, value]) => key.length > 50 || String(value).length > 5000)) {
        return json({ error: "ข้อมูลการตั้งค่าไม่ถูกต้อง" }, 400);
      }
      for (const [key, value] of entries) {
        await env.DB.prepare(`
          INSERT INTO settings(key, value) VALUES(?, ?)
          ON CONFLICT(key) DO UPDATE SET value = excluded.value
        `).bind(key, String(value)).run();
      }
      await audit(env, session.username, "settings_updated", entries.map(([key]) => key));
      return json({ ok: true });
    }
    if (pathname === "/api/admin/orders/status") {
      if (!ORDER_STATUSES.has(body.status) || !body.id) {
        return json({ error: "สถานะคำสั่งซื้อไม่ถูกต้อง" }, 400);
      }
      const paid = ["ชำระเงินแล้ว", "กำลังเตรียมสินค้า", "รอจัดส่ง", "จัดส่งแล้ว", "สำเร็จ"].includes(body.status);
      await env.DB.prepare(`
        UPDATE orders SET order_status = ?, payment_status = ? WHERE id = ?
      `).bind(body.status, paid ? "ชำระเงินแล้ว" : "รอตรวจสอบการชำระเงิน", String(body.id).slice(0, 30)).run();
      await audit(env, session.username, "order_status_updated", body);
      return json({ ok: true });
    }
  }
  return json({ error: "ไม่พบ API" }, 404);
}

export async function onRequest(context) {
  const { request, env, next } = context;
  if (!new URL(request.url).pathname.startsWith("/api/")) return next();
  return handleApi(request, env);
}
