-- Run in staging SQL Editor after installation. All fixtures are rolled back.
begin;
insert into public.email_domains values ('verification.invalid') on conflict do nothing;
select set_config('campus.test_student',gen_random_uuid()::text,true);
select set_config('campus.test_staff',gen_random_uuid()::text,true);
insert into auth.users(id,email,raw_user_meta_data) select id,id::text||'@verification.invalid','{"full_name":"Verification account","branch":"CSE","semester":1,"section":"A"}'::jsonb from (values(current_setting('campus.test_student')::uuid),(current_setting('campus.test_staff')::uuid)) u(id);
update public.profiles set role='grievance_staff' where id=current_setting('campus.test_staff')::uuid;
select set_config('campus.test_report',gen_random_uuid()::text,true);
insert into public.complaints(id,title,description,category) values(current_setting('campus.test_report')::uuid,'Access verification','Transactional verification record','Other');
create temp table vector_cases(title text,id uuid);
insert into vector_cases values ('Current test edition',gen_random_uuid()),('Old test edition',gen_random_uuid()),('Restricted test edition',gen_random_uuid());
insert into public.documents(id,title,version,visibility,source,active,state) select id,title,'1',case when title='Restricted test edition' then 'staff' else 'students' end,id::text||'.pdf',title<>'Old test edition','ready' from vector_cases;
insert into public.document_chunks(document_id,page,body,embedding) select id,7,'Verification excerpt',array_fill(1.0::real,array[1536])::extensions.vector from vector_cases;
set local role authenticated;
select set_config('request.jwt.claim.sub',current_setting('campus.test_student'),true);
do $$begin
 if exists(select from public.complaints where id=current_setting('campus.test_report')::uuid) then raise exception 'Student can read a report';end if;
 if has_column_privilege('authenticated','public.profiles','role','UPDATE') then raise exception 'Student can edit role';end if;
 if has_table_privilege('authenticated','public.notes','DELETE') then raise exception 'Student has unrestricted resource deletion';end if;
 if has_function_privilege('authenticated','public.publish_upload(uuid,uuid)','EXECUTE') then raise exception 'Direct publication is exposed';end if;
 if not exists(select from public.search_documents(array_fill(1.0::real,array[1536])::extensions.vector) where title='Current test edition' and page=7) then raise exception 'Current document missing';end if;
 if exists(select from public.search_documents(array_fill(1.0::real,array[1536])::extensions.vector) where title in ('Old test edition','Restricted test edition')) then raise exception 'Visibility or edition filter failed';end if;
 if exists(select from public.search_documents(array_fill(-1.0::real,array[1536])::extensions.vector) where title='Current test edition') then raise exception 'Unrelated excerpt returned';end if;
end$$;
select set_config('request.jwt.claim.sub',current_setting('campus.test_staff'),true);
select public.update_grievance(current_setting('campus.test_report')::uuid,'Under Review','Review started','Staff-only test note');
do $$begin
 if not exists(select from public.complaint_updates where complaint_id=current_setting('campus.test_report')::uuid and status='Under Review') then raise exception 'Audit entry missing';end if;
end$$;
rollback;
