import { classes } from '@/lib/campus/queries';
import { campusDate, weekday, classState } from '@/lib/campus/time';
import { member } from '@/lib/db/session';
import { z } from 'zod';
export default async function Page({
  searchParams
}: {
  searchParams: Promise<{
    date?: string;
  }>;
}) {
  const {
      profile
    } = await member(),
    date = z.iso.date().catch(campusDate()).parse((await searchParams).date),
    slots = await classes(date);
  return <div className="sheet">
    <span className="label">ACADEMIC DESK</span>
    <h1>Class timetable</h1>
    <p>{profile.branch} · Semester {profile.semester} · Section {profile.section}</p>
    <form className="actions">
      <label>Class date<input type="date" name="date" defaultValue={date} /></label>
      <button>View day</button>
    </form>
    <h2>{weekday(date)}</h2>
    <p>Class times are in India Standard Time.</p>
    {slots.length === 0 && <p>No classes are listed for your cohort on this day.</p>}
    {slots.map(s => <article className="row" key={s.start}>
      <strong>{s.start} – {s.end}</strong>
      <div>
        {s.subject}
        <p>{s.room} · {s.faculty} {classState(date, s.start, s.end)}</p>
        {s.link && <a href={s.link}>Join class</a>}
      </div>
    </article>)}
    {profile.role !== 'student' && <a href="/manage">Manage timetable</a>}
  </div>;
}
