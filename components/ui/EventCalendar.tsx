'use client';

import { useMemo, useState } from 'react';
import { campusDate } from '@/lib/campus/time';

type Entry = { id: string; title: string; date: string };

export default function EventCalendar({ events }: { events: Entry[] }) {
  const [selected, select] = useState('');
  const [month, change] = useState(() =>
    campusDate(new Date(events[0].date)).slice(0, 7)
  );
  const byDay = useMemo(() => {
    const groups = new Map<string, Entry[]>();
    for (const event of events) {
      const day = campusDate(new Date(event.date));
      const group = groups.get(day);
      if (group) group.push(event);
      else groups.set(day, [event]);
    }
    return groups;
  }, [events]);

  const first = new Date(month + '-01T12:00:00Z');
  const count = new Date(Date.UTC(
    first.getUTCFullYear(), first.getUTCMonth() + 1, 0
  )).getUTCDate();

  function offset(delta: number) {
    const next = new Date(first);
    next.setUTCMonth(next.getUTCMonth() + delta);
    change(next.toISOString().slice(0, 7));
    select('');
  }

  return <div className="event-calendar">
    <div className="calendar-head">
      <button aria-label="Previous month" onClick={() => offset(-1)}>‹</button>
      <strong>{first.toLocaleDateString('en-IN', {
        month: 'long', year: 'numeric', timeZone: 'UTC'
      })}</strong>
      <button aria-label="Next month" onClick={() => offset(1)}>›</button>
    </div>
    <div className="month-grid">
      {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => <span key={d}>{d}</span>)}
      {Array.from({ length: first.getUTCDay() }, (_, i) => <i key={'gap' + i} />)}
      {Array.from({ length: count }, (_, i) => {
        const day = month + '-' + String(i + 1).padStart(2, '0');
        const matches = byDay.get(day);
        if (!matches) return <span key={day}>{i + 1}</span>;
        return <button
          key={day}
          aria-label={day + ', ' + matches.length + ' events on this page'}
          aria-pressed={selected === day}
          onClick={() => select(day)}
        >{i + 1}</button>;
      })}
    </div>
    {selected && <ul aria-live="polite">
      {byDay.get(selected)?.map(e =>
        <li key={e.id}><a href={'#event-' + e.id}>{e.title}</a></li>
      )}
    </ul>}
    <small>Calendar shows the events on this results page.</small>
  </div>;
}
