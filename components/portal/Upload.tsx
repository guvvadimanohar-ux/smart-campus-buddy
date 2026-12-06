'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
export function DeleteResource({
  kind,
  id
}: {
  kind: string;
  id: string;
}) {
  const router = useRouter(),
    [msg, set] = useState(''),
    [busy, pending] = useState(false);
  return <>
    <button disabled={busy} onClick={async () => {
      if (!confirm('Delete this resource and its file?')) return;
      pending(true);
      try {
        const r = await fetch('/api/' + kind + '/' + id, {
          method: 'DELETE'
        });
        if (!r.ok) throw Error('Deletion failed. Please retry.');
        router.refresh();
      } catch (e) {
        set((e as Error).message);
      } finally {
        pending(false);
      }
    }}>Delete</button>
    <span role="status">{msg}</span>
  </>;
}
export default function Upload({
  kind
}: {
  kind: 'notes' | 'papers';
}) {
  const router = useRouter(),
    [msg, set] = useState(''),
    [busy, pending] = useState(false),
    retry = useRef('');
  const dialog = useRef<HTMLDialogElement>(null);
  const [dragging, drag] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const percent = /^Uploading (\d+)%$/.exec(msg)?.[1];
  const [preview, setPreview] = useState('');
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);
  useEffect(() => {
    if (window.location.hash === '#upload') dialog.current?.showModal();
  }, []);
  return <>
    <button id="upload" onClick={() => dialog.current?.showModal()}>Upload {kind === 'notes' ? 'a note' : 'a paper'}</button>
    <dialog ref={dialog} aria-label="Upload academic resource">
      <button type="button" onClick={() => dialog.current?.close()}>Close</button>
      <h2>Upload {kind === 'notes' ? 'a note' : 'a paper'}</h2>
      <form onChange={() => {
        retry.current = '';
      }} onSubmit={async e => {
        e.preventDefault();
        const form = e.currentTarget,
          values = Object.fromEntries(new FormData(form)),
          file = values.file as File;
        pending(true);
        try {
          if (!retry.current) {
            set('Preparing upload…');
            const r = await fetch('/api/resources/uploads', {
              method: 'POST',
              body: JSON.stringify({
                ...values,
                semester: Number(values.semester),
                year: values.year ? Number(values.year) : undefined,
                kind,
                size_bytes: file.size,
                original_name: file.name,
                content_type: file.type
              })
            });
            const target = await r.json();
            if (!r.ok) throw Error(target.error);
            set('Uploading file…');
            await new Promise<void>((resolve, reject) => {
              const xhr = new XMLHttpRequest();
              xhr.open('PUT', target.signedUrl);
              xhr.timeout = 120000;
              xhr.setRequestHeader('apikey', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
              xhr.upload.onprogress = event => {
                if (event.lengthComputable) set('Uploading ' + Math.round(event.loaded / event.total * 100) + '%');
              };
              xhr.onload = () => xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(Error('Storage rejected the upload. Retry.'));
              xhr.onerror = xhr.ontimeout = () => reject(Error('Upload interrupted. Retry.'));
              const body = new FormData();
              body.append('cacheControl', '3600');
              body.append('', file);
              xhr.send(body);
            });
            retry.current = target.id;
          }
          set('Verifying file…');
          const end = await fetch('/api/resources/uploads/' + retry.current + '/complete', {
            method: 'POST'
          });
          if (!end.ok) throw Error((await end.json()).error);
          retry.current = '';
          form.reset();
          setPreview('');
          if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            void import('canvas-confetti').then(({
              default: celebrate
            }) => celebrate({
              particleCount: 24,
              spread: 36,
              disableForReducedMotion: true
            })).catch(() => undefined);
          }
          set('Published to the campus collection.');
          router.refresh();
        } catch (err) {
          set(err instanceof Error ? err.message : 'Upload failed. Please retry.');
        } finally {
          pending(false);
        }
      }}>
        <fieldset disabled={busy}>
          <div className="pair">{['title', 'subject', 'branch', 'semester', ...(kind === 'papers' ? ['year'] : [])].map(key => <label key={key}>
              {key[0].toUpperCase() + key.slice(1)}
              <input required name={key} type={['semester', 'year'].includes(key) ? 'number' : 'text'} min={key === 'year' ? 1900 : 1} max={key === 'year' ? 2100 : 8} />
            </label>)}</div>
          {kind === 'papers' && <label>Exam type<select name="exam_type">{['Midterm', 'Endterm', 'Quiz'].map(v => <option key={v}>{v}</option>)}</select></label>}
          <label className="drop-zone" data-over={dragging} onDragOver={e=>{e.preventDefault();drag(true);}} onDragLeave={()=>drag(false)} onDrop={e=>{
            e.preventDefault();drag(false);
            const input=fileInput.current;
            if(busy || !input || e.dataTransfer.files.length!==1)return;
            input.files=e.dataTransfer.files;
            input.dispatchEvent(new Event('change',{bubbles:true}));
          }}>Drop or choose a file (PDF, DOCX, PNG or JPEG, up to 10 MB)<input ref={fileInput} required type="file" name="file" onChange={e => {
              const f = e.target.files?.[0];
              setPreview(f && f.size <= 10485760 && ['image/jpeg', 'image/png'].includes(f.type) ? URL.createObjectURL(f) : '');
            }} accept=".pdf,.docx,.png,.jpg,.jpeg" /></label>
          {preview && <Image alt="Selected image preview" width={160} height={120} style={{
            objectFit: 'contain'
          }} src={preview} unoptimized />}
          <button disabled={busy}>Publish resource</button>
        </fieldset>
        {busy && percent && <svg className="progress-ring" viewBox="0 0 40 40" aria-hidden><circle cx="20" cy="20" r="16" pathLength="100" strokeDasharray={percent+' 100'}/></svg>}
        <p role="status">{msg}</p>
      </form>
    </dialog>
  </>;
}
