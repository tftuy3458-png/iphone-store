import hashlib
import json
import mimetypes
import os
import secrets
import sqlite3
import time
from http import cookies
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent
DATA_DIR = Path(os.getenv("DATA_DIR", ROOT))
DATA_DIR.mkdir(parents=True, exist_ok=True)
DB = DATA_DIR / "shop.db"
UPLOADS = DATA_DIR / "uploads"
UPLOADS.mkdir(exist_ok=True)

SESSIONS = {}
LOGIN_FAILURES = {}
MAX_BODY = 1024 * 1024


def db():
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    return conn


def password_hash(password):
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 600_000)
    return f"pbkdf2_sha256${salt}${digest.hex()}"


def password_ok(stored, password):
    if not stored:
        return False
    if stored.startswith("pbkdf2_sha256$"):
        _, salt, expected = stored.split("$", 2)
        digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 600_000)
        return secrets.compare_digest(digest.hex(), expected)
    return secrets.compare_digest(stored, hashlib.sha256(password.encode()).hexdigest())


def init_db():
    conn = db()
    conn.executescript("""
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      model TEXT NOT NULL,
      storage TEXT,
      color TEXT,
      price INTEGER NOT NULL,
      condition TEXT,
      battery TEXT,
      status TEXT DEFAULT 'พร้อมขาย',
      image TEXT
    );
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      product_id INTEGER,
      customer_name TEXT,
      phone TEXT,
      address TEXT,
      amount INTEGER,
      payment_status TEXT DEFAULT 'รอตรวจสอบการชำระเงิน',
      order_status TEXT DEFAULT 'รอตรวจสอบการชำระเงิน',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS claims (
      id TEXT PRIMARY KEY,
      order_id TEXT,
      customer_name TEXT,
      detail TEXT,
      status TEXT DEFAULT 'รับเรื่องแล้ว',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );
    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE,
      password_hash TEXT,
      role TEXT DEFAULT 'admin'
    );
    CREATE TABLE IF NOT EXISTS audit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor TEXT,
      action TEXT,
      details TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    """)
    if conn.execute("SELECT COUNT(*) FROM products").fetchone()[0] == 0:
        conn.executemany(
            "INSERT INTO products(model,storage,color,price,condition,battery,status,image) VALUES(?,?,?,?,?,?,?,?)",
            [
                ("iPhone 15 Pro", "256 GB", "Natural Titanium", 35900, "สภาพ 98%", "92%", "พร้อมขาย", "natural"),
                ("iPhone 14 Pro", "128 GB", "Deep Purple", 26900, "สภาพ 97%", "89%", "พร้อมขาย", "purple"),
                ("iPhone 13", "128 GB", "Midnight", 17900, "สภาพ 96%", "87%", "พร้อมขาย", "midnight"),
                ("iPhone 12", "64 GB", "Blue", 12900, "สภาพ 95%", "86%", "พร้อมขาย", "blue"),
            ],
        )
    if conn.execute("SELECT COUNT(*) FROM admin_users").fetchone()[0] == 0:
        conn.execute(
            "INSERT INTO admin_users(username,password_hash,role) VALUES(?,?,?)",
            ("admin", password_hash("admin123"), "admin"),
        )
    conn.commit()
    conn.close()


class Handler(BaseHTTPRequestHandler):
    server_version = "IPhoneStore/1.0"

    def send_json(self, data, status=200):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_security_headers()
        self.end_headers()
        self.wfile.write(body)

    def send_security_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header("Permissions-Policy", "camera=(), geolocation=(), microphone=()")
        self.send_header("Content-Security-Policy",
                         "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
                         "font-src 'self' https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; connect-src 'self'")

    def read_json(self):
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0 or length > MAX_BODY:
            raise ValueError("invalid body")
        try:
            return json.loads(self.rfile.read(length).decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            raise ValueError("invalid body")

    def client_ip(self):
        return self.headers.get("X-Forwarded-For", self.client_address[0]).split(",")[0].strip()

    def cookies(self):
        raw = self.headers.get("Cookie", "")
        parsed = cookies.SimpleCookie()
        try:
            parsed.load(raw)
        except cookies.CookieError:
            return {}
        return {name: morsel.value for name, morsel in parsed.items()}

    def session(self):
        token = self.cookies().get("ais_session")
        session = SESSIONS.get(token) if token else None
        if session and session["expires"] > time.time():
            return token, session
        if token:
            SESSIONS.pop(token, None)
        return None, None

    def require_admin(self):
        _, session = self.session()
        if not session:
            return False
        csrf = self.headers.get("X-CSRF-Token")
        return bool(csrf and secrets.compare_digest(csrf, session["csrf"]))

    def audit(self, actor, action, details):
        conn = db()
        conn.execute("INSERT INTO audit_log(actor,action,details) VALUES(?,?,?)", (actor, action, str(details)[:500]))
        conn.commit()
        conn.close()

    def do_GET(self):
        path = urlparse(self.path).path

        if path == "/api/products":
            conn = db()
            rows = conn.execute("SELECT * FROM products ORDER BY id").fetchall()
            conn.close()
            return self.send_json([dict(row) for row in rows])

        if path == "/api/admin/session":
            _, session = self.session()
            if not session:
                return self.send_json({"authenticated": False}, 401)
            return self.send_json({"authenticated": True, "username": session["username"], "csrf": session["csrf"]})

        if path == "/api/orders":
            if not self.require_admin():
                return self.send_json({"error": "ต้องเข้าสู่ระบบผู้ดูแล"}, 401)
            conn = db()
            rows = conn.execute("SELECT * FROM orders ORDER BY created_at DESC").fetchall()
            conn.close()
            return self.send_json([dict(row) for row in rows])

        if path == "/api/claims":
            if not self.require_admin():
                return self.send_json({"error": "ต้องเข้าสู่ระบบผู้ดูแล"}, 401)
            conn = db()
            rows = conn.execute("SELECT * FROM claims ORDER BY created_at DESC").fetchall()
            conn.close()
            return self.send_json([dict(row) for row in rows])

        if path == "/api/settings":
            if not self.require_admin():
                return self.send_json({"error": "ต้องเข้าสู่ระบบผู้ดูแล"}, 401)
            conn = db()
            rows = conn.execute("SELECT * FROM settings").fetchall()
            conn.close()
            return self.send_json({row["key"]: row["value"] for row in rows})

        if path.startswith("/uploads/"):
            name = Path(path).name
            file = UPLOADS / name
            if file.exists() and file.is_file():
                data = file.read_bytes()
                self.send_response(200)
                self.send_header("Content-Type", mimetypes.guess_type(file.name)[0] or "application/octet-stream")
                self.send_header("Content-Length", str(len(data)))
                self.send_security_headers()
                self.end_headers()
                self.wfile.write(data)
                return

        file_path = ROOT / (path.lstrip("/") or "index.html")
        if file_path.exists() and file_path.is_file():
            data = file_path.read_bytes()
            mime = mimetypes.guess_type(file_path.name)[0] or "application/octet-stream"
            self.send_response(200)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(data)))
            self.send_security_headers()
            self.end_headers()
            self.wfile.write(data)
            return
        self.send_error(404)

    def do_POST(self):
        path = urlparse(self.path).path

        if path == "/api/admin/login":
            ip = self.client_ip()
            now = time.time()
            failures = LOGIN_FAILURES.get(ip, [])
            failures = [stamp for stamp in failures if now - stamp < 900]
            if len(failures) >= 5:
                LOGIN_FAILURES[ip] = failures
                return self.send_json({"error": "เข้าสู่ระบบเกินกำหนด กรุณาลองใหม่ภายหลัง"}, 429)
            try:
                body = self.read_json()
            except ValueError as error:
                return self.send_json({"error": str(error)}, 400)
            username = str(body.get("username", "")).strip()
            password = str(body.get("password", ""))
            conn = db()
            row = conn.execute(
                "SELECT password_hash FROM admin_users WHERE username=?", (username,)
            ).fetchone()
            conn.close()
            valid = row and password_ok(row["password_hash"], password)
            if not valid:
                failures.append(now)
                LOGIN_FAILURES[ip] = failures
                self.audit(username or "unknown", "login_failed", {"ip": ip})
                return self.send_json({"error": "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง"}, 401)

            LOGIN_FAILURES.pop(ip, None)
            token = secrets.token_urlsafe(32)
            csrf = secrets.token_urlsafe(32)
            SESSIONS[token] = {"username": username, "csrf": csrf, "expires": now + 8 * 60 * 60}
            self.audit(username, "login_success", {"ip": ip})
            self.send_response(200)
            self.send_header("Set-Cookie", f"ais_session={token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800")
            body = json.dumps({"ok": True, "csrf": csrf}, ensure_ascii=False).encode("utf-8")
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_security_headers()
            self.end_headers()
            self.wfile.write(body)
            return

        if path == "/api/admin/logout":
            token, _ = self.session()
            if token:
                SESSIONS.pop(token, None)
            self.send_response(200)
            self.send_header("Set-Cookie", "ais_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0")
            body = b'{"ok":true}'
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.send_security_headers()
            self.end_headers()
            self.wfile.write(body)
            return

        if path == "/api/orders":
            try:
                body = self.read_json()
            except ValueError as error:
                return self.send_json({"error": str(error)}, 400)
            required = ("id", "product_id", "name", "phone", "address")
            if any(not str(body.get(field, "")).strip() for field in required):
                return self.send_json({"error": "ข้อมูลคำสั่งซื้อไม่ครบถ้วน"}, 400)
            phone = "".join(ch for ch in str(body["phone"]) if ch.isdigit())
            if not (9 <= len(phone) <= 10):
                return self.send_json({"error": "เบอร์โทรศัพท์ไม่ถูกต้อง"}, 400)
            conn = db()
            product = conn.execute("SELECT * FROM products WHERE id=? AND status=?", (int(body["product_id"]), "พร้อมขาย")).fetchone()
            if not product:
                conn.close()
                return self.send_json({"error": "สินค้านี้ไม่มีพร้อมขาย"}, 409)
            if len(str(body["address"])) > 500 or len(str(body["name"])) > 120:
                conn.close()
                return self.send_json({"error": "ข้อมูลยาวเกินกำหนด"}, 400)
            conn.execute(
                "INSERT INTO orders(id,product_id,customer_name,phone,address,amount) VALUES(?,?,?,?,?,?)",
                (str(body["id"])[:30], product["id"], str(body["name"])[:120], phone,
                 str(body["address"])[:500], product["price"]),
            )
            conn.commit()
            conn.close()
            self.audit("customer", "order_created", {"order_id": str(body["id"])[:30], "product_id": product["id"]})
            return self.send_json({"ok": True, "id": str(body["id"])[:30]}, 201)

        if path == "/api/orders/track":
            try:
                body = self.read_json()
            except ValueError as error:
                return self.send_json({"error": str(error)}, 400)
            order_id = str(body.get("id", "")).strip()[:30]
            phone = "".join(ch for ch in str(body.get("phone", "")) if ch.isdigit())
            conn = db()
            row = conn.execute(
                "SELECT id,order_status,payment_status,created_at FROM orders WHERE id=? AND phone=?", (order_id, phone)
            ).fetchone()
            conn.close()
            if not row:
                return self.send_json({"error": "ไม่พบคำสั่งซื้อหรือข้อมูลยืนยันไม่ถูกต้อง"}, 404)
            return self.send_json(dict(row))

        if path == "/api/claims":
            try:
                body = self.read_json()
            except ValueError as error:
                return self.send_json({"error": str(error)}, 400)
            if not all(str(body.get(field, "")).strip() for field in ("id", "order_id", "name", "detail")):
                return self.send_json({"error": "ข้อมูลแจ้งเคลมไม่ครบถ้วน"}, 400)
            conn = db()
            conn.execute(
                "INSERT INTO claims(id,order_id,customer_name,detail) VALUES(?,?,?,?)",
                (str(body["id"])[:30], str(body["order_id"])[:30], str(body["name"])[:120], str(body["detail"])[:2000]),
            )
            conn.commit()
            conn.close()
            self.audit("customer", "claim_created", {"claim_id": str(body["id"])[:30]})
            return self.send_json({"ok": True, "id": str(body["id"])[:30]}, 201)

        if path.startswith("/api/admin/"):
            if not self.require_admin():
                return self.send_json({"error": "สิทธิ์ผู้ดูแลไม่ถูกต้อง"}, 403)
            try:
                body = self.read_json()
            except ValueError as error:
                return self.send_json({"error": str(error)}, 400)
            _, session = self.session()
            actor = session["username"]
            if path == "/api/admin/settings":
                conn = db()
                for key, value in body.items():
                    if len(key) > 50 or len(str(value)) > 5000:
                        conn.close()
                        return self.send_json({"error": "ข้อมูลการตั้งค่าไม่ถูกต้อง"}, 400)
                    conn.execute("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
                                 (key, str(value)))
                conn.commit()
                conn.close()
                self.audit(actor, "settings_updated", list(body.keys()))
                return self.send_json({"ok": True})
            if path == "/api/admin/orders/status":
                allowed = {"รอตรวจสอบการชำระเงิน", "ชำระเงินแล้ว", "กำลังเตรียมสินค้า", "รอจัดส่ง", "จัดส่งแล้ว", "สำเร็จ", "ยกเลิก"}
                if body.get("status") not in allowed:
                    return self.send_json({"error": "สถานะคำสั่งซื้อไม่ถูกต้อง"}, 400)
                conn = db()
                conn.execute("UPDATE orders SET order_status=?, payment_status=? WHERE id=?",
                             (body["status"], "ชำระเงินแล้ว" if body["status"] in {"ชำระเงินแล้ว", "กำลังเตรียมสินค้า", "รอจัดส่ง", "จัดส่งแล้ว", "สำเร็จ"} else "รอตรวจสอบการชำระเงิน",
                              str(body.get("id", ""))))
                conn.commit()
                conn.close()
                self.audit(actor, "order_status_updated", body)
                return self.send_json({"ok": True})

        self.send_json({"error": "ไม่พบ API"}, 404)

    def log_message(self, format, *args):
        print("%s - %s" % (self.address_string(), format % args))


if __name__ == "__main__":
    init_db()
    port = int(os.getenv("PORT", "5173"))
    server = ThreadingHTTPServer(("0.0.0.0", port), Handler)
    print(f"IPhone Store running on port {port}")
    server.serve_forever()
