import { notFound } from 'next/navigation';
import { member } from '@/lib/db/session';
import DeskUpdate from '@/components/portal/DeskUpdate';
import Link from 'next/link';
export default async function Page({
  searchParams
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    page?: string;
  }>;
}) {
  const {
    db,
    profile
  } = await member();
  if (!['admin', 'grievance_staff'].includes(profile.role)) notFound();
  const p = await searchParams,
    page = Math.max(1, Number(p.page) || 1);
  let query = db.from('complaints').select('id,ticket,title,description,status,urgent,complaint_updates(status,internal_note,public_message)').order('urgent', {
    ascending: false
  }).order('created_at', {
    ascending: false
  }).range((page - 1) * 20, page * 20 - 1);
  if (p.q) query = query.ilike('title', '%' + p.q.slice(0, 100) + '%');
  if (p.status) query = query.eq('status', p.status);
  const {
    data,
    error
  } = await query;
  if (error) throw Error('Queue unavailable.');
  return <div className="sheet">
    <h1>Grievance queue</h1>
    <form className="pair">
      <label>Search titles<input name="q" defaultValue={p.q} /></label>
      <label>Status<select name="status" defaultValue={p.status}>
          <option value="">All</option>
          {['Pending', 'Under Review', 'Resolved'].map(s => <option key={s}>{s}</option>)}
        </select></label>
      <button>Filter queue</button>
    </form>
    {!data.length && <p>No reports match.</p>}
    {data.map(r => <article key={r.id}>
      <h2>{r.title}</h2>
      <p>GRV-{String(r.ticket).padStart(4, '0')} · {r.status} {r.urgent ? '· Urgent' : ''}</p>
      <p>{r.description}</p>
      {r.complaint_updates.map((u, i) => <p key={i}>{u.status} · {u.public_message} · Staff note: {u.internal_note}</p>)}
      {(r.status !== 'Resolved' || profile.role === 'admin') && <DeskUpdate id={r.id} status={r.status === 'Under Review' ? 'Resolved' : 'Under Review'} />}
    </article>)}
    <div className="actions">{[...(page > 1 ? [page - 1] : []), ...(data.length === 20 ? [page + 1] : [])].map(n => <Link key={n} href={'?' + new URLSearchParams({
        ...p,
        page: String(n)
      })}>Page {n}</Link>)}</div>
  </div>;
}
