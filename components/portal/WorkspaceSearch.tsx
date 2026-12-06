'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';

const destinations = [
  ['Lecture notes', '/notes'], ['Question papers', '/papers'], ['Timetable', '/timetable'],
  ['Campus events', '/events'], ['AI Buddy', '/ai-buddy'], ['Grievance desk', '/complaints'],
  ['My profile', '/profile'],
];

export default function WorkspaceSearch() {
  const modal = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
        event.preventDefault();
        modal.current?.showModal();
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);
  const matches = destinations.filter(([title]) => title.toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <button className="workspace-search" onClick={() => modal.current?.showModal()}><Search size={18} aria-hidden />Find a campus service</button>
    <dialog className="service-dialog" ref={modal} onClose={() => setQuery('')} aria-labelledby="service-search-title">
      <div className="search-head"><h2 id="service-search-title">Find a campus service</h2>
        <button aria-label="Close search" onClick={() => modal.current?.close()}><X size={18} /></button></div>
      <input autoFocus type="search" aria-label="Search campus services" placeholder="Search notes, events, timetable…" value={query} onChange={e => setQuery(e.target.value)} />
      <div className="service-results">{matches.map(([title, href]) => <Link key={href} href={href} onClick={() => modal.current?.close()}>{title}<ArrowUpRight size={16} aria-hidden /></Link>)}</div>
      {!matches.length && <p role="status">No matching campus services.</p>}
    </dialog>
  </>;
}
