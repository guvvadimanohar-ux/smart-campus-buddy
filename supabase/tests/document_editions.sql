-- Staging regression for workers that finish editions out of order.
begin;
do $$
declare
  handbook text := 'Edition check ' || gen_random_uuid();
  older uuid := gen_random_uuid();
  newer uuid := gen_random_uuid();
  old_lease uuid := gen_random_uuid();
  new_lease uuid := gen_random_uuid();
  parts jsonb := jsonb_build_array(jsonb_build_object(
    'page', 7, 'body', 'Campus handbook excerpt',
    'embedding', to_jsonb(array_fill(1::real, array[1536]))));
begin
  insert into public.documents(id, title, version, visibility, source, active, state, created_at, lease_id)
  values (older, handbook, '1', 'students', 'first.pdf', false, 'processing', now() - interval '1 day', old_lease),
         (newer, handbook, '2', 'students', 'second.pdf', false, 'processing', now(), new_lease);
  perform public.finish_document(newer, new_lease, parts);
  perform public.finish_document(older, old_lease, parts);

  if not exists (select from public.documents where id = newer and active and state = 'ready')
     or not exists (select from public.documents where id = older and not active and state = 'ready') then
    raise exception 'Late completion replaced the current edition';
  end if;
  if not exists (select from public.document_chunks where document_id = newer and page = 7) then
    raise exception 'The cited page is missing from the current edition';
  end if;
end $$;
rollback;
