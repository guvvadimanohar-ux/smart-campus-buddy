import { viewer } from '@/lib/db/session';
import { adminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { media, matchesType, upload } from './files';
import { filters, listResources, tables } from '@/lib/db/resources';
import { z } from 'zod';
import {failure} from '@/lib/http/response';
import {rateLimit} from '@/lib/http/rate-limit';
const bucket = 'campus-resources';
export async function start(req: Request) {
  const user = await viewer();
  if (!user) return failure('Sign in before uploading.', 401);
  const result = upload.safeParse(await req.json().catch(() => null));
  if (!result.success) return failure('Check the file, size and academic fields.', 400);
  const limited=await rateLimit('upload:'+user.id,12);
  if(limited)return limited;
  const meta = result.data,
    id = crypto.randomUUID(),
    path = [meta.kind, user.id, id + '.' + media[meta.content_type]].join('/');
  const db = adminClient();
  const {
    error
  } = await db.from('upload_sessions').insert({
    id,
    owner: user.id,
    kind: meta.kind,
    object_path: path,
    metadata: meta
  });
  if (error) return failure('Unable to start upload.', 503);
  const {
    data,
    error: signError
  } = await db.storage.from(bucket).createSignedUploadUrl(path);
  return signError ? failure('Upload target unavailable.', 503) : Response.json({
    id,
    path,
    token: data.token,
    signedUrl: data.signedUrl
  });
}
export async function complete(id: string) {
  const user = await viewer();
  if (!user) return failure('Sign in before publishing.', 401);
  if (!z.uuid().safeParse(id).success) return failure('Invalid upload ID.', 400);
  const db = adminClient();
  const {
    data: s,
    error
  } = await db.from('upload_sessions').select('*').eq('id', id).eq('owner', user.id).maybeSingle();
  if (error) return failure('Upload lookup failed.', 503);
  if (!s) return failure('Upload not found.', 404);
  if (s.status === 'published') return Response.json({
    id
  });
  const {
    data: file,
    error: readError
  } = await db.storage.from(bucket).download(s.object_path);
  if (readError || !file) return failure('Upload the file before publishing.', 409);
  const meta = upload.parse(s.metadata);
  if (file.size !== meta.size_bytes || file.size < 4 || !matchesType(Buffer.from(await file.arrayBuffer()), meta.content_type)) return failure('The file contents do not match its declared type or size.', 422);
  const {
    error: publishError
  } = await db.rpc('publish_upload', {
    upload_id: id,
    actor: user.id
  });
  return publishError ? failure('Publishing failed. Retry this upload.', 409) : Response.json({
    id
  });
}
export async function download(id: string) {
  const user = await viewer();
  if (!user) return failure('Sign in to download.', 401);
  const admin = adminClient(),
    client = await createClient();
  const {
    data: s
  } = await admin.from('upload_sessions').select('kind,status').eq('id', id).maybeSingle();
  if (!s || s.status !== 'published') return failure('Resource unavailable.', 404);
  const {
    data: r
  } = await client.from(tables[s.kind as keyof typeof tables]).select('object_path,original_name').eq('id', id).maybeSingle();
  if (!r) return failure('Resource unavailable.', 404);
  const {
    data,
    error
  } = await admin.storage.from(bucket).createSignedUrl(r.object_path, 60, {
    download: r.original_name
  });
  if (error) return failure('Download unavailable.', 503);
  const {
    error: countError
  } = await admin.rpc('count_download', {
    resource_id: id
  });
  if (countError) return failure('Please retry the download.', 503);
  return new Response(null, {
    status: 303,
    headers: {
      Location: data.signedUrl,
      'Cache-Control': 'private, no-store'
    }
  });
}
export async function remove(kind: keyof typeof tables, id: string) {
  const user = await viewer();
  if (!user) return failure('Sign in to delete.', 401);
  const db = adminClient();
  const {
    data: s
  } = await db.from('upload_sessions').select('*').eq('id', id).eq('kind', kind).maybeSingle();
  if (!s) return failure('Resource unavailable.', 404);
  const {
    data: p
  } = await (await createClient()).from('profiles').select('role').eq('id', user.id).single();
  if (s.owner !== user.id && p?.role !== 'admin') return failure('Only the owner or an administrator may delete this resource.', 403);
  const {
    error
  } = await db.rpc('retire_upload', {
    upload_id: id
  });
  if (error) return failure('Please retry deletion.', 503);
  const {
    error: storageError
  } = await db.storage.from(bucket).remove([s.object_path]);
  if (storageError) return failure('File removal pending. Retry deletion.', 503);
  const {
    error: endError
  } = await db.from('upload_sessions').delete().eq('id', id);
  return endError ? failure('Please retry deletion.', 503) : new Response(null, {
    status: 204
  });
}
export async function collection(req: Request, kind: keyof typeof tables) {
  if (!(await viewer())) return failure('Sign in to browse resources.', 401);
  const f = filters.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!f.success) return failure('Invalid search filters.', 400);
  return Response.json(await listResources(kind, f.data));
}
