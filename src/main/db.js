import Database from 'better-sqlite3'
import { app } from 'electron'
import { join } from 'path'

let db = null

export function initDb() {
  const dbPath = join(app.getPath('userData'), 'tasks.db')
  db = new Database(dbPath)
  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      title       TEXT    NOT NULL,
      description TEXT    NOT NULL DEFAULT '',
      start_dt    TEXT    NOT NULL,
      due_dt      TEXT    NOT NULL,
      completed   INTEGER NOT NULL DEFAULT 0,
      parent_id   INTEGER DEFAULT NULL,
      created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
    )
  `)
  // Migration: add parent_id if existing DB doesn't have it
  try {
    db.exec('ALTER TABLE tasks ADD COLUMN parent_id INTEGER DEFAULT NULL')
  } catch (_) {
    // column already exists
  }
}

export function getAllForWeek(weekStart, weekEnd, includeCompleted = false) {
  const sql = `SELECT t.*, p.title as parent_title
       FROM tasks t
       LEFT JOIN tasks p ON t.parent_id = p.id
       WHERE date(t.start_dt) <= ?
         AND date(t.due_dt)   >= ?
         ${includeCompleted ? '' : 'AND t.completed = 0'}
       ORDER BY t.start_dt ASC`
  return db.prepare(sql).all(weekEnd, weekStart)
}

export function getAllForRange(rangeStart, rangeEnd, includeCompleted = false) {
  const sql = `SELECT t.*, p.title as parent_title
       FROM tasks t
       LEFT JOIN tasks p ON t.parent_id = p.id
       WHERE date(t.start_dt) <= ?
         AND date(t.due_dt)   >= ?
         ${includeCompleted ? '' : 'AND t.completed = 0'}
       ORDER BY COALESCE(t.parent_id, t.id),
                (t.parent_id IS NOT NULL),
                t.start_dt ASC`
  return db.prepare(sql).all(rangeEnd, rangeStart)
}

export function getSubtasksByParent(parentId) {
  return db
    .prepare('SELECT * FROM tasks WHERE parent_id = ? ORDER BY start_dt ASC')
    .all(parentId)
}

export function createTask({ title, description, start_dt, due_dt, parent_id }) {
  const stmt = db.prepare(
    `INSERT INTO tasks (title, description, start_dt, due_dt, parent_id)
     VALUES (?, ?, ?, ?, ?)`
  )
  const result = stmt.run(title, description || '', start_dt, due_dt, parent_id || null)
  return getById(result.lastInsertRowid)
}

export function getById(id) {
  return db.prepare('SELECT * FROM tasks WHERE id = ?').get(id)
}

export function updateTask({ id, title, description, start_dt, due_dt }) {
  db.prepare(
    `UPDATE tasks
     SET title = ?, description = ?, start_dt = ?, due_dt = ?
     WHERE id = ?`
  ).run(title, description || '', start_dt, due_dt, id)
  return getById(id)
}

export function completeTask(id) {
  db.prepare('UPDATE tasks SET completed = 1 WHERE id = ?').run(id)
  return { ok: true }
}

export function deleteTask(id) {
  // Delete subtasks first, then the task itself
  db.prepare('DELETE FROM tasks WHERE parent_id = ?').run(id)
  db.prepare('DELETE FROM tasks WHERE id = ?').run(id)
  return { ok: true }
}
