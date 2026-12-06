'use client';

import { useState } from 'react';
export default function Page() {
  const [result, set] = useState<{
      ticket?: string;
      token?: string;
      status?: string;
      error?: string;
      updates?: {
        created_at: string;
        public_message: string;
      }[];
    }>({}),
    [busy, pending] = useState(false);
  async function send(e: React.FormEvent<HTMLFormElement>, tracking: boolean) {
    e.preventDefault();
    const form = e.currentTarget,
      f = Object.fromEntries(new FormData(form));
    pending(true);
    set({});
    try {
      const r = await fetch('/api/complaints' + (tracking ? '/status' : ''), {
        method: 'POST',
        body: JSON.stringify(tracking ? {
          token: f.token
        } : {
          ...f,
          urgent: f.urgent === 'on'
        })
      });
      set(await r.json());
      if (r.ok && !tracking) form.reset();
    } catch {
      set({
        error: 'Connection failed. Please retry.'
      });
    } finally {
      pending(false);
    }
  }
  return <div className="sheet">
    <span className="label">STUDENT SERVICES</span>
    <h1>Grievance desk</h1>
    <p>Reports are filed without an account ID. Avoid identifying details if you wish to remain private. Hosting providers may retain connection metadata.</p>
    <form onSubmit={e => send(e, false)}>
      <label>Title<input name="title" required maxLength={100} /></label>
      <label>Category<select name="category">{['Faculty', 'Infrastructure', 'Harassment', 'Academics', 'Hostel', 'Other'].map(s => <option key={s}>{s}</option>)}</select></label>
      <label>Description<textarea required name="description" minLength={10} maxLength={4000} /></label>
      <label className="check"><input name="urgent" type="checkbox" />Flag as urgent for staff review</label>
      <button disabled={busy}>Submit report</button>
    </form>
    <h2 id="track">Track a report</h2>
    <form onSubmit={e => send(e, true)}>
      <label>Private tracking token<input name="token" required minLength={64} maxLength={64} autoComplete="off" /></label>
      <button disabled={busy}>Check status</button>
    </form>
    <div aria-live="polite">{busy ? 'Contacting the desk…' : result.error || result.ticket}{result.token && <>
        <p>Save this private token. It is shown once.</p>
        <textarea aria-label="Your tracking token" readOnly value={result.token} />
      </>}{result.status && <p>{result.status}</p>}{Boolean(result.updates?.length) && <ol className="case-timeline">{result.updates?.map((u, i) => <li key={i}><time>{new Date(u.created_at).toLocaleDateString('en-IN')}</time><p>{u.public_message}</p></li>)}</ol>}</div>
  </div>;
}
