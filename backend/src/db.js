import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { config } from "./config.js";

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

export function openDb() {
  ensureDir(path.dirname(config.databasePath));
  const db = new Database(config.databasePath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  return db;
}

export function initDb(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      created_at DATETIME NOT NULL DEFAULT (datetime('now')),
      updated_at DATETIME NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
      content TEXT NOT NULL,
      created_at DATETIME NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_messages_session_created
      ON messages(session_id, created_at);

    CREATE INDEX IF NOT EXISTS idx_sessions_updated
      ON sessions(updated_at);
  `);
}

export function upsertSession(db, sessionId) {
  const stmt = db.prepare(`
    INSERT INTO sessions (id, created_at, updated_at)
    VALUES (?, datetime('now'), datetime('now'))
    ON CONFLICT(id) DO UPDATE SET updated_at = excluded.updated_at
  `);
  stmt.run(sessionId);
}

export function touchSession(db, sessionId) {
  db.prepare(
    `UPDATE sessions SET updated_at = datetime('now') WHERE id = ?`
  ).run(sessionId);
}

export function insertMessage(db, { sessionId, role, content }) {
  const stmt = db.prepare(`
    INSERT INTO messages (session_id, role, content)
    VALUES (?, ?, ?)
  `);
  const info = stmt.run(sessionId, role, content);
  touchSession(db, sessionId);
  return info.lastInsertRowid;
}

export function listSessions(db) {
  return db
    .prepare(
      `SELECT id as sessionId, created_at as createdAt, updated_at as lastUpdated
       FROM sessions
       ORDER BY updated_at DESC`
    )
    .all();
}

export function getConversation(db, sessionId) {
  return db
    .prepare(
      `SELECT id, role, content, created_at as createdAt
       FROM messages
       WHERE session_id = ?
       ORDER BY id ASC`
    )
    .all(sessionId);
}

export function getRecentMessages(db, sessionId, limit) {
  return db
    .prepare(
      `SELECT role, content, created_at as createdAt
       FROM messages
       WHERE session_id = ?
       ORDER BY id DESC
       LIMIT ?`
    )
    .all(sessionId, limit)
    .reverse();
}

