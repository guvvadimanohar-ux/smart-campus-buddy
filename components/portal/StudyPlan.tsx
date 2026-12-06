'use client';

import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';

type Task = { id: string; title: string; done: boolean };

function readTasks(key: string): Task[] {
  const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
  if (!Array.isArray(value)) return [];
  return value.filter((t): t is Task => t && typeof t.id === 'string' && typeof t.title === 'string' && typeof t.done === 'boolean');
}

export default function StudyPlan({ owner }: { owner: string }) {
  const key = 'campus.study-plan.' + owner;
  const [tasks, setTasks] = useState<Task[]>([]);
  const [draft, setDraft] = useState('');
  const [ready, setReady] = useState(false);
  const [warning, setWarning] = useState('');
  useEffect(() => {
    function load() {
      try { setTasks(readTasks(key)); setWarning(''); }
      catch { setWarning('Device storage is unavailable.'); }
      setReady(true);
    }
    load();
    function sync(event: StorageEvent) { if (event.key === key || event.key === null) load(); }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [key]);
  function update(change: (items: Task[]) => Task[]) {
    try {
      const next = change(readTasks(key));
      localStorage.setItem(key, JSON.stringify(next));
      setTasks(next);
      setWarning('');
      return true;
    } catch { setWarning('Could not save your change on this device.'); return false; }
  }
  const done = tasks.filter(t => t.done).length;
  return <article className="study-plan">
    <h2>My study plan</h2>
    <p>{tasks.length ? done + ' of ' + tasks.length + ' tasks complete' : 'Add a task to pick up on your next visit.'}</p>
    {tasks.length > 0 && <progress aria-label="Study plan completion" value={done} max={tasks.length} />}
    <form onSubmit={event => {
      event.preventDefault();
      const title = draft.trim();
      if (title && update(items => [...items, { id: crypto.randomUUID(), title, done: false }])) setDraft('');
    }}>
      <input aria-label="Study task" placeholder="What do you want to study?" maxLength={160} value={draft} onChange={e => setDraft(e.target.value)} />
      <button disabled={!ready || !draft.trim()}>Add task</button>
    </form>
    <ul>{tasks.map(t => <li key={t.id}><label><input type="checkbox" checked={t.done} onChange={() => update(items => items.map(item => item.id === t.id ? {...item, done: !item.done} : item))} /><span>{t.title}</span></label>
      <button aria-label={'Remove ' + t.title} onClick={() => update(items => items.filter(item => item.id !== t.id))}><Trash2 size={16} /></button></li>)}</ul>
    <small>Saved in this browser for your account.</small>
    {warning && <p role="alert">{warning}</p>}
  </article>;
}
