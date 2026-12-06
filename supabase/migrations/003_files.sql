begin;
create function public.publish_upload(upload_id uuid,actor uuid) returns void language plpgsql set search_path='' as $$
declare s public.upload_sessions; m jsonb; uploader_name text;
begin
 select * into strict s from public.upload_sessions where id=upload_id and owner=actor for update;
 if s.status='published' then return; end if;
 if s.status<>'pending' then raise exception 'Upload closed'; end if;
 m:=s.metadata; select full_name into uploader_name from public.profiles where id=actor;
 if s.kind='notes' then
 insert into public.notes(id,title,subject,branch,semester,user_id,object_path,original_name,content_type,size_bytes,uploader,file_type,file_size) values(s.id,m->>'title',m->>'subject',m->>'branch',(m->>'semester')::int,actor,s.object_path,m->>'original_name',m->>'content_type',(m->>'size_bytes')::bigint,uploader_name,m->>'content_type',null);
 else
 insert into public.question_papers(id,title,subject,branch,semester,user_id,object_path,original_name,content_type,size_bytes,uploader,year,exam_type,file_size) values(s.id,m->>'title',m->>'subject',m->>'branch',(m->>'semester')::int,actor,s.object_path,m->>'original_name',m->>'content_type',(m->>'size_bytes')::bigint,uploader_name,(m->>'year')::int,m->>'exam_type',null);
 end if;
 update public.upload_sessions set status='published' where id=s.id;
end $$;
create function public.retire_upload(upload_id uuid) returns void language plpgsql set search_path='' as $$
begin
 update public.upload_sessions set status='deleting' where id=upload_id;
 delete from public.notes where id=upload_id; delete from public.question_papers where id=upload_id;
end $$;
create function public.count_download(resource_id uuid) returns void language plpgsql set search_path='' as $$
begin update public.notes set download_count=download_count+1 where id=resource_id;update public.question_papers set download_count=download_count+1 where id=resource_id; end $$;
revoke all on public.upload_sessions from anon,authenticated,public;
revoke execute on function public.publish_upload(uuid,uuid),public.retire_upload(uuid),public.count_download(uuid) from anon,authenticated,public;
grant execute on function public.publish_upload(uuid,uuid),public.retire_upload(uuid),public.count_download(uuid) to service_role;
commit;
