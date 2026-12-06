-- Recover student accounts created before the campus profile trigger was installed.
insert into public.profiles (id, email, full_name, college_domain, branch, semester, section)
select u.id, u.email, trim(m->>'full_name'), split_part(u.email,'@',2),
       trim(m->>'branch'), (m->>'semester')::integer, trim(m->>'section')
from auth.users u
cross join lateral (select u.raw_user_meta_data as m) metadata
where u.email is not null and m->>'semester' ~ '^[1-8]$'
  and length(trim(m->>'full_name')) between 1 and 100
  and length(trim(m->>'branch')) between 1 and 100
  and length(trim(m->>'section')) between 1 and 100
on conflict (id) do nothing;
