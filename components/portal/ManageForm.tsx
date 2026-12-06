'use client';

import { useActionState } from 'react';
import Slots from './Slots';
import { manage } from '@/app/manage/actions';
type Entry = {
  id: string;
  title: string;
  organizer: string;
  location: string;
  category: string;
  description: string;
  date: string;
  end_date: string;
  registration_link: string;
  published: boolean;
};
const local = (t: string) => t ? new Date(new Date(t).getTime() + 19800000).toISOString().slice(0, 16) : '';
export default function ManageForm({
  kind,
  entry
}: {
  kind: 'event' | 'timetable' | 'delete';
  entry?: Entry;
}) {
  const [msg, action, pending] = useActionState(manage, '');
  return <form action={action} onSubmit={e => {
    if (kind === 'delete' && !confirm('Permanently delete this event?')) e.preventDefault();
  }}>
    <input type="hidden" name="kind" value={kind} />
    {entry && <input type="hidden" name="id" value={entry.id} />}
    {kind === 'event' && <>
      <div className="pair">
        {(['title', 'organizer', 'location'] as const).map(k => <label key={k}>
          {k}
          <input required name={k} defaultValue={entry?.[k]} />
        </label>)}
        <label>Category<select name="category" defaultValue={entry?.category}>{['Club', 'Academic', 'Hackathon', 'Cultural', 'Placement'].map(c => <option key={c}>{c}</option>)}</select></label>
        {(['date', 'end_date'] as const).map(k => <label key={k}>{k === 'date' ? 'Start' : 'End'} (IST)<input required type="datetime-local" name={k} defaultValue={local(entry?.[k] ?? '')} /></label>)}
      </div>
      <label>Description<textarea required name="description" defaultValue={entry?.description} /></label>
      <label>Registration URL (optional)<input type="url" name="registration_link" defaultValue={entry?.registration_link ?? ''} /></label>
      <label className="check"><input type="checkbox" name="published" defaultChecked={entry?.published} />Publish to campus calendar</label>
    </>}
    {kind === 'timetable' && <>
      <div className="pair">
        {['branch', 'semester', 'section'].map(k => <label key={k}>
          {k}
          <input name={k} required />
        </label>)}
        <label>Day<select name="day_of_week">{['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(c => <option key={c}>{c}</option>)}</select></label>
      </div>
      <label>One-day override (optional)<input type="date" name="class_date"/></label>
      <Slots/>
    </>}
    <button disabled={pending}>{pending ? 'Saving…' : kind === 'delete' ? 'Delete event' : kind === 'event' ? 'Save event' : 'Save class schedule'}</button>
    <p role="status">{msg}</p>
  </form>;
}
