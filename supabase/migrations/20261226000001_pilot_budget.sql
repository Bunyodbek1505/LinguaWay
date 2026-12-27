-- Owner-approved pilot only: aggregate limit covers all allowed learners and AI modalities.
create table public.pilot_daily_requests (
  day date primary key,
  requests integer not null check (requests between 1 and 60)
);
alter table public.pilot_daily_requests enable row level security;
revoke all on public.pilot_daily_requests from public,anon,authenticated;
grant select,insert,update,delete on public.pilot_daily_requests to service_role;

create function public.learning_consume_pilot_request(p_learner uuid,p_daily_cap integer)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
  if p_daily_cap is null or p_daily_cap<1 or p_daily_cap>60 then return false; end if;
  if not public.learning_consume_request(p_learner) then return false; end if;
  insert into public.pilot_daily_requests(day,requests) values((now() at time zone 'UTC')::date,1)
    on conflict(day) do update set requests=public.pilot_daily_requests.requests+1
      where public.pilot_daily_requests.requests<p_daily_cap;
  return found;
end; $$;
revoke all on function public.learning_consume_pilot_request(uuid,integer) from public,anon,authenticated;
grant execute on function public.learning_consume_pilot_request(uuid,integer) to service_role;
