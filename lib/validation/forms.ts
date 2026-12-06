import { z } from 'zod';
export const shortText = z.string().trim().min(1).max(100);
export const cohort = z.object({
  full_name: shortText,
  branch: shortText,
  semester: z.coerce.number().int().min(1).max(8),
  section: shortText
});
export const registration = cohort.extend({
  email: z.email().max(254),
  password: z.string().min(10).max(128),
  consent: z.literal('on')
});
export const resource = z.object({
  title: shortText,
  subject: shortText,
  branch: shortText,
  semester: cohort.shape.semester
});
export const complaint = z.object({
  title: shortText,
  description: z.string().trim().min(10).max(4000),
  category: z.enum(['Faculty', 'Infrastructure', 'Harassment', 'Academics', 'Hostel', 'Other']),
  urgent: z.boolean()
});
