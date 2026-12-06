import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
export const filters = z.object({
  q: z.string().trim().max(100).optional(),
  branch: z.string().max(100).optional(),
  semester: z.coerce.number().int().min(1).max(8).optional(),
  year: z.coerce.number().int().min(1900).max(2100).optional(),
  exam_type: z.enum(['Midterm', 'Endterm', 'Quiz']).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1)
});
export const tables = {
  notes: 'notes',
  papers: 'question_papers'
} as const;
const resourceRow=z.object({id:z.uuid(), title:z.string(), subject:z.string(), branch:z.string(), semester:z.number(), uploader:z.string().nullable(), user_id:z.uuid().nullable(), download_count:z.number(), created_at:z.string(), year:z.number().optional(), exam_type:z.string().optional()});
function mapResource(value:unknown){
  const row=resourceRow.parse(value);
  return {id:row.id,title:row.title,subject:row.subject,branch:row.branch,semester:row.semester,uploader:row.uploader,ownerId:row.user_id,downloadCount:row.download_count,createdAt:row.created_at,year:row.year,examType:row.exam_type};
}
export async function listResources(kind: keyof typeof tables, f: z.infer<typeof filters>) {
  const db = await createClient();
  let query = db.from(tables[kind]).select('id,title,subject,branch,semester,uploader,user_id,download_count,created_at' + (kind === 'papers' ? ',year,exam_type' : ''), {
    count: 'exact'
  }).not('object_path', 'is', null);
  for (const key of ['branch', 'semester', 'year', 'exam_type'] as const) {
    if (f[key] && (kind === 'papers' || !['year', 'exam_type'].includes(key))) query = query.eq(key, f[key]);
  }
  const term = f.q?.replace(/[^\p{L}\p{N} -]/gu, ' ').trim();
  if (term) query = query.or(['title', 'subject', 'uploader'].map(key => key + '.ilike.%' + term + '%').join(','));
  const {
    data,
    count,
    error
  } = await query.order('created_at', {
    ascending: false
  }).order('id').range((f.page - 1) * 12, f.page * 12 - 1);
  if (error) throw new Error('The collection could not be loaded.');
  return {
    items: (data ?? []).map(mapResource),
    total: count ?? 0,
    page: f.page
  };
}
