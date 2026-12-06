'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
export default function DeskUpdate({
  id,
  status
}: {
  id: string;
  status: string;
}) {
  const [msg, set] = useState(''),
    [busy, pending] = useState(false),
    router = useRouter();
  return <form onSubmit={async e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    pending(true);
    try {
      const r = await fetch('/api/admin/complaints/' + id, {
        method: 'PATCH',
        body: JSON.stringify({
          ...f,
          status
        })
      });
      set(r.ok ? 'Update saved.' : (await r.json()).error);
      if (r.ok) router.refresh();
    } catch {
      set('Could not save. Retry.');
    } finally {
      pending(false);
    }
  }}>
    <label>Public update<input name="message" maxLength={1000} /></label>
    <label>Internal staff note<input name="note" maxLength={2000} /></label>
    <button disabled={busy}>Move to {status}</button>
    <p role="status">{msg}</p>
  </form>;
}
