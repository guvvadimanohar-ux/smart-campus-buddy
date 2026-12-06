'use server';

import { z } from 'zod';
import { member } from '@/lib/db/session';
import { adminClient } from '@/lib/supabase/admin';
import { revalidatePath } from 'next/cache';
export async function addDocument(_: string, form: FormData) {
  const {
    profile
  } = await member();
  if (!['admin', 'grievance_staff'].includes(profile.role)) return 'Staff access required.';
  const parsed = z.object({
    title: z.string().trim().min(1).max(120),
    version: z.string().trim().min(1).max(40),
    visibility: z.enum(['students', 'staff'])
  }).safeParse(Object.fromEntries(form));
  const file = form.get('file');
  if (!parsed.success || !(file instanceof File) || file.size > 3 * 1024 * 1024 || file.size < 5) return 'Enter a title, version and a PDF of up to 3 MB.';
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.subarray(0, 5).toString() !== '%PDF-') return 'Select a PDF document.';
  const db = adminClient(),
    id = crypto.randomUUID(),
    source = id + '.pdf';
  const {
    error
  } = await db.storage.from('campus-documents').upload(source, bytes, {
    contentType: 'application/pdf'
  });
  if (error) return 'Document storage unavailable.';
  const {
    error: save
  } = await db.from('documents').insert({
    id,
    ...parsed.data,
    source
  });
  if (save) {
    await db.storage.from('campus-documents').remove([source]);
    return 'Could not add this edition. Check that the version is unique.';
  }
  revalidatePath('/manage/documents');
  return 'Document queued for indexing.';
}
