import RevisionDeck from './RevisionDeck';
import StudyPlan from './StudyPlan';
import WorkspaceSearch from './WorkspaceSearch';
import Link from 'next/link';
import { Upload, Search, UserRound, MessageCircle, Inbox } from 'lucide-react';
import { member } from '@/lib/db/session';
import { classes, events } from '@/lib/campus/queries';
import { campusDate, weekday, localTime, zone, classState } from '@/lib/campus/time';
import { DeleteResource } from './Upload';
export default async function Overview({
  dashboard = false
}: {
  dashboard?: boolean;
}) {
  const {
    db,
    user,
    profile
  } = await member();
  const [slots, calendar, notes, papers, mine, downloads, announcements] = await Promise.all([classes(), events(), db.from('notes').select('id,title').eq('branch', profile.branch).eq('semester', profile.semester).order('created_at', {
    ascending: false
  }).limit(5), db.from('question_papers').select('id,title').eq('branch', profile.branch).eq('semester', profile.semester).order('created_at', {
    ascending: false
  }).limit(5), db.from('notes').select('id,title,download_count').eq('user_id', user.id).order('created_at', {
    ascending: false
  }).limit(20), db.rpc('my_downloads'), db.from('announcements').select('id,title,body').order('published_at', {
    ascending: false
  }).limit(5)] as const);
  if (notes.error || papers.error || mine.error || downloads.error || announcements.error) throw Error('Unable to load dashboard.');
  const today = campusDate();
  const start = new Date(today + 'T12:00:00+05:30');
  const days = Array.from({ length: 7 }, (_, index) => campusDate(new Date(start.getTime() + index * 86400000)));
  const dateLabel = start.toLocaleDateString('en-IN', { timeZone: zone, weekday: 'long', month: 'long', day: 'numeric' });
  return <div className="sheet overview-sheet workspace studio">
    <nav className="studio-nav" aria-label="Student actions">
      <Link className="primary-shortcut" href="/notes#upload"><Upload aria-hidden />Upload note</Link>
      <Link href="/papers"><Search aria-hidden />Search papers</Link>
      <Link href="/ai-buddy"><MessageCircle aria-hidden />Ask AI Buddy</Link>
      <Link href="/complaints"><Inbox aria-hidden />File a complaint</Link>
      <Link href="/profile"><UserRound aria-hidden />Edit profile</Link>
    </nav>
    <div className="studio-main">
    <div className="campus-cover overview-cover workspace-cover"><div>
    <span className="label">{dateLabel}</span>
    <h1>{dashboard ? 'Your dashboard' : 'Hello, ' + profile.full_name}</h1>
    <p>{profile.branch} · Semester {profile.semester} · Section {profile.section}</p>
    <WorkspaceSearch /></div></div>
    {profile.role !== 'student' && <div className="actions">
      <Link href="/manage">Manage campus listings</Link>
      <Link href="/complaints/admin">Open grievance queue</Link>
    </div>}
    <div className="overview-grid planner-grid"><article className="agenda"><h2>Today’s classes</h2>
    <nav className="week-rail" aria-label="Open timetable by date">{days.map(day =>
      <Link key={day} href={'/timetable?date=' + day} aria-label={'Open timetable for ' + weekday(day) + ', ' + day} aria-current={day === today ? 'date' : undefined}>
        <span>{weekday(day).slice(0, 3)}</span><strong>{Number(day.slice(-2))}</strong>
      </Link>)}</nav>
    {slots.length ? slots.map(s => <p className="schedule-entry" data-current={classState(today,s.start,s.end) === 'In class'} key={s.start}><time>{s.start} – {s.end}</time><strong>{s.subject}</strong> {s.room} {classState(today,s.start,s.end) === 'In class' && <span className="ui-badge">In class</span>}</p>) : <p>No classes listed today.</p>}
    <Link href="/timetable">Open timetable</Link>
    </article><StudyPlan key={`study-plan-${user.id}`} owner={user.id} /><article><h2>Upcoming events</h2>
    {calendar.length ? calendar.slice(0, 4).map(e => <p key={e.id}>{localTime(e.date)} · {e.title}</p>) : <p>No upcoming events published.</p>}
    <Link href="/events">View calendar</Link>
    </article>
    <RevisionDeck key={`revision-deck-${user.id}`} owner={user.id} />
    {[notes, papers].map((r, i) => <article key={i}>
      <h2>{i ? 'Latest papers' : 'Latest notes'}</h2>
      {r.data?.length ? r.data.map(v => <p key={v.id}>
        <a href={'/api/resources/' + v.id + '/download'}>{v.title}</a>
      </p>) : <p>No resources published for this cohort.</p>}
    </article>)}</div>
    {dashboard && <>
      <h2>My uploads</h2>
      <p>{Number(downloads.data)} download links issued across your resources.</p>
      {mine.data?.length ? mine.data.map(v => <div className="row" key={v.id}>
        {v.title}
        <DeleteResource kind="notes" id={v.id} />
      </div>) : <p>You haven’t uploaded any notes.</p>}
    </>}
    <div className="workspace-bulletin"><div><h2>Campus announcements</h2>
    {announcements.data?.length ? announcements.data.map(a => <article key={a.id}>
      <strong>{a.title}</strong>
      <p>{a.body}</p>
    </article>) : <p>No announcements have been published.</p>}
    </div><div><h2>Grievance tracking</h2>
    <p>Use the private token on your receipt to check your report.</p>
    <Link href="/complaints#track">Track a report</Link></div></div>
  </div></div>;
}
