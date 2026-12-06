import { notFound } from 'next/navigation';
import Link from 'next/link';
import { member } from '@/lib/db/session';
import ManageForm from '@/components/portal/ManageForm';
export default async function Page({
  searchParams
}: {
  searchParams: Promise<{
    page?: string;
  }>;
}) {
  const {
    db,
    profile
  } = await member();
  if (profile.role === 'student') notFound();
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const {
    data,
    error
  } = await db.from('events').select('*').order('date', {
    ascending: false
  }).range((page - 1) * 20, page * 20 - 1);
  if (error) throw Error('Event administration unavailable.');
  return <div className="sheet">
    <h1>Campus administration</h1>
    <Link href="/manage/documents">Approved documents</Link>
    <h2>Create event</h2>
    <ManageForm kind="event" />
    <h2>Edit events</h2>
    {!data.length && <p>No events on this page.</p>}
    {data.map(e => <details key={e.id}>
      <summary>{e.title} · {e.published ? 'Published' : 'Draft'}</summary>
      <ManageForm kind="event" entry={e} />
      <ManageForm kind="delete" entry={e} />
    </details>)}
    <div className="actions">{page > 1 && <Link href={'?page=' + (page - 1)}>Previous</Link>}{data.length === 20 && <Link href={'?page=' + (page + 1)}>Next</Link>}</div>
    {<>
      <h2>Set cohort timetable</h2>
      <ManageForm kind="timetable" />
    </>}
  </div>;
}
