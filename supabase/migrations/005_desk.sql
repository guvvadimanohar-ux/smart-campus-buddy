begin;
create table public.request_windows(bucket text primary key,window_start timestamptz not null,n integer not null);
alter table public.request_windows enable row level security;
revoke all on public.request_windows from anon,authenticated;
create function public.allow_request(bucket_key text,maximum integer) returns boolean language plpgsql set search_path='' as $$
declare n_requests integer;
begin
 insert into public.request_windows as w values(bucket_key,date_trunc('minute',now()),1)
 on conflict(bucket) do update set n=case when w.window_start=excluded.window_start then least(w.n+1,maximum+1) else 1 end,window_start=excluded.window_start returning n into n_requests;
 return n_requests<=maximum;
end $$;
revoke all on function public.allow_request(text,integer) from public,anon,authenticated;
grant execute on function public.allow_request(text,integer) to service_role;
create function public.update_grievance(report_id uuid,new_status text,message text,note text) returns void language plpgsql security definer set search_path='' as $$
declare r public.complaints; staff text:=public.campus_role();
begin
 if staff is null or staff not in ('admin','grievance_staff') then raise exception 'Staff access required';end if;
 select * into strict r from public.complaints where id=report_id for update;
 if r.assigned_to is not null and r.assigned_to<>auth.uid() and staff<>'admin' then raise exception 'Assigned to another reviewer';end if;
 if not ((r.status='Pending' and new_status='Under Review') or (r.status='Under Review' and new_status='Resolved') or (r.status='Resolved' and new_status='Under Review' and staff='admin')) then raise exception 'Invalid status transition';end if;
 if length(message)>1000 or length(note)>2000 then raise exception 'Update too long';end if;
 update public.complaints set status=new_status,assigned_to=auth.uid(),updated_at=now() where id=report_id;
 insert into public.complaint_updates(complaint_id,actor,status,public_message,internal_note) values(report_id,auth.uid(),new_status,message,note);
end $$;
revoke all on function public.update_grievance(uuid,text,text,text) from public,anon;
grant execute on function public.update_grievance(uuid,text,text,text) to authenticated;
commit;
