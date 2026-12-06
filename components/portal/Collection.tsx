import { Card, EmptyState } from '@/components/ui/System';
import { Tilt } from '@/components/ui/Reveal';
import Link from 'next/link';
import { member } from '@/lib/db/session';
import { filters, listResources } from '@/lib/db/resources';
import Upload, { DeleteResource } from './Upload';
export default async function Collection({
  kind,
  params
}: {
  kind: 'notes' | 'papers';
  params: Record<string, string>;
}) {
  const {
    user,
    profile
  } = await member();
  const search = Object.fromEntries(Object.entries(params).filter(([, v]) => typeof v === 'string' && v));
  const parsed = filters.safeParse(search);
  const result = parsed.success ? await listResources(kind, parsed.data) : null;
  const pageLink = (page: number) => '?' + new URLSearchParams({
    ...search,
    page: String(page)
  }).toString();
  return <div className="sheet">
    <span className="label">ACADEMIC DESK</span>
    <h1>{kind === 'notes' ? 'Lecture notes' : 'Question papers'}</h1>
    <Upload kind={kind} />
    <h2>Browse collection</h2>
    <form className="pair">
      {['q', 'branch', 'semester', ...(kind === 'papers' ? ['year', 'exam_type'] : [])].map(key => <label key={key}>
        {({
          q: 'Title, subject or uploader',
          branch: 'Branch',
          semester: 'Semester',
          year: 'Year',
          exam_type: 'Exam type'
        } as Record<string, string>)[key]}
        <input defaultValue={search[key]} name={key} />
      </label>)}
      <button>Search collection</button>
    </form>
    {!result ? <p>Check the semester, year and exam type filters.</p> : <>
      {result.items.length === 0 && <EmptyState>No matching resources. Adjust the filters or upload a file.</EmptyState>}
      {result.items.map(r => <Tilt key={r.id}><Card className="row resource-card">
        <div>
          <strong>{r.title}</strong>
          <p>{r.subject} · {r.branch} · Semester {r.semester}{r.year&&' · '+r.year}{r.examType&&' · '+r.examType}</p>
          <a href={'/api/resources/' + r.id + '/download'}>Download file</a>
        </div>
        {(user.id === r.ownerId || profile.role === 'admin') && <DeleteResource id={r.id} kind={kind} />}
      </Card></Tilt>)}
      <nav className="actions">{result.page > 1 && <Link href={pageLink(result.page - 1)}>Previous</Link>}{result.total > result.page * 12 && <Link href={pageLink(result.page + 1)}>Next</Link>}</nav>
    </>}
  </div>;
}
