'use client';

import { useEffect, useState } from 'react';
import { Layers } from 'lucide-react';

type Card = { id: string; question: string; answer: string; due: number };
function readDeck(key: string): Card[] {
  const cards: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
  if (!Array.isArray(cards) || !cards.every(card => card && typeof card.id === 'string' && typeof card.question === 'string' && typeof card.answer === 'string' && Number.isFinite(card.due))) throw Error('Invalid deck');
  return cards;
}

export default function RevisionDeck({ owner }: { owner: string }) {
  const key = 'campus.revision.' + owner;
  const [cards, setCards] = useState<Card[]>([]);
  const [shown, reveal] = useState('');
  const [error, setError] = useState('');
  const [now, setNow] = useState(0);
  useEffect(() => {
    function refresh() {
      setNow(Date.now());
      try { setCards(readDeck(key)); setError(''); }
      catch { setError('Your saved cards could not be read on this device.'); }
    }
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('focus', refresh);
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => { window.clearInterval(timer); window.removeEventListener('storage', refresh); window.removeEventListener('focus', refresh); };
  }, [key]);
  function save(change: (existing: Card[]) => Card[]) {
    try {
      const next = change(readDeck(key));
      localStorage.setItem(key, JSON.stringify(next));
      setCards(next); setError(''); setNow(Date.now()); reveal('');
      return true;
    } catch { setError('Could not save this change in your browser.'); return false; }
  }
  const due = cards.filter(card => card.due <= now);
  const current = due[0];
  function review(delay: number) {
    if (current) save(items => [...items.filter(c => c.id !== current.id), ...items.filter(c => c.id === current.id).map(c => ({...c, due: Date.now() + delay}))]);
  }
  return <article className="revision-deck">
    <div className="revision-title"><Layers aria-hidden /><h2>Revision cards</h2></div>
    {current ? <div className="index-card">
      <small>{due.length} ready to review</small><h3>{current.question}</h3>
      {shown === current.id ? <><p>{current.answer}</p><div className="actions"><button onClick={() => review(0)}>Practise again</button><button onClick={() => review(86400000)}>Review tomorrow</button></div></> :
      <button onClick={() => reveal(current.id)}>Reveal answer</button>}
    </div> : <p>{cards.length ? 'Review complete. Your next card is due ' + new Date(Math.min(...cards.map(c => c.due))).toLocaleString() + '.' : 'Turn a question from your notes into a card. Try answering it from memory before revealing the answer.'}</p>}
    <details><summary>Add a revision card</summary>
      <form onSubmit={event => {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const question = String(data.get('question')).trim(), answer = String(data.get('answer')).trim();
        if (!question || !answer) { setError('Enter both a question and an answer.'); return; }
        if (save(items => [...items, {id: crypto.randomUUID(), question, answer, due: 0}])) { form.reset(); form.closest('details')?.removeAttribute('open'); }
      }}>
        <label>Question<input required name="question" maxLength={240} /></label>
        <label>Answer<textarea required name="answer" maxLength={2000} /></label>
        <button>Save card</button>
      </form>
    </details>
    {cards.length > 0 && <details><summary>Manage cards ({cards.length})</summary>{cards.map(c => <div className="row" key={c.id}><span>{c.question}</span><button onClick={() => save(items => items.filter(item => item.id !== c.id))} aria-label={'Remove card: ' + c.question}>Remove</button></div>)}</details>}
    <small>Saved in this browser for your account.</small>
    {error && <p role="alert">{error}</p>}
  </article>;
}
