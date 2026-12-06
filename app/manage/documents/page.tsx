import { notFound } from 'next/navigation';
import { member } from '@/lib/db/session';
import DocumentForm from '@/components/portal/DocumentForm';
export default async function Page() {
  const {
    db,
    profile
  } = await member();
  if (profile.role === 'student') notFound();
  const {
    data,
    error
  } = await db.from('documents').select('title,version,state,active').order('created_at', {
    ascending: false
  }).limit(50);
  if (error) throw Error('Document catalog unavailable.');
  return <div className="sheet">
    <h1>Approved documents</h1>
    <p>New editions replace older editions with the same title after indexing finishes.</p>
    <DocumentForm />
    <h2>Recent editions</h2>
    {data.length ? data.map(d => <p key={d.title + d.version}>{d.title} · {d.version} · {d.active ? 'Current' : d.state}</p>) : <p>No documents submitted.</p>}
  </div>;
}
