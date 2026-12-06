'use server';

import { z } from 'zod';
import { redirect } from 'next/navigation';
import { registration, cohort } from '@/lib/validation/forms';
import { createClient } from '@/lib/supabase/server';
import { configured } from '@/lib/supabase/config';
import { member } from '@/lib/db/session';
function emailError(error: { status?: number; code?: string; message: string }) {
  if (error.code === 'over_email_send_rate_limit') {
    return 'The email sending limit has been reached. Check your inbox and spam folder for the latest email. If you still need a new link, try again later. If you know your password, return to login.';
  }
  return error.status === 429 ? 'Too many requests. Please wait before trying again.' : error.message;
}

export async function submitAuth(mode: string, _state: string, form: FormData) {
  if (!configured()) return 'Campus sign-in is unavailable. Contact your campus administrator.';
  const db = await createClient();
  const values = Object.fromEntries(form);
  const email = String(values.email ?? '').trim().toLowerCase();
  const password = String(values.password ?? '');
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (mode === 'profile') {
    const {
      user
    } = await member();
    const result = cohort.safeParse(values);
    if (!result.success) return 'Enter your name, branch, section and a semester from 1 to 8.';
    const {
      error
    } = await db.from('profiles').update(result.data).eq('id', user.id);
    return error ? 'Your changes could not be saved.' : 'Profile saved.';
  }
  if (mode === 'reset') {
    if (!(await db.auth.getUser()).data.user) return 'Open your password recovery link again.';
    if (password.length < 10 || password.length > 128) return 'Use 10 to 128 characters.';
    const {
      error
    } = await db.auth.updateUser({
      password
    });
    return error ? error.message : 'Password updated.';
  }
  if (!z.email().safeParse(email).success) return 'Enter a valid email address.';
  if (mode === 'signup') {
    const result = registration.safeParse({
      ...values,
      email
    });
    if (!result.success) return 'Check the profile fields, enter a password of at least 10 characters and confirm consent.';
    if (!site) return 'Campus email confirmation is not configured.';
    const {
      data, error
    } = await db.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: site + '/auth/confirm',
        data: cohort.parse(values)
      }
    });
    if (error) return emailError(error);
    if(data.session){
      await db.auth.signOut({scope:'local'});
      return 'Ask the campus administrator to enable email confirmation before registering.';
    }
    return 'Check your inbox to confirm your email, then log in.';
  }
  if (mode === 'forgot') {
    if (!site) return 'Campus password recovery is not configured.';
    const {
      error
    } = await db.auth.resetPasswordForEmail(email, {
      redirectTo: site + '/auth/confirm?flow=recovery'
    });
    return error ? emailError(error) : 'If your account exists, check your email for a recovery link.';
  }
  const {
    data,
    error
  } = await db.auth.signInWithPassword({
    email,
    password
  });
  if (error) return error.message;
  if (!data.user.email_confirmed_at) {
    await db.auth.signOut();
    return 'Confirm your email before signing in.';
  }
  const {
    data: profile
  } = await db.from('profiles').select('role').eq('id', data.user.id).single();
  redirect(profile?.role === 'grievance_staff' || profile?.role === 'admin' ? '/complaints/admin' : '/home');
}
export async function logout() {
  const db = await createClient();
  const {
    error
  } = await db.auth.signOut();
  if (error) throw new Error('Sign-out failed. Please retry.');
  redirect('/');
}
