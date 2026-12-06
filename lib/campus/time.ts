export const zone = 'Asia/Kolkata';
export function campusDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
}
export function weekday(date: string) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    weekday: 'long'
  }).format(new Date(date + 'T12:00:00+05:30'));
}
export function localTime(date: string) {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: zone,
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(new Date(date));
}
export function calendar(event: {
  id: string;
  title: string;
  date: string;
  end_date: string | null;
  location: string;
  description: string;
}) {
  const stamp = (s: string) => new Date(s).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const escape = (s: string) => s.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/[,;]/g, '\\$&');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SmartCampus Buddy//Events//EN', 'BEGIN:VEVENT', 'UID:' + event.id + '@smartcampus', 'DTSTAMP:' + stamp(new Date().toISOString()), 'DTSTART:' + stamp(event.date), ...(event.end_date ? ['DTEND:' + stamp(event.end_date)] : []), 'SUMMARY:' + escape(event.title), 'LOCATION:' + escape(event.location), 'DESCRIPTION:' + escape(event.description), 'END:VEVENT', 'END:VCALENDAR'];
  return lines.map(line => {
    let out = '',
      width = 0;
    for (const char of line) {
      const size = Buffer.byteLength(char);
      if (width + size > 75) {
        out += '\r\n ';
        width = 1;
      }
      out += char;
      width += size;
    }
    return out;
  }).join('\r\n') + '\r\n';
}
export function classState(date: string, start: string, end: string, now = new Date()) {
  if (date !== campusDate(now)) return null;
  const time = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).format(now);
  return time < start ? 'Upcoming' : time < end ? 'In class' : 'Finished';
}
