'use client';

import { useActionState } from 'react';
import { addDocument } from '@/app/manage/documents/actions';
export default function DocumentForm() {
  const [msg, action, busy] = useActionState(addDocument, '');
  return <form action={action}>
    <label>Document title<input name="title" required /></label>
    <label>Edition or version<input name="version" required /></label>
    <label>Audience<select name="visibility">
        <option value="students">Campus members</option>
        <option value="staff">Staff only</option>
      </select></label>
    <label>Approved PDF (up to 3 MB)<input type="file" accept=".pdf" name="file" required /></label>
    <button disabled={busy}>Index document</button>
    <p role="status">{msg}</p>
  </form>;
}
