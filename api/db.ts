/**
 * SQLite 数据库初始化与连接
 */
import Database from 'better-sqlite3'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'guiheng.db')

import fs from 'fs'
const dataDir = path.dirname(DB_PATH)
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true })
}

const db = new Database(DB_PATH)

db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

// 初始化表结构
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    username TEXT NOT NULL,
    name TEXT NOT NULL,
    price REAL NOT NULL,
    category TEXT NOT NULL CHECK(category IN ('代练', '陪玩')),
    description TEXT DEFAULT '',
    status TEXT DEFAULT 'active',
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    content TEXT NOT NULL,
    sender TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS chat_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    username TEXT NOT NULL,
    status TEXT DEFAULT 'open',
    last_message TEXT DEFAULT '',
    last_message_at TEXT DEFAULT (datetime('now')),
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL,
    sender TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_products_user_id ON products(user_id);
  CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
  CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
  CREATE INDEX IF NOT EXISTS idx_chat_messages_session ON chat_messages(session_id);
  CREATE INDEX IF NOT EXISTS idx_chat_sessions_last_at ON chat_sessions(last_message_at);

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_no TEXT UNIQUE NOT NULL,
    product_id INTEGER NOT NULL,
    product_name TEXT NOT NULL,
    price REAL NOT NULL,
    buyer_id INTEGER,
    buyer_username TEXT NOT NULL,
    seller_username TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    pay_method TEXT DEFAULT '',
    trade_type TEXT DEFAULT 'MWEB',
    transaction_id TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now')),
    paid_at TEXT DEFAULT '',
    FOREIGN KEY (product_id) REFERENCES products(id)
  );

  CREATE INDEX IF NOT EXISTS idx_orders_buyer ON orders(buyer_id);
  CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
  CREATE INDEX IF NOT EXISTS idx_orders_order_no ON orders(order_no);

  CREATE TABLE IF NOT EXISTS sale_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_no TEXT UNIQUE NOT NULL,
    product_id INTEGER NOT NULL,
    product_name TEXT NOT NULL,
    price REAL NOT NULL,
    buyer_id INTEGER,
    buyer_username TEXT NOT NULL,
    seller_username TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    completed_at TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_sale_records_buyer ON sale_records(buyer_id);
  CREATE INDEX IF NOT EXISTS idx_sale_records_order_no ON sale_records(order_no);

  -- 订单聊天会话表（独立于智能客服的 chat_sessions）
  CREATE TABLE IF NOT EXISTS order_chat_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_no TEXT NOT NULL,
    buyer_id INTEGER,
    buyer_username TEXT NOT NULL,
    product_name TEXT NOT NULL,
    status TEXT DEFAULT 'open',
    last_message TEXT DEFAULT '',
    last_message_at TEXT DEFAULT (datetime('now')),
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_order_chat_sessions_order_no ON order_chat_sessions(order_no);
  CREATE INDEX IF NOT EXISTS idx_order_chat_sessions_buyer ON order_chat_sessions(buyer_id);

  -- 订单聊天消息表（独立于智能客服的 chat_messages）
  CREATE TABLE IF NOT EXISTS order_chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL,
    sender TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (session_id) REFERENCES order_chat_sessions(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_order_chat_messages_session ON order_chat_messages(session_id);
`)

// 迁移：为 order_chat_messages 表添加 image_url 列（如果不存在）
try {
  const orderChatCols = db.prepare("PRAGMA table_info(order_chat_messages)").all() as { name: string }[]
  if (!orderChatCols.some((c) => c.name === 'image_url')) {
    db.exec("ALTER TABLE order_chat_messages ADD COLUMN image_url TEXT DEFAULT ''")
  }
} catch (e) {
  // 忽略迁移失败
}

// 迁移：为 orders 表添加 payment_screenshot 列（付款截图）
try {
  const orderCols = db.prepare("PRAGMA table_info(orders)").all() as { name: string }[]
  if (!orderCols.some((c) => c.name === 'payment_screenshot')) {
    db.exec("ALTER TABLE orders ADD COLUMN payment_screenshot TEXT DEFAULT ''")
  }
} catch (e) {
  // 忽略迁移失败
}

// 系统设置表（存储微信收款码等配置）
db.exec(`
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT DEFAULT ''
  );
`)

// 迁移：为 users 表添加 avatar 列（如果不存在）
try {
  const cols = db.prepare("PRAGMA table_info(users)").all() as { name: string }[]
  if (!cols.some((c) => c.name === 'avatar')) {
    db.exec("ALTER TABLE users ADD COLUMN avatar TEXT DEFAULT ''")
  }
} catch (e) {
  // 忽略迁移失败
}

// 初始化默认消息（如果表为空）
const countMsg = db.prepare('SELECT COUNT(*) as count FROM messages').get() as { count: number }
if (countMsg.count === 0) {
  const insert = db.prepare('INSERT INTO messages (content, sender) VALUES (?, ?)')
  insert.run('系统初始化完成，归衡游戏平台已就绪。', 'system')
  insert.run('检测到 1 位新用户注册，请关注服务对接。', 'system')
  insert.run('商品下架提醒：有 1 件商品状态变更。', 'system')
}

export default db
