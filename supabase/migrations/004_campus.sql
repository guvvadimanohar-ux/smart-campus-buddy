begin;
alter table public.events add column organizer text, add column registration_link text, add column published boolean not null default false,add constraint event_times check(end_date is null or end_date>date);
drop policy campus_events on public.events;
create policy campus_events on public.events for select to authenticated using(published);
drop policy manage_events on public.events;
create policy manage_events on public.events for all to authenticated using(public.campus_role() in ('admin','grievance_staff')) with check(public.campus_role() in ('admin','grievance_staff'));
create or replace function public.campus_counts() returns jsonb language sql stable security definer set search_path='' as $$select jsonb_build_object('notes',(select count(*) from public.notes where object_path is not null),'papers',(select count(*) from public.question_papers where object_path is not null),'events',(select count(*) from public.events where published and date>=now()))$$;
commit;
create function public.my_downloads() returns bigint language sql stable set search_path='' as $$select coalesce((select sum(download_count) from public.notes where user_id=auth.uid()),0)+coalesce((select sum(download_count) from public.question_papers where user_id=auth.uid()),0)$$;
