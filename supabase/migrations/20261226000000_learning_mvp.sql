-- Phase 4: server-owned Telegram identities, practice state and daily rewards.
-- Apply only to an explicitly selected local/staging Supabase project.
create table public.learners (
  id uuid primary key default gen_random_uuid(),
  telegram_id text unique not null check (telegram_id ~ '^[1-9][0-9]{0,15}$'),
  level text not null default 'A1' check (level in ('A1','A2')),
  created_at timestamptz not null default now()
);
create table public.auth_sessions (
  token_hash text primary key check (token_hash ~ '^[a-f0-9]{64}$'),
  learner_id uuid not null references public.learners(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index auth_sessions_learner_idx on public.auth_sessions(learner_id);
create index auth_sessions_expiry_idx on public.auth_sessions(expires_at);
create table public.telegram_login_claims (
  claim_hash text primary key check (claim_hash ~ '^[a-f0-9]{64}$'),
  expires_at timestamptz not null
);
create table public.scenarios (
  id text primary key,
  title text not null
);
insert into public.scenarios values ('restaurant','The Green Bistro');
create table public.missions (
  id text primary key,
  scenario_id text not null references public.scenarios(id),
  title text not null,
  required_food text check (required_food in ('soup','pasta','salad')),
  required_drink text check (required_drink in ('water','tea','juice')),
  reward_xp integer not null default 30 check (reward_xp = 30)
);
insert into public.missions (id,scenario_id,title,required_food,required_drink) values
 ('bistro-lunch','restaurant','Lunch at the bistro',null,null),
 ('salad-water','restaurant','A light lunch','salad','water'),
 ('pasta-tea','restaurant','Pasta and tea','pasta','tea');
create table public.practice_sessions (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.learners(id) on delete cascade,
  mission_id text not null references public.missions(id),
  day date not null,
  level text not null check (level in ('A1','A2')),
  step text not null default 'order' check(step in ('order','drink','bill','complete')),
  ordered text check (ordered in ('soup','pasta','salad')),
  drink text check (drink in ('water','tea','juice')),
  version integer not null default 0 check (version between 0 and 30),
  attempts integer not null default 0 check (attempts between 0 and 30),
  created_at timestamptz not null default now(),
  unique(learner_id,day),
  unique(id,learner_id),
  check(version = attempts),
  check((step = 'order' and ordered is null and drink is null)
    or (step = 'drink' and ordered is not null and drink is null)
    or (step in ('bill','complete') and ordered is not null and drink is not null))
);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.practice_sessions(id) on delete cascade,
  turn integer not null check(turn between 0 and 30),
  role text not null check(role in ('learner','waiter')),
  text text not null check(char_length(text) between 1 and 800),
  request_id uuid,
  created_at timestamptz not null default now(),
  unique(session_id,turn,role),
  unique(session_id,request_id),
  check((role='learner' and turn>0 and request_id is not null) or (role='waiter' and request_id is null))
);
create table public.feedback (
  message_id uuid primary key references public.messages(id) on delete cascade,
  correction text not null check(char_length(correction)<=500),
  explanation text not null check(char_length(explanation)<=500),
  vocabulary jsonb not null default '[]'::jsonb
    check(jsonb_typeof(vocabulary)='array' and jsonb_array_length(vocabulary)<=5)
);
create table public.mission_progress (
  learner_id uuid not null references public.learners(id) on delete cascade,
  day date not null,
  mission_id text not null references public.missions(id),
  session_id uuid not null,
  status text not null check(status in ('active','complete')),
  primary key(learner_id,day),
  foreign key(session_id,learner_id) references public.practice_sessions(id,learner_id) on delete cascade
);
create table public.xp_events (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.learners(id) on delete cascade,
  day date not null,
  session_id uuid not null,
  amount integer not null check(amount=30),
  unique(learner_id,day),
  foreign key(session_id,learner_id) references public.practice_sessions(id,learner_id) on delete cascade
);
create table public.learning_daily_requests (
  learner_id uuid not null references public.learners(id) on delete cascade,
  day date not null,
  requests integer not null check(requests between 1 and 60),
  primary key(learner_id,day)
);
-- RLS denies all direct client access; only scoped server API queries are used.
alter table public.learners enable row level security;
alter table public.auth_sessions enable row level security;
alter table public.telegram_login_claims enable row level security;
alter table public.scenarios enable row level security;
alter table public.missions enable row level security;
alter table public.practice_sessions enable row level security;
alter table public.messages enable row level security;
alter table public.feedback enable row level security;
alter table public.mission_progress enable row level security;
alter table public.xp_events enable row level security;
alter table public.learning_daily_requests enable row level security;
revoke all on public.learners,public.auth_sessions,public.telegram_login_claims,public.scenarios,public.missions,
  public.practice_sessions,public.messages,public.feedback,public.mission_progress,public.xp_events,
  public.learning_daily_requests from public,anon,authenticated;
grant select,insert,update,delete on public.learners,public.auth_sessions,public.telegram_login_claims,public.scenarios,public.missions,
  public.practice_sessions,public.messages,public.feedback,public.mission_progress,public.xp_events,
  public.learning_daily_requests to service_role;

-- Verify Telegram HMAC before calling this atomic, one-time login exchange.
create function public.learning_login(p_telegram_id text,p_claim_hash text,p_token_hash text,p_expires timestamptz)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_id uuid;
begin
  if p_expires <= now() or p_expires > now()+interval '12 hours 1 minute' then
    raise exception 'invalid session expiry';
  end if;
  delete from public.telegram_login_claims where expires_at < now();
  delete from public.auth_sessions where expires_at < now();
  insert into public.telegram_login_claims values(p_claim_hash,now()+interval '12 minutes')
    on conflict do nothing;
  if not found then return null; end if;
  insert into public.learners(telegram_id) values (p_telegram_id)
    on conflict(telegram_id) do update set telegram_id=excluded.telegram_id returning id into v_id;
  insert into public.auth_sessions(token_hash,learner_id,expires_at) values(p_token_hash,v_id,p_expires);
  return v_id;
end; $$;

create function public.learning_start(p_learner uuid,p_day date,p_mission text,p_level text,p_greeting text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_id uuid;
begin
  if p_day <> (now() at time zone 'UTC')::date then raise exception 'invalid mission date'; end if;
  insert into public.practice_sessions(learner_id,day,mission_id,level)
    values(p_learner,p_day,p_mission,p_level) on conflict(learner_id,day) do nothing returning id into v_id;
  if v_id is not null then
    insert into public.messages(session_id,turn,role,text) values(v_id,0,'waiter',p_greeting);
    insert into public.mission_progress(learner_id,day,mission_id,session_id,status)
      values(p_learner,p_day,p_mission,v_id,'active');
    update public.learners set level=p_level where id=p_learner;
  else
    select id into v_id from public.practice_sessions where learner_id=p_learner and day=p_day;
  end if;
  return v_id;
end; $$;

-- One atomic turn protects ownership, ordering, retries and the XP reward.
create function public.learning_append_turn(
  p_learner uuid,p_session uuid,p_request uuid,p_version integer,p_input text,p_reply text,
  p_step text,p_ordered text,p_drink text,p_correction text,p_explanation text,p_vocabulary jsonb
) returns text language plpgsql security invoker set search_path='' as $$
declare v_session public.practice_sessions%rowtype; v_mission public.missions%rowtype; v_message uuid; v_turn integer;
begin
  select * into v_session from public.practice_sessions where id=p_session and learner_id=p_learner for update;
  if not found then return 'not_found'; end if;
  if exists(select 1 from public.messages where session_id=p_session and request_id=p_request) then return 'duplicate'; end if;
  if v_session.version<>p_version then return 'conflict'; end if;
  if v_session.day<>(now() at time zone 'UTC')::date then return 'expired'; end if;
  if v_session.step='complete' or v_session.attempts>=30 then return 'closed'; end if;
  select * into v_mission from public.missions where id=v_session.mission_id;
  if p_step=v_session.step then
    if p_ordered is distinct from v_session.ordered or p_drink is distinct from v_session.drink then return 'invalid'; end if;
  elsif v_session.step='order' and p_step='drink' then
    if p_ordered is null or p_ordered not in ('soup','pasta','salad') or p_drink is not null or
       (v_mission.required_food is not null and p_ordered<>v_mission.required_food) then return 'invalid'; end if;
  elsif v_session.step='drink' and p_step='bill' then
    if p_ordered is distinct from v_session.ordered or p_drink is null or p_drink not in ('water','tea','juice') or
       (v_mission.required_drink is not null and p_drink<>v_mission.required_drink) then return 'invalid'; end if;
  elsif v_session.step='bill' and p_step='complete' then
    if p_ordered is distinct from v_session.ordered or p_drink is distinct from v_session.drink then return 'invalid'; end if;
  else return 'invalid'; end if;
  v_turn := v_session.version+1;
  insert into public.messages(session_id,turn,role,text,request_id)
    values(p_session,v_turn,'learner',p_input,p_request) returning id into v_message;
  insert into public.messages(session_id,turn,role,text) values(p_session,v_turn,'waiter',p_reply);
  insert into public.feedback values(v_message,p_correction,p_explanation,p_vocabulary);
  update public.practice_sessions set step=p_step,ordered=p_ordered,drink=p_drink,
    version=v_turn,attempts=v_turn where id=p_session;
  if p_step='complete' then
    update public.mission_progress set status='complete' where learner_id=p_learner and session_id=p_session;
    insert into public.xp_events(learner_id,day,session_id,amount)
      values(p_learner,v_session.day,p_session,v_mission.reward_xp) on conflict(learner_id,day) do nothing;
  end if;
  return 'ok';
end; $$;

create function public.learning_consume_request(p_learner uuid)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
  if not public.consume_api_request(p_learner) then return false; end if;
  insert into public.learning_daily_requests values(p_learner,(now() at time zone 'UTC')::date,1)
  on conflict(learner_id,day) do update set requests=public.learning_daily_requests.requests+1
    where public.learning_daily_requests.requests<60;
  return found;
end; $$;

create function public.learning_progress(p_learner uuid)
returns jsonb language sql stable security invoker set search_path='' as $$
  select jsonb_build_object('xp',coalesce(sum(amount),0),'completedDays',count(*))
    from public.xp_events where learner_id=p_learner;
$$;

revoke all on function public.learning_login(text,text,text,timestamptz),
  public.learning_start(uuid,date,text,text,text),
  public.learning_append_turn(uuid,uuid,uuid,integer,text,text,text,text,text,text,text,jsonb),
  public.learning_consume_request(uuid),public.learning_progress(uuid) from public,anon,authenticated;
grant execute on function public.learning_login(text,text,text,timestamptz),
  public.learning_start(uuid,date,text,text,text),
  public.learning_append_turn(uuid,uuid,uuid,integer,text,text,text,text,text,text,text,jsonb),
  public.learning_consume_request(uuid),public.learning_progress(uuid) to service_role;
