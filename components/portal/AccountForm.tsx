'use client';

import { useState, useActionState } from 'react';
import { Badge, Button, Input, Toast } from '@/components/ui/System';
import Link from 'next/link';
import { submitAuth } from '@/app/(auth)/actions';
type Mode = 'signup' | 'login' | 'profile' | 'reset' | 'forgot';
export default function AccountForm({
  mode,
  profile
}: {
  mode: Mode;
  profile?: {
    full_name: string;
    branch: string;
    semester: number;
    section: string;
  };
}) {
  const [message, action, pending] = useActionState(submitAuth.bind(null, mode), '');
  const [visible, show] = useState(false);
  const title = {
    signup: 'Create student account',
    login: 'Log in',
    forgot: 'Request recovery email',
    reset: 'Set a new password',
    profile: 'Edit profile'
  }[mode];
  return <div className="sheet account-sheet">
    <Badge>Campus account</Badge>
    <h1>{title}</h1>
    <form action={action}>
      {(mode === 'profile' || mode === 'signup') && <>
        <label>Full name<Input required name="full_name" autoComplete="name" defaultValue={profile?.full_name} maxLength={100} /></label>
        <div className="pair">
          <label>Branch<Input required name="branch" defaultValue={profile?.branch} maxLength={100} /></label>
          <label>Section<Input required name="section" defaultValue={profile?.section} maxLength={100} /></label>
        </div>
        <label>Semester<Input required name="semester" type="number" min="1" max="8" defaultValue={profile?.semester} /></label>
      </>}
      {['signup', 'login', 'forgot'].includes(mode) && <label>Email address<Input required type="email" name="email" autoComplete="email" /></label>}
      {['signup', 'login', 'reset'].includes(mode) && <>
        <label>Password<Input required type={visible ? 'text' : 'password'} name="password" minLength={mode === 'login' ? 1 : 10} maxLength={128} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></label>
        <label className="check"><Input type="checkbox" checked={visible} onChange={e => show(e.target.checked)} />Show password</label>
      </>}
      {mode === 'signup' && <label className="check"><Input required type="checkbox" name="consent" />I agree to use these details to create my campus profile.</label>}
      <Button disabled={pending}>{pending ? 'Saving…' : mode === 'profile' ? 'Save profile' : title}</Button>
      <Toast>{message}</Toast>
    </form>
    <div className="actions">{mode === 'login' ? <>
        <Link href="/forgot">Forgot password?</Link>
        <Link href="/signup">Create an account</Link>
      </> : <Link href={mode === 'profile' ? '/dashboard' : '/login'}>{mode === 'profile' ? 'Back to dashboard' : 'Return to login'}</Link>}</div>
  </div>;
}
