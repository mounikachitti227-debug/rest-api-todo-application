import express from 'express'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

mkdirSync('data', { recursive: true })
const db = new DatabaseSync('data/tasks.db')
db.exec(`CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL, notes TEXT NOT NULL DEFAULT '',
  priority TEXT NOT NULL DEFAULT 'Medium', due_date TEXT NOT NULL DEFAULT '',
  completed INTEGER NOT NULL DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP
)`)
const all = db.prepare('SELECT * FROM tasks ORDER BY completed ASC, id DESC')
const find = db.prepare('SELECT * FROM tasks WHERE id = ?')
const create = db.prepare('INSERT INTO tasks (title,notes,priority,due_date,completed) VALUES (?,?,?,?,?)')
const update = db.prepare('UPDATE tasks SET title=?,notes=?,priority=?,due_date=?,completed=? WHERE id=?')
const remove = db.prepare('DELETE FROM tasks WHERE id=?')
function serialize(task) { return { ...task, completed: Boolean(task.completed) } }
function values(body) {
  const { title, notes = '', priority = 'Medium', due_date = '', completed = false } = body ?? {}
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 160 ||
      typeof notes !== 'string' || notes.length > 2000 ||
      !['Low', 'Medium', 'High'].includes(priority) ||
      typeof due_date !== 'string' || (due_date && !/^\d{4}-\d{2}-\d{2}$/.test(due_date)) ||
      typeof completed !== 'boolean') return null
  return [title.trim(), notes.trim(), priority, due_date, Number(completed)]
}
const app = express()
app.use(express.json({ limit: '20kb' }))
app.get('/api/tasks', (_req, res) => res.json(all.all().map(serialize)))
app.get('/api/tasks/:id', (req, res) => {
  const task = find.get(Number(req.params.id))
  return task ? res.json(serialize(task)) : res.status(404).json({ error: 'Task not found.' })
})
app.post('/api/tasks', (req, res) => {
  const data = values(req.body)
  if (!data) return res.status(400).json({ error: 'Please enter a valid task.' })
  const result = create.run(...data)
  res.status(201).json(serialize(find.get(Number(result.lastInsertRowid))))
})
app.put('/api/tasks/:id', (req, res) => {
  const id = Number(req.params.id)
  if (!find.get(id)) return res.status(404).json({ error: 'Task not found.' })
  const data = values(req.body)
  if (!data) return res.status(400).json({ error: 'Please enter a valid task.' })
  update.run(...data, id)
  res.json(serialize(find.get(id)))
})
app.delete('/api/tasks/:id', (req, res) => {
  const result = remove.run(Number(req.params.id))
  return result.changes ? res.status(204).end() : res.status(404).json({ error: 'Task not found.' })
})
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(resolve('dist')))
  app.get('/{*path}', (_req, res) => res.sendFile(resolve('dist/index.html')))
} else {
  const { createServer } = await import('vite')
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' })
  app.use(vite.middlewares)
}
const port = Number(process.env.PORT || 5174)
app.listen(port, '127.0.0.1', () => console.log(`Daylist running at http://localhost:${port}`))
