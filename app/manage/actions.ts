'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { member } from '@/lib/db/session';
import { shortText } from '@/lib/validation/forms';
import { categories, schedule } from '@/lib/campus/queries';
const day = z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']);
const event = z.object({
  title: shortText,
  organizer: shortText,
  location: shortText,
  category: z.enum(categories),
  description: z.string().trim().min(1).max(4000),
  registration_link: z.union([z.literal(''), z.url({
    protocol: /^https$/
  })]),
  date: z.iso.datetime({
    local: true
  }).transform(t => new Date(t + '+05:30').toISOString()),
  end_date: z.iso.datetime({
    local: true
  }).transform(t => new Date(t + '+05:30').toISOString()),
  published: z.boolean()
}).refine(e => e.end_date > e.date);
export async function manage(_state: string, f: FormData) {
  const {
    db,
    profile
  } = await member();
  if (!['admin', 'grievance_staff'].includes(profile.role)) return 'Staff access required.';
  const kind = f.get('kind'),
    raw = Object.fromEntries(f),
    id = raw.id ? z.uuid().safeParse(raw.id) : null;
  if (id && !id.success) return 'Invalid record ID.';
  if (kind === 'timetable') {
    const values = z.object({
      branch: shortText,
      semester: z.coerce.number().int().min(1).max(8),
      section: shortText,
      day_of_week: day
    }).safeParse(raw);
    let slots;
    try {
      slots = schedule.safeParse(JSON.parse(String(raw.slots)));
    } catch {
      return 'Enter a valid list of class slots.';
    }
    if (!values.success || !slots.success) return 'Check the cohort and ordered class slots.';
    const {
      branch,
      semester,
      section
    } = values.data;
    const base = {
      branch,
      semester,
      section,
      schedule_json: slots.data
    };
    const date = z.iso.date().optional().safeParse(raw.class_date || undefined);
    if (!date.success) return 'Choose a valid override date.';
    const {
      error
    } = date.data ? await db.from('timetable_overrides').upsert({
      ...base,
      class_date: date.data
    }, {
      onConflict: 'branch,semester,section,class_date'
    }) : await db.from('timetables').upsert({
      ...base,
      day_of_week: values.data.day_of_week
    }, {
      onConflict: 'branch,semester,section,day_of_week'
    });
    if (error) return 'The timetable could not be saved.';
  } else if (kind === 'delete' && id?.success) {
    const {
      error
    } = await db.from('events').delete().eq('id', id.data);
    if (error) return 'The event could not be deleted.';
  } else if (kind === 'event') {
    const parsed = event.safeParse({
      ...raw,
      published: raw.published === 'on'
    });
    if (!parsed.success) return 'Check event details, registration URL and start/end times.';
    const {
      error
    } = await (id?.success ? db.from('events').update(parsed.data).eq('id', id.data) : db.from('events').insert(parsed.data));
    if (error) return 'Event could not be saved.';
  } else return 'Invalid action.';
  for (const path of ['/events', '/timetable', '/home', '/manage', '/dashboard']) revalidatePath(path);
  return 'Changes saved.';
}
