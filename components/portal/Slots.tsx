'use client';

import { useState } from 'react';
type Slot = {
  key: number;
  subject: string;
  start: string;
  end: string;
  room: string;
  faculty: string;
  link: string;
};
export default function Slots() {
  const [slots, setSlots] = useState<Slot[]>([]);
  return <fieldset>
    <legend>Classes in chronological order</legend>
    <p>Leave the day empty for a holiday.</p>
    {slots.map(slot => <div key={slot.key} className="panel">
      <div className="pair">
 {(['subject', 'start', 'end', 'room', 'faculty', 'link'] as const).map(field => <label key={field}>
          {field === 'link' ? 'Class link (optional)' : field}
          <input required={field !== 'link'} type={field === 'link' ? 'url' : field === 'start' || field === 'end' ? 'time' : 'text'} value={slot[field]} onChange={e => setSlots(items => items.map(i => i.key === slot.key ? {
            ...i,
            [field]: e.target.value
          } : i))} />
        </label>)}</div>
      <button type="button" onClick={() => setSlots(items => items.filter(i => i.key !== slot.key))}>Remove class</button>
    </div>)}
    <input type="hidden" name="slots" value={JSON.stringify(slots.map(s => ({
      subject: s.subject,
      start: s.start,
      end: s.end,
      room: s.room,
      faculty: s.faculty,
      ...(s.link ? {
        link: s.link
      } : {})
    })))} />
    <button type="button" disabled={slots.length >= 20} onClick={() => setSlots(items => [...items, {
      key: (items.at(-1)?.key ?? 0) + 1,
      subject: '',
      room: '',
      faculty: '',
      start: '',
      end: '',
      link: ''
    }])}>Add class</button>
  </fieldset>;
}
