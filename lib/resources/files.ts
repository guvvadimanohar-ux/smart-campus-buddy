import { isWordDocument } from './docx.ts';
import { z } from 'zod';
import { resource } from '../validation/forms.ts';
export const media = {
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'image/png': 'png',
  'image/jpeg': 'jpg'
} as const;
export const upload = resource.extend({
  kind: z.enum(['notes', 'papers']),
  original_name: z.string().trim().min(1).max(180),
  size_bytes: z.number().int().min(1).max(10485760),
  content_type: z.enum(Object.keys(media) as [keyof typeof media, ...(keyof typeof media)[]]),
  year: z.number().int().min(1900).max(2100).optional(),
  exam_type: z.enum(['Midterm', 'Endterm', 'Quiz']).optional()
}).refine(v => v.kind === 'notes' || Boolean(v.year && v.exam_type), 'Papers require year and exam type');
export function matchesType(bytes: Buffer, type: keyof typeof media) {
  switch (media[type]) {
    case 'pdf':
      return bytes.subarray(0, 5).toString() === '%PDF-';
    case 'jpg':
      return bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]));
    case 'png':
      return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    case 'docx':
      return isWordDocument(bytes);
  }
}
