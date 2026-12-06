'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
type Message = {
  role: 'user' | 'assistant';
  content: string;
  source?: string;
  citations?: {
    title: string;
    href: string;
  }[];
};
export default function Chat({
  compact = false
}: {
  compact?: boolean;
}) {
  const [messages, set] = useState<Message[]>([]),
    [input, edit] = useState(''),
    [busy, pending] = useState(false),
    [error, fail] = useState('');
  const transcript = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = transcript.current;
    if (node) node.scrollTo({top: node.scrollHeight, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  }, [messages, busy]);
  async function send() {
    if (!input.trim() || busy) return;
    const next: Message[] = [...messages, {
      role: 'user',
      content: input.trim()
    }];
    pending(true);
    fail('');
    try {
      const r = await fetch('/api/chat', {
        method: 'POST',
        body: JSON.stringify({
          messages: next.slice(-12).map(({
            role,
            content
          }) => ({
            role,
            content: content.slice(0, 1800)
          }))
        })
      });
      const data = await r.json();
      if (!r.ok) throw Error(data.error);
      set([...next, {
        role: 'assistant',
        content: data.reply,
        source: data.source,
        citations: data.citations
      }]);
      edit('');
    } catch (e) {
      fail((e as Error).message);
    } finally {
      pending(false);
    }
  }
  return <div className={compact ? "chat-body" : "sheet"}>
    {compact ? <h2>Ask AI Buddy</h2> : <>
      <span className="label">ACADEMIC DESK</span>
      <h1>Ask AI Buddy</h1>
    </>}
    <p>Look up classes, papers, notes and upcoming events. Keep personal details out of your question.</p>
    <div className="actions chat-chips">{['What classes do I have today?', 'Find upcoming events'].map(q => <button key={q} onClick={() => edit(q)}>{q}</button>)}</div>
    <div className="transcript" role="log" aria-label="Chat messages" ref={transcript} aria-live="polite">{messages.map((m, i) => <article className="bubble" data-author={m.role} key={i}>
        <strong>{m.role === 'user' ? 'You' : 'AI Buddy'}</strong>
        <p>{m.content}</p>
        {m.citations?.map((c, i) => <p key={i}>
          <Link href={c.href}>{c.title}</Link>
        </p>)}
        {m.source && <Link href={m.source}>Open source</Link>}
      </article>)}{busy && <div className="thinking" role="status"><i aria-hidden />AI Buddy is looking up campus records…</div>}</div>
    <form onSubmit={e => {
      e.preventDefault();
      void send();
    }}>
      <label>Your question<textarea value={input} onChange={e => edit(e.target.value)} maxLength={1800} required /></label>
      <button disabled={busy}>{busy ? 'Checking campus records…' : 'Send question'}</button>
      <p role="status">{error}</p>
    </form>
  </div>;
}
