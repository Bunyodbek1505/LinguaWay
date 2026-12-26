-- Throwaway local database only; roll back every fixture.
begin;
do $$
declare a uuid; b uuid; d date := (now() at time zone 'UTC')::date;
begin
  if has_table_privilege('anon','public.pilot_daily_requests','SELECT')
    or has_function_privilege('authenticated','public.learning_consume_pilot_request(uuid,integer)','EXECUTE')
    then raise exception 'Pilot budget access not restricted'; end if;
  a:=public.learning_login('999000000003',repeat('1',64),repeat('2',64),now()+interval '1 hour');
  b:=public.learning_login('999000000004',repeat('3',64),repeat('4',64),now()+interval '1 hour');
  if public.learning_consume_pilot_request(a,0) then raise exception 'Zero cap accepted'; end if;
  if public.learning_consume_pilot_request(a,61) then raise exception 'Excessive cap accepted'; end if;
  if not public.learning_consume_pilot_request(a,2) then raise exception 'First request denied'; end if;
  if not public.learning_consume_pilot_request(b,2) then raise exception 'Second request denied'; end if;
  if public.learning_consume_pilot_request(a,2) or public.learning_consume_pilot_request(b,2)
    then raise exception 'Global cap bypassed'; end if;
  if (select requests from public.pilot_daily_requests where day=d)<>2 then
    raise exception 'Incorrect global request count'; end if;
  raise notice 'Phase 5 global pilot budget assertions passed';
end $$;
rollback;
