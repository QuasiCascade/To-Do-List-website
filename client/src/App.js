import React, { useEffect, useMemo, useState } from 'react';
import './App.css';

const TASKS_STORAGE_KEY = 'todo.tasks.v1';
const SNAPSHOTS_STORAGE_KEY = 'todo.snapshots.v1';

function App() {
  const [tasks, setTasks] = useState([]);
  const [newTitle, setNewTitle] = useState('');
  const [snapshotName, setSnapshotName] = useState('');
  const [snapshots, setSnapshots] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [filter, setFilter] = useState('all'); // all | active | completed

  // Load from localStorage on first render
  useEffect(() => {
    try {
      const savedTasks = JSON.parse(localStorage.getItem(TASKS_STORAGE_KEY) || '[]');
      const savedSnaps = JSON.parse(localStorage.getItem(SNAPSHOTS_STORAGE_KEY) || '[]');
      if (Array.isArray(savedTasks)) setTasks(savedTasks);
      if (Array.isArray(savedSnaps)) setSnapshots(savedSnaps);
    } catch (e) {
      // ignore corrupted storage
    }
  }, []);

  // Persist tasks whenever they change
  useEffect(() => {
    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
    } catch (e) {
      // storage may be full or unavailable
    }
  }, [tasks]);

  // Derived data
  const numCompleted = useMemo(() => tasks.filter(t => t.completed).length, [tasks]);
  const visibleTasks = useMemo(() => {
    if (filter === 'active') return tasks.filter(t => !t.completed);
    if (filter === 'completed') return tasks.filter(t => t.completed);
    return tasks;
  }, [tasks, filter]);

  function addTask(e) {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    const nextId = tasks.length ? Math.max(...tasks.map(t => t.id)) + 1 : 1;
    setTasks(prev => [...prev, { id: nextId, title, completed: false }]);
    setNewTitle('');
  }

  function toggleTask(id) {
    setTasks(prev => prev.map(t => (t.id === id ? { ...t, completed: !t.completed } : t)));
  }

  function deleteTask(id) {
    setTasks(prev => prev.filter(t => t.id !== id));
  }

  function clearCompleted() {
    setTasks(prev => prev.filter(t => !t.completed));
  }

  function startEdit(task) {
    setEditingId(task.id);
    setEditingTitle(task.title);
  }

  function commitEdit() {
    const title = editingTitle.trim();
    if (editingId === null) return;
    if (!title) {
      // delete empty edits
      deleteTask(editingId);
    } else {
      setTasks(prev => prev.map(t => (t.id === editingId ? { ...t, title } : t)));
    }
    setEditingId(null);
    setEditingTitle('');
  }

  function saveSnapshot(e) {
    e.preventDefault();
    const name = snapshotName.trim() || new Date().toLocaleString();
    const snapshot = {
      id: cryptoRandomId(),
      name,
      createdAt: new Date().toISOString(),
      tasks
    };
    const next = [snapshot, ...snapshots];
    setSnapshots(next);
    localStorage.setItem(SNAPSHOTS_STORAGE_KEY, JSON.stringify(next));
    setSnapshotName('');
  }

  function loadSnapshot(id) {
    const snap = snapshots.find(s => s.id === id);
    if (!snap) return;
    setTasks(snap.tasks);
  }

  function deleteSnapshot(id) {
    const next = snapshots.filter(s => s.id !== id);
    setSnapshots(next);
    localStorage.setItem(SNAPSHOTS_STORAGE_KEY, JSON.stringify(next));
  }

  return (
    <div className="container">
      <header className="header">
        <img src="/list.png" alt="To-Do" />
        <h1 className="title">To-Do List</h1>
      </header>

      <section className="section card">
        <form onSubmit={addTask} className="row">
          <input
            className="input"
            value={newTitle}
            onChange={e => setNewTitle(e.target.value)}
            placeholder="Add a task"
          />
          <button className="btn primary" type="submit">Add</button>
        </form>
        <div className="meta">
          {numCompleted}/{tasks.length} completed
        </div>
        <div style={{ marginTop: 8 }}>
          <button className="btn" onClick={clearCompleted} disabled={!numCompleted}>Clear completed</button>
        </div>
        <div className="filters">
          <button className={`pill ${filter==='all' ? 'active' : ''}`} type="button" onClick={() => setFilter('all')}>All</button>
          <button className={`pill ${filter==='active' ? 'active' : ''}`} type="button" onClick={() => setFilter('active')}>Active</button>
          <button className={`pill ${filter==='completed' ? 'active' : ''}`} type="button" onClick={() => setFilter('completed')}>Completed</button>
        </div>
      </section>

      <section className="section card">
        {visibleTasks.length === 0 ? (
          <div className="meta">No tasks yet</div>
        ) : (
          <ul className="list">
            {visibleTasks.map(task => (
              <li key={task.id} className="item">
                <input type="checkbox" checked={task.completed} onChange={() => toggleTask(task.id)} />
                {editingId === task.id ? (
                  <input
                    className="editInput"
                    autoFocus
                    value={editingTitle}
                    onChange={e => setEditingTitle(e.target.value)}
                    onBlur={commitEdit}
                    onKeyDown={e => { if (e.key === 'Enter') commitEdit(); if (e.key === 'Escape') { setEditingId(null); setEditingTitle(''); } }}
                  />
                ) : (
                  <span onDoubleClick={() => startEdit(task)} className={`titleText ${task.completed ? 'titleDone' : ''}`}>{task.title}</span>
                )}
                <button className="btn small ghost" onClick={() => startEdit(task)}>Edit</button>
                <button className="btn small danger" onClick={() => deleteTask(task.id)}>Delete</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="section card">
        <h2 style={{ marginTop: 0 }}>Saved lists</h2>
        <form onSubmit={saveSnapshot} className="row" style={{ marginBottom: 8 }}>
          <input
            className="input"
            value={snapshotName}
            onChange={e => setSnapshotName(e.target.value)}
            placeholder="Snapshot name (optional)"
          />
          <button className="btn" type="submit" disabled={tasks.length === 0}>Save list</button>
        </form>
        {snapshots.length === 0 ? (
          <div className="meta">No saved lists</div>
        ) : (
          <ul className="list">
            {snapshots.map(s => (
              <li key={s.id} className="item">
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>{s.name}</div>
                  <div style={{ fontSize: 12, color: '#666' }}>{new Date(s.createdAt).toLocaleString()} • {s.tasks.length} items</div>
                </div>
                <button className="btn small" onClick={() => loadSnapshot(s.id)}>Load</button>
                <button className="btn small danger" onClick={() => deleteSnapshot(s.id)}>Delete</button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function cryptoRandomId() {
  if (window.crypto && window.crypto.getRandomValues) {
    const arr = new Uint32Array(2);
    window.crypto.getRandomValues(arr);
    return Array.from(arr, n => n.toString(16)).join('');
  }
  return Math.random().toString(16).slice(2) + Math.random().toString(16).slice(2);
}

export default App;
