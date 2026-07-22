import Database from 'better-sqlite3'

const db = new Database('./guiheng.db')
db.pragma('journal_mode = WAL')

const initSql = `
CREATE TABLE IF NOT EXISTS chat_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  username TEXT NOT NULL,
  status TEXT DEFAULT 'open',
  last_message TEXT DEFAULT '',
  last_message_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id INTEGER NOT NULL,
  sender TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(session_id) REFERENCES chat_sessions(id)
);

ALTER TABLE chat_sessions ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'open';
ALTER TABLE chat_sessions ADD COLUMN IF NOT EXISTS last_message TEXT DEFAULT '';
ALTER TABLE chat_sessions ADD COLUMN IF NOT EXISTS last_message_at DATETIME DEFAULT CURRENT_TIMESTAMP;
`
db.exec(initSql)
console.log('✅ 客服数据库初始化成功，guiheng.db 就绪')

export default db