import EventCalendar from '@/components/ui/EventCalendar';
import { EmptyState } from '@/components/ui/System';
import { events, categories } from '@/lib/campus/queries';
import { localTime } from '@/lib/campus/time';
import { member } from '@/lib/db/session';
import Link from 'next/link';
export default async function Page({
  searchParams
}: {
  searchParams: Promise<{
    category?: string;
    page?: string;
  }>;
}) {
  const {
      profile
    } = await member(),
    p = await searchParams,
    page = Math.max(1, parseInt(p.page ?? '1') || 1),
    rows = await events(p.category, undefined, undefined, page);
  return <div className="sheet">
    <span className="label">CAMPUS CALENDAR</span>
    <h1>Upcoming events</h1>
    <form className="actions">
      <label>Category<select name="category" defaultValue={p.category}>
          <option value="">All categories</option>
          {categories.map(c => <option key={c}>{c}</option>)}
        </select></label>
      <button>Filter events</button>
    </form>
    {rows.length ? <EventCalendar events={rows.map(({id,title,date})=>({id,title,date}))} /> : <EmptyState>No upcoming events match this selection.</EmptyState>}
    {rows.map(e => <article className="event-panel" id={'event-'+e.id} key={e.id}>
      <h2>{e.title}</h2>
      <strong>{localTime(e.date)} IST · {e.location}</strong>
      <details><summary>Event details</summary><p>{e.description}</p></details>
      <p>{e.category} · {e.organizer}</p>
      <div className="actions">
        <a href={'/api/events/' + e.id + '/calendar'}>Add to calendar</a>
        {e.registration_link && <a href={e.registration_link}>Register</a>}
      </div>
    </article>)}
    <div className="actions">{page > 1 && <Link href={'?' + new URLSearchParams({
        category: p.category ?? '',
        page: String(page - 1)
      })}>Previous</Link>}{rows.length === 20 && <Link href={'?' + new URLSearchParams({
        category: p.category ?? '',
        page: String(page + 1)
      })}>Next</Link>}{profile.role !== 'student' && <Link href="/manage">Manage campus listings</Link>}</div>
  </div>;
}
