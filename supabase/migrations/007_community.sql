begin;
create table public.announcements(id uuid primary key default gen_random_uuid(),title text not null check(length(title) between 1 and 100),body text not null check(length(body) between 1 and 2000),published_at timestamptz default now());
alter table public.announcements enable row level security;
grant select,insert,delete on public.announcements to authenticated;
create policy read_announcements on public.announcements for select to authenticated using(published_at<=now());
create policy write_announcements on public.announcements for insert to authenticated with check(public.campus_role()='admin');
create policy remove_announcements on public.announcements for delete to authenticated using(public.campus_role()='admin');
create function public.set_campus_role(target uuid,new_role text) returns void language plpgsql security definer set search_path='' as $$
begin
 if public.campus_role() is distinct from 'admin' or new_role not in ('student','grievance_staff','admin') or target=auth.uid() then raise exception 'Role change denied';end if;
 update public.profiles set role=new_role where id=target;
 if not found then raise exception 'Profile not found';end if;
end$$;
revoke all on function public.set_campus_role(uuid,text) from public,anon;
grant execute on function public.set_campus_role(uuid,text) to authenticated;
commit;
begin;
create table public.timetable_overrides(branch text not null,semester integer not null check(semester between 1 and 8),section text not null,class_date date not null,schedule_json jsonb not null,primary key(branch,semester,section,class_date));
alter table public.timetable_overrides enable row level security;
grant select,insert,update,delete on public.timetable_overrides to authenticated;
create policy cohort_override on public.timetable_overrides for select to authenticated using(exists(select from public.profiles p where p.id=auth.uid() and (p.branch,p.semester,p.section)=(timetable_overrides.branch,timetable_overrides.semester,timetable_overrides.section)));
create policy manage_overrides on public.timetable_overrides for all to authenticated using(public.campus_role() in ('admin','grievance_staff')) with check(public.campus_role() in ('admin','grievance_staff'));
drop policy manage_classes on public.timetables;
create policy manage_classes on public.timetables for all to authenticated using(public.campus_role() in ('admin','grievance_staff')) with check(public.campus_role() in ('admin','grievance_staff'));
commit;
