import { member } from '@/lib/db/session';
import { campusDate, weekday } from './time';
import { z } from 'zod';
export const categories = ['Club', 'Academic', 'Hackathon', 'Cultural', 'Placement'] as const;
export const slot = z.object({
  subject: z.string().min(1).max(100),
  start: z.iso.time({
    precision: -1
  }),
  end: z.iso.time({
    precision: -1
  }),
  room: z.string().max(100),
  faculty: z.string().max(100),
  link: z.url({
    protocol: /^https$/
  }).optional()
}).refine(v => v.end > v.start, 'End must follow start');
export const schedule = z.array(slot).max(20).refine(values => values.every((s, i) => i === 0 || s.start >= values[i - 1].end), 'Slots must be ordered without overlap');
export async function classes(date = campusDate()) {
  const {
    db,
    profile
  } = await member();
  const override=await db.from('timetable_overrides').select('schedule_json').eq('branch',profile.branch).eq('semester',profile.semester).eq('section',profile.section??'').eq('class_date',date).maybeSingle();
  if(override.error)throw Error('Unable to read timetable override.');
  if(override.data)return schedule.parse(override.data.schedule_json);
  const {
    data,
    error
  } = await db.from('timetables').select('schedule_json').eq('branch', profile.branch).eq('semester', profile.semester).eq('section', profile.section ?? '').eq('day_of_week', weekday(date)).maybeSingle();
  if (error) throw Error('Unable to read timetable.');
  return schedule.parse(data?.schedule_json ?? []);
}
export async function events(category?: string, from = new Date().toISOString(), to?: string, page = 1) {
  const {
    db
  } = await member();
  let query = db.from('events').select('id,title,date,end_date,location,category,description,organizer,registration_link,published').eq('published', true).gte('date', from);
  if (category) query = query.eq('category', category);
  if (to) query = query.lte('date', to);
  const {
    data,
    error
  } = await query.order('date').order('id').range((page - 1) * 20, page * 20 - 1);
  if (error) throw Error('Unable to read events.');
  return data;
}
