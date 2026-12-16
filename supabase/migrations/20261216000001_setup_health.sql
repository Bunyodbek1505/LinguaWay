create function public.setup_health()
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object('status', 'ok', 'service', 'linguaway-supabase');
$$;

revoke all on function public.setup_health() from public;
grant execute on function public.setup_health() to anon, authenticated;
