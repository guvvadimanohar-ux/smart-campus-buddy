create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path='' as $$
declare m jsonb:=new.raw_user_meta_data;
begin
 if coalesce(m->>'semester','') !~ '^[1-8]$' or exists(select from unnest(array['full_name','branch','section']) f where length(trim(coalesce(m->>f,''))) not between 1 and 100) then raise exception 'Incomplete campus profile'; end if;
 insert into public.profiles(id,email,full_name,college_domain,branch,semester,section) values(new.id,new.email,m->>'full_name',split_part(new.email,'@',2),m->>'branch',(m->>'semester')::int,m->>'section'); return new;
end $$;
