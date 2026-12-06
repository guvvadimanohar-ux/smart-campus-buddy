begin;
create schema if not exists extensions;
create extension if not exists vector with schema extensions;
alter table public.documents alter column active set default false, add column state text not null default 'queued' check(state in ('queued','processing','ready','failed')), add column lease_until timestamptz, add column lease_id uuid, add column created_at timestamptz not null default now(), add constraint unique_edition unique(title,version);
create unique index current_document on public.documents(title) where active;
alter table public.document_chunks add column embedding extensions.vector(1536) not null;
create index chunk_vectors on public.document_chunks using hnsw(embedding extensions.vector_cosine_ops);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('campus-documents','campus-documents',false,10485760,array['application/pdf']) on conflict(id) do nothing;
revoke all on public.documents,public.document_chunks from anon,authenticated;
grant select on public.documents to authenticated;
create policy read_documents on public.documents for select to authenticated using(public.campus_role() in ('admin','grievance_staff') or (active and visibility='students' and state='ready'));
create function public.claim_document() returns setof public.documents language sql set search_path='' as $$
 update public.documents set state='processing',lease_until=now()+interval '30 minutes',lease_id=gen_random_uuid() where id=(select id from public.documents where state='queued' or (state='processing' and lease_until<now()) order by created_at limit 1 for update skip locked) returning *
$$;
create function public.finish_document(doc_id uuid,lease uuid,parts jsonb) returns void language plpgsql set search_path='' as $$
declare d public.documents;
begin
 select * into strict d from public.documents where id=doc_id and lease_id=lease and state='processing' for update;
 perform pg_advisory_xact_lock(hashtextextended(d.title,0));
 if jsonb_array_length(parts) not between 1 and 2000 then raise exception 'Invalid chunk count';end if;
 insert into public.document_chunks(document_id,page,body,embedding) select d.id,(p->>'page')::int,p->>'body',(p->>'embedding')::extensions.vector from jsonb_array_elements(parts) p;
 if not exists(select from public.documents where title=d.title and active and created_at>d.created_at) then
 update public.documents set active=false where title=d.title and active;
 update public.documents set active=true where id=d.id;
 end if;
 update public.documents set state='ready',lease_id=null,lease_until=null where id=d.id;
end $$;
create function public.search_documents(query_vector extensions.vector(1536)) returns table(title text,version text,page int,body text,document_id uuid) language sql stable security definer set search_path='' as $$
 select d.title,d.version,c.page,c.body,d.id from public.document_chunks c join public.documents d on d.id=c.document_id where auth.uid() is not null and d.active and d.state='ready' and (d.visibility='students' or public.campus_role() in ('admin','grievance_staff')) and (c.embedding operator(extensions.<=>) query_vector)<0.55 order by c.embedding operator(extensions.<=>) query_vector limit 5
$$;
revoke all on function public.claim_document(),public.finish_document(uuid,uuid,jsonb),public.search_documents(extensions.vector) from public,anon,authenticated;
grant execute on function public.claim_document(),public.finish_document(uuid,uuid,jsonb) to service_role;
grant execute on function public.search_documents(extensions.vector) to authenticated;
create table public.urgent_notifications(id uuid primary key references public.complaints, sent_at timestamptz,created_at timestamptz default now());
alter table public.urgent_notifications enable row level security;
revoke all on public.urgent_notifications from anon,authenticated;
create function public.enqueue_urgent() returns trigger language plpgsql security definer set search_path='' as $$begin if new.urgent then insert into public.urgent_notifications(id) values(new.id);end if;return new;end$$;
create trigger urgent_report after insert on public.complaints for each row execute function public.enqueue_urgent();
grant select,insert,update,delete on public.upload_sessions,public.documents,public.document_chunks,public.urgent_notifications,public.request_windows,public.complaints,public.complaint_updates,public.notes,public.question_papers,public.profiles to service_role;
grant usage,select on all sequences in schema public to service_role;
commit;
