const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

function ensureDirectory(dirPath) {
  if (!dirPath || dirPath === ':memory:') return;
  fs.mkdirSync(dirPath, { recursive: true });
}

function initDatabase(dbPath = path.join(__dirname, '../data/notification.db')) {
  if (dbPath !== ':memory:') {
    ensureDirectory(path.dirname(dbPath));
  }

  const db = new sqlite3.Database(dbPath);

  const run = (sql, params = []) => new Promise((resolve, reject) => {
    db.run(sql, params, function onRun(err) {
      if (err) return reject(err);
      resolve({ id: this.lastID, changes: this.changes });
    });
  });

  const get = (sql, params = []) => new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });

  const all = (sql, params = []) => new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });

  db.serialize(() => {
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        phone TEXT NOT NULL
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS user_preferences (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER UNIQUE,
        email_enabled INTEGER DEFAULT 1,
        sms_enabled INTEGER DEFAULT 1,
        push_enabled INTEGER DEFAULT 1,
        in_app_enabled INTEGER DEFAULT 1,
        FOREIGN KEY(user_id) REFERENCES users(id)
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        channel TEXT NOT NULL,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        status TEXT NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id)
      )
    `);

    db.run(`INSERT OR IGNORE INTO users (id, name, email, phone) VALUES
      (1, 'Alice', 'alice@example.com', '+1234567890'),
      (2, 'Bob', 'bob@example.com', '+1234567891')`);

    db.run(`INSERT OR IGNORE INTO user_preferences (user_id, email_enabled, sms_enabled, push_enabled, in_app_enabled) VALUES
      (1, 1, 0, 1, 1),
      (2, 1, 1, 1, 1)`);
  });

  return {
    db,
    run,
    get,
    all,
    getUserById: async (userId) => get('SELECT * FROM users WHERE id = ?', [userId]),
    getUserPreferences: async (userId) => {
      const row = await get('SELECT * FROM user_preferences WHERE user_id = ?', [userId]);
      return row || {
        email_enabled: 0,
        sms_enabled: 0,
        push_enabled: 0,
        in_app_enabled: 0,
      };
    },
    getNotificationHistory: async (userId) => all(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    ),
    insertNotification: async ({ userId, channel, title, body, status }) => {
      return run(
        'INSERT INTO notifications (user_id, channel, title, body, status) VALUES (?, ?, ?, ?, ?)',
        [userId, channel, title, body, status]
      );
    },
  };
}

module.exports = { initDatabase };
