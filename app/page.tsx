import HeroVisual from '@/components/ui/HeroVisual';
import { Reveal, Tilt, Count } from '@/components/ui/Reveal';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { viewer } from '@/lib/db/session';
import { configured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';
const sections = [['Notes', 'Lecture notes and revision sheets', 'notes'], ['Question papers', 'Past exams by subject and year', 'papers'], ['Timetable', 'Your weekly class schedule', 'timetable'], ['Campus events', 'Dates, venues and calendars', 'events'], ['AI Buddy', 'Ask about campus resources', 'ai-buddy'], ['Grievance desk', 'File a report or check its status', 'complaints']];
export default async function Landing() {
  const user = await viewer();
  const stats = configured() ? await (await createClient()).rpc('campus_counts') : null;
  return <div className="rail">
    <section className="hero campus-cover glass-hero">
      <div>
        <span className="label">STUDENT PORTAL</span>
        <h1>Your campus,<br />in one place.</h1>
        <p>Find the notes you need, check your next class, and keep up with what’s happening on campus.</p>
        <Link className="button" href={user ? '/dashboard' : '/signup'}>
          {user ? 'Go to dashboard' : 'Create student account'}
          <ArrowUpRight size={18} />
        </Link>
        {!user && <Link className="hero-login" href="/login">Log in</Link>}
      </div>
      <HeroVisual />
    </section>
    <Reveal><section id="directory">
      <span className="label">SERVICES</span>
      <h2>Campus directory</h2>
      <div className="directory">{sections.map(([title, desc, path]) => <Tilt key={path}><Link href={'/' + path}>
          <div>
            <strong>{title}</strong>
            <p>{desc}</p>
          </div>
          <ArrowUpRight />
        </Link></Tilt>)}</div>
    </section>
    </Reveal><section className="split">
      <div>
        <h2>Start your term</h2>
        <ol>
          <li>Choose your cohort and enter your email address.</li>
          <li>Confirm your email and log in.</li>
          <li>Open your dashboard for classes and resources.</li>
        </ol>
      </div>
      <div>
        <h2>In the collection</h2>
        {stats?.data && !stats.error ? <p><Count value={Number(stats.data.notes)} /> notes · <Count value={Number(stats.data.papers)} /> papers · <Count value={Number(stats.data.events)} /> events</p> : <p>Collection counts are currently unavailable.</p>}
      </div>
    </section>
    <section>
      <h2>Student questions</h2>
      <details>
        <summary>Which email should I use?</summary>
        <p>Use your personal or college email and follow the confirmation link.</p>
      </details>
      <details>
        <summary>How do I follow up on a grievance?</summary>
        <p>Keep the tracking token from your receipt. Enter it at the grievance desk to view public updates.</p>
      </details>
    </section>
  </div>;
}
