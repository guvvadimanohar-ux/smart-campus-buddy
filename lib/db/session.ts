import { cache } from 'react';
import { redirect } from 'next/navigation';
import { configured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';

export const viewer = cache(async () => {
  if (!configured()) return null;
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  return user?.email_confirmed_at ? user : null;
});

export const member = cache(async () => {
  const user = await viewer();
  if (!user) redirect('/login');

  const db = await createClient();
  const { data: profile, error } = await db
    .from('profiles')
    .select('full_name,branch,section,semester,role')
    .eq('id', user.id)
    .single();

  if (error) throw new Error('Your campus profile could not be loaded.');
  return { user, db, profile };
});
