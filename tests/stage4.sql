-- Run against a throwaway local database with the existing + learning migrations applied.
-- All test data is rolled back. Never execute on production.
begin;
do $$
declare
 a uuid; b uuid; s uuid; req uuid; day_today date := (now() at time zone 'UTC')::date;
 v_status text; v_progress jsonb;
begin
 if has_table_privilege('anon','public.learners','SELECT') or has_table_privilege('authenticated','public.messages','SELECT') then
   raise exception 'Client table access was not revoked';
 end if;
 if has_function_privilege('anon','public.learning_login(text,text,text,timestamptz)','EXECUTE') then
   raise exception 'Anonymous login RPC exposed';
 end if;
 a := public.learning_login('999000000001',repeat('a',64),repeat('b',64),now()+interval '1 hour');
 b := public.learning_login('999000000002',repeat('c',64),repeat('d',64),now()+interval '1 hour');
 if a is null or b is null or a=b then raise exception 'Login identity mapping failed'; end if;
 if public.learning_login('999000000001',repeat('a',64),repeat('e',64),now()+interval '1 hour') is not null then
   raise exception 'Replay allowed';
 end if;
 s := public.learning_start(a,day_today,'bistro-lunch','A1','Welcome!');
 if s is null or s<>public.learning_start(a,day_today,'bistro-lunch','A2','Welcome again!') then
   raise exception 'Daily session not idempotent';
 end if;
 if (select count(*) from public.messages where session_id=s)<>1 then raise exception 'Duplicate greeting'; end if;
 req:=gen_random_uuid();
 v_status:=public.learning_append_turn(b,s,req,0,'Pasta','No','drink','pasta',null,'','', '[]');
 if v_status<>'not_found' then raise exception 'Cross-learner access allowed: %',v_status; end if;
 v_status:=public.learning_append_turn(a,s,req,0,'Bill','No','complete','pasta','tea','','','[]');
 if v_status<>'invalid' then raise exception 'Goal step skip allowed: %',v_status; end if;
 v_status:=public.learning_append_turn(a,s,req,0,'Pasta please','One pasta','drink','pasta',null,'Good','Yaxshi','[]');
 if v_status<>'ok' then raise exception 'Meal did not advance: %',v_status; end if;
 if public.learning_append_turn(a,s,req,0,'Pasta please','One pasta','drink','pasta',null,'Good','Yaxshi','[]')<>'duplicate'
   then raise exception 'Retry not idempotent'; end if;
 if public.learning_append_turn(a,s,gen_random_uuid(),0,'Tea','One tea','bill','pasta','tea','','','[]')<>'conflict'
   then raise exception 'Stale turn accepted'; end if;
 if public.learning_append_turn(a,s,gen_random_uuid(),1,'Tea','One tea','bill','pasta','tea','','','[]')<>'ok'
   then raise exception 'Drink did not advance'; end if;
 req:=gen_random_uuid();
 if public.learning_append_turn(a,s,req,2,'Bill','Your total is $12','complete','pasta','tea','','','[]')<>'ok'
   then raise exception 'Bill did not complete'; end if;
 if public.learning_append_turn(a,s,req,2,'Bill','Your total is $12','complete','pasta','tea','','','[]')<>'duplicate'
   then raise exception 'Completion retry not idempotent'; end if;
 v_progress:=public.learning_progress(a);
 if v_progress->>'xp'<>'30' or v_progress->>'completedDays'<>'1' then raise exception 'Wrong rewards: %',v_progress; end if;
 if (public.learning_progress(b)->>'xp')<>'0' then raise exception 'XP leaked across learners'; end if;
 if (select count(*) from public.messages where session_id=s)<>7 then raise exception 'Transcript duplicated'; end if;
 for i in 1..10 loop
   if not public.learning_consume_request(a) then raise exception 'Minute budget too low'; end if;
 end loop;
 if public.learning_consume_request(a) then raise exception 'Minute rate limit bypassed'; end if;
 insert into public.learning_daily_requests(learner_id,day,requests) values(b,day_today,60);
 if public.learning_consume_request(b) then raise exception 'Daily budget bypassed'; end if;
 raise notice 'Phase 4 PostgreSQL assertions passed';
end $$;
rollback;
