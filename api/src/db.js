import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';

export function openDatabase(file = config.dbFile) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  migrate(db);
  return db;
}

function migrate(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT    NOT NULL,
      email         TEXT    NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT    NOT NULL,
      role          TEXT    NOT NULL DEFAULT 'student' CHECK (role IN ('student','staff','admin')),
      reg_no        TEXT,
      created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS equipment (
      id                 INTEGER PRIMARY KEY AUTOINCREMENT,
      name               TEXT    NOT NULL,
      description        TEXT    NOT NULL DEFAULT '',
      category           TEXT    NOT NULL DEFAULT 'General',
      lab                TEXT    NOT NULL DEFAULT '',
      total_quantity     INTEGER NOT NULL CHECK (total_quantity >= 0),
      available_quantity INTEGER NOT NULL CHECK (available_quantity >= 0),
      created_by         INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at         TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at         TEXT    NOT NULL DEFAULT (datetime('now')),
      CHECK (available_quantity <= total_quantity)
    );

    CREATE TABLE IF NOT EXISTS loans (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      equipment_id  INTEGER NOT NULL REFERENCES equipment(id) ON DELETE RESTRICT,
      student_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      quantity      INTEGER NOT NULL CHECK (quantity > 0),
      status        TEXT    NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','confirmed','completed','cancelled')),
      purpose       TEXT    NOT NULL DEFAULT '',
      due_date      TEXT,
      handled_by    INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at    TEXT    NOT NULL DEFAULT (datetime('now')),
      confirmed_at  TEXT,
      completed_at  TEXT,
      cancelled_at  TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_loans_student   ON loans(student_id);
    CREATE INDEX IF NOT EXISTS idx_loans_equipment ON loans(equipment_id);
    CREATE INDEX IF NOT EXISTS idx_loans_status    ON loans(status);
    CREATE INDEX IF NOT EXISTS idx_equipment_name  ON equipment(name);
  `);

  // Final-term contract: users log in with a username (student1 / staff1).
  const cols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
  if (!cols.includes('username')) db.exec('ALTER TABLE users ADD COLUMN username TEXT');
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users(username COLLATE NOCASE)');
}
