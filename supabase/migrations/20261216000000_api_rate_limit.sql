create table public.api_rate_windows (
  user_id uuid not null,
  window_start timestamptz not null,
  requests integer not null check (requests > 0),
  primary key (user_id, window_start)
);

alter table public.api_rate_windows enable row level security;
revoke all on public.api_rate_windows from anon, authenticated;

create function public.consume_api_request(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.api_rate_windows (user_id, window_start, requests)
  values (p_user_id, date_trunc('minute', now()), 1)
  on conflict (user_id, window_start) do update
    set requests = public.api_rate_windows.requests + 1
    where public.api_rate_windows.requests < 10;
  return found;
end;
$$;

revoke all on function public.consume_api_request(uuid) from public, anon, authenticated;
grant execute on function public.consume_api_request(uuid) to service_role;
