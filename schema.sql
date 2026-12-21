CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY,
  model TEXT NOT NULL,
  storage TEXT NOT NULL,
  color TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  condition TEXT,
  battery TEXT,
  status TEXT NOT NULL DEFAULT 'พร้อมขาย',
  image TEXT
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  product_id INTEGER REFERENCES products(id),
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount >= 0),
  payment_status TEXT NOT NULL DEFAULT 'รอตรวจสอบการชำระเงิน',
  order_status TEXT NOT NULL DEFAULT 'รอตรวจสอบการชำระเงิน',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS claims (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id),
  customer_name TEXT NOT NULL,
  detail TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'รับเรื่องแล้ว',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_users (
  username TEXT PRIMARY KEY,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin'
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  username TEXT NOT NULL REFERENCES admin_users(username) ON DELETE CASCADE,
  csrf_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS login_attempts (
  ip TEXT PRIMARY KEY,
  failures INTEGER NOT NULL DEFAULT 0,
  window_started INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  details TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO products(id, model, storage, color, price, condition, battery, status, image)
VALUES
  (1, 'iPhone 15 Pro', '256 GB', 'Natural Titanium', 35900, 'สภาพ 98%', '92%', 'พร้อมขาย', 'natural'),
  (2, 'iPhone 14 Pro', '128 GB', 'Deep Purple', 26900, 'สภาพ 97%', '89%', 'พร้อมขาย', 'purple'),
  (3, 'iPhone 13', '128 GB', 'Midnight', 17900, 'สภาพ 96%', '87%', 'พร้อมขาย', 'midnight'),
  (4, 'iPhone 12', '64 GB', 'Blue', 12900, 'สภาพ 95%', '86%', 'พร้อมขาย', 'blue');
