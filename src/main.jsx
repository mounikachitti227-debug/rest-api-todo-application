import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

const emptyTask = { title: '', notes: '', priority: 'Medium', due_date: '', completed: false }
async function api(path = '', options = {}) {
  const response = await fetch('/api/tasks' + path, {
    ...options, headers: { 'Content-Type': 'application/json' },
  })
  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    throw new Error(data.error || 'Unable to save changes. Please try again.')
  }
  return response.status === 204 ? null : response.json()
}
function App() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  async function load() {
    setLoading(true)
    try { setTasks(await api()); setError('') }
    catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 2500)
    return () => clearTimeout(timer)
  }, [notice])
  useEffect(() => {
    function escape(e) { if (e.key === 'Escape' && !busy) { setEditing(null); setDeleting(null); setError('') } }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [busy])
  const completed = tasks.filter((t) => t.completed).length
  const visible = useMemo(() => tasks.filter((t) => {
    const match = filter === 'All' || (filter === 'Active' ? !t.completed : t.completed)
    return match && (t.title + ' ' + t.notes).toLowerCase().includes(search.trim().toLowerCase())
  }), [tasks, filter, search])
  async function save(e) {
    e.preventDefault(); setBusy(true); setError('')
    try {
      const saved = await api(editing.id ? '/' + editing.id : '', {
        method: editing.id ? 'PUT' : 'POST', body: JSON.stringify(editing),
      })
      setTasks((current) => editing.id ? current.map((t) => t.id === saved.id ? saved : t) : [saved, ...current])
      setNotice(editing.id ? 'Task updated' : 'Task created'); setEditing(null)
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  async function toggle(task) {
    setBusy(true); setError('')
    try {
      const saved = await api('/' + task.id, { method: 'PUT', body: JSON.stringify({ ...task, completed: !task.completed }) })
      setTasks((current) => current.map((t) => t.id === saved.id ? saved : t))
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  async function remove() {
    setBusy(true); setError('')
    try {
      await api('/' + deleting.id, { method: 'DELETE' })
      setTasks((current) => current.filter((t) => t.id !== deleting.id))
      setDeleting(null); setNotice('Task deleted')
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  function field(key, value) { setEditing((current) => ({ ...current, [key]: value })) }
  function open(task) { setError(''); setEditing(task ? { ...task } : { ...emptyTask }) }
  const percent = tasks.length ? Math.round(completed / tasks.length * 100) : 0
  return <div className="layout">
    <aside className="sidebar">
      <a className="brand" href="#workspace"><span className="mark">✓</span><span>Daylist<small>Task workspace</small></span></a>
      <p className="side-label">WORKSPACE</p>
      <a className="side-active" href="#workspace">◫ &nbsp; My tasks</a>
      <div className="progress"><p>Overall progress</p><strong>{percent}%</strong><div className="track"><span style={{ width: percent + '%' }} /></div><small>{completed} of {tasks.length} completed</small></div>
    </aside>
    <main id="workspace">
      <div className="top"><span>Workspace / My tasks</span><span className="today">{new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span></div>
      <div className="heading"><div><p className="eyebrow">PERSONAL WORKSPACE</p><h1>My task list</h1><p>Plan, organize, and keep track of your work.</p></div><button className="primary" onClick={() => open()}>＋ New task</button></div>
      <section className="stats" aria-label="Task statistics">
        {[['Total tasks', tasks.length], ['Active', tasks.length - completed], ['Completed', completed]].map(([label, value]) => <article key={label}><span>{label}</span><strong>{value}</strong></article>)}
      </section>
      <section className="list-panel">
        <div className="panel-head"><div><p className="eyebrow">YOUR WORK</p><h2>Tasks</h2></div><input type="search" aria-label="Search tasks" placeholder="Search tasks…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <div className="tabs" aria-label="Filter tasks">{['All', 'Active', 'Completed'].map((f) => <button key={f} aria-pressed={filter === f} className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>{f}</button>)}</div>
        {error && !editing && !deleting && <p className="error" role="alert">{error} <button onClick={load}>Reload</button></p>}
        {loading ? <p className="empty">Loading tasks…</p> : !visible.length ? <div className="empty"><span>✓</span><h3>{tasks.length ? 'No matching tasks' : 'Your list is clear'}</h3><p>{tasks.length ? 'Try another filter or search.' : 'Create a task to get started.'}</p>{!tasks.length && <button className="primary" onClick={() => open()}>Create a task</button>}</div> :
          <ul className="task-list">{visible.map((task) => <li key={task.id} className={task.completed ? 'done' : ''}>
            <input type="checkbox" aria-label={'Complete ' + task.title} checked={task.completed} disabled={busy} onChange={() => toggle(task)} />
            <div className="task-body"><strong>{task.title}</strong>{task.notes && <p>{task.notes}</p>}<div className="meta"><span className={'priority ' + task.priority.toLowerCase()}>{task.priority}</span>{task.due_date && <span>Due {task.due_date}</span>}</div></div>
            <div className="actions"><button onClick={() => open(task)}>Edit</button><button onClick={() => { setError(''); setDeleting(task) }}>Delete</button></div>
          </li>)}</ul>}
      </section>
    </main>
    {(editing || deleting) && <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) { setEditing(null); setDeleting(null); setError('') } }}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <div className="modal-head"><h2 id="dialog-title">{editing ? (editing.id ? 'Edit task' : 'New task') : 'Delete task?'}</h2><button disabled={busy} aria-label="Close dialog" onClick={() => { setEditing(null); setDeleting(null); setError('') }}>×</button></div>
        {editing ? <form onSubmit={save}>
          <label>Task title<input autoFocus required maxLength={160} value={editing.title} onChange={(e) => field('title', e.target.value)} /></label>
          <label>Notes<textarea maxLength={2000} value={editing.notes} onChange={(e) => field('notes', e.target.value)} /></label>
          <div className="form-row"><label>Priority<select value={editing.priority} onChange={(e) => field('priority', e.target.value)}>{['Low', 'Medium', 'High'].map((p) => <option key={p}>{p}</option>)}</select></label><label>Due date<input type="date" value={editing.due_date} onChange={(e) => field('due_date', e.target.value)} /></label></div>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="modal-actions"><button type="button" onClick={() => setEditing(null)} disabled={busy}>Cancel</button><button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save task'}</button></div>
        </form> : <><p>Delete “{deleting.title}”? This cannot be undone.</p>{error && <p className="error">{error}</p>}<div className="modal-actions"><button onClick={() => setDeleting(null)} disabled={busy}>Cancel</button><button className="primary danger" onClick={remove} disabled={busy}>Delete task</button></div></>}
      </section>
    </div>}
    {notice && <div className="toast" role="status">{notice}</div>}
  </div>
}
createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>)
