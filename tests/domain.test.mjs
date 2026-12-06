import { test } from 'node:test';
import assert from 'node:assert/strict';
import {registration} from '../lib/validation/forms.ts';
import {matchesType,upload} from '../lib/resources/files.ts';
import {campusDate,weekday,calendar,classState} from '../lib/campus/time.ts';
test('signup requires consent and valid semester', () => {
  const v = {
    full_name: 'Student',
    branch: 'CSE',
    semester: '8',
    section: 'A',
    email: 's@campus.edu',
    password: '0123456789',
    consent: 'on'
  };
  for(const email of ["student@gmail.com","student@outlook.com","s@campus.edu"])assert.ok(registration.safeParse({...v,email}).success);
  assert.ok(!registration.safeParse({...v,email:"invalid"}).success);
  for (const override of [{
    consent: ''
  }, {
    semester: 9
  }, {
    section: ''
  }, {
    password: 'short'
  }]) assert.ok(!registration.safeParse({
    ...v,
    ...override
  }).success);
});
test('file declarations, size and paper metadata', () => {
  const v = {
    title: 'Test',
    subject: 'Math',
    branch: 'CSE',
    semester: 2,
    kind: 'papers',
    size_bytes: 100,
    content_type: 'application/pdf',
    original_name: 'exam.pdf'
  };
  assert.ok(!upload.safeParse(v).success);
  assert.ok(upload.safeParse({
    ...v,
    year: 2026,
    exam_type: 'Midterm'
  }).success);
  assert.ok(!upload.safeParse({
    ...v,
    kind: 'notes',
    size_bytes: 10485761
  }).success);
  assert.ok(!matchesType(Buffer.from('x.pdf'), 'application/pdf'));
  assert.ok(!matchesType(Buffer.from('PK word/document.xml [Content_Types].xml'), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'));
});
test('cohort day crosses midnight in India', () => {
  assert.equal(campusDate(new Date('2026-12-05T18:30:00Z')), '2026-12-06');
  assert.equal(weekday('2026-12-06'), 'Sunday');
});
test('calendar preserves time, escapes text and folds long UTF-8 lines', () => {
  const text = calendar({
    id: 'event',
    title: 'A, B; C',
    location: 'Hall',
    description: 'క'.repeat(100),
    date: '2026-12-05T09:30:00+05:30',
    end_date: null
  });
  assert.match(text, /DTSTART:20261205T040000Z/);
  assert.ok(text.includes('SUMMARY:A\\, B\\; C'));
  assert.ok(text.split('\r\n').every(line => Buffer.byteLength(line) <= 75));
});
test('class boundaries are half open in campus time', () => {

  assert.equal(classState('2026-12-05', '09:00', '10:00', new Date('2026-12-05T03:30Z')), 'In class');
  assert.equal(classState('2026-12-05', '09:00', '10:00', new Date('2026-12-05T04:30Z')), 'Finished');
});
