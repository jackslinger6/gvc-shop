-- GVC Vault: shop task board + the shop login (Kyle, 2026-12-01). Code: www/board.js
-- Run once in Supabase > SQL Editor. Additive: admin / crew / parts / viewer access doesn't change.
--
-- The shop login is a member with role 'board'. Signed in as it, the app shows ONLY the task board.
-- It can read jobs (to show the tasks) but can't change any table directly - it moves tasks only through
-- gvc_board_task() below, which changes one task and punches the person in or out.

-- 1) The shop login. Use the same email when you add the user in Authentication > Users > Add user
--    (tick "Auto confirm user"), then sign the shop TV / PC in with it.
insert into public.gvc_members(email, name, role) values ('shop@gvcvault.test', 'Shop board', 'board')
  on conflict (email) do update set role = 'board', name = 'Shop board';

-- 2) The board login can't insert / update / delete on any GVC table (restrictive rules are ANDed with the
--    existing ones, so nobody else is affected).
do $$ declare t text; begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
           where n.nspname='public' and c.relkind='r' and c.relrowsecurity and c.relname like 'gvc\_%' loop
    execute format('drop policy if exists %I on public.%I', t||'_noboard_ins', t);
    execute format('drop policy if exists %I on public.%I', t||'_noboard_upd', t);
    execute format('drop policy if exists %I on public.%I', t||'_noboard_del', t);
    execute format('create policy %I on public.%I as restrictive for insert to public with check (public.gvc_role() is distinct from ''board'')', t||'_noboard_ins', t);
    execute format('create policy %I on public.%I as restrictive for update to public using (public.gvc_role() is distinct from ''board'') with check (public.gvc_role() is distinct from ''board'')', t||'_noboard_upd', t);
    execute format('create policy %I on public.%I as restrictive for delete to public using (public.gvc_role() is distinct from ''board'')', t||'_noboard_del', t);
  end loop; end $$;

-- 3) One change to one task on a job, done in the database so two people moving cards at once can't
--    overwrite each other.  p_action: take (p_who takes it, punched in on it) | release (back to Available) |
--    finish (to Check, p_who did it) | checked (Kyle: done) | redo (Kyle: back to whoever had it)
create or replace function public.gvc_board_task(p_job text, p_task text, p_action text, p_who text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare
  r public.gvc_jobs%rowtype; arr jsonb; a jsonb; i int; n int; role text := public.gvc_role();
  who_before text[]; nm text; now_t text := to_char(now() at time zone 'utc','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'); txt text;
begin
  if not public.gvc_is_member() or role is null or role in ('viewer','parts') then raise exception 'not allowed'; end if;
  if p_action in ('checked','redo') and role <> 'admin' then raise exception 'Only Kyle checks tasks off'; end if;
  if role = 'crew' and p_action in ('take','finish') and p_who is distinct from public.gvc_my_name() then raise exception 'You can only take tasks for yourself'; end if;
  if p_action in ('take','finish') and (p_who is null or btrim(p_who) = '') then raise exception 'Who?'; end if;
  select * into r from public.gvc_jobs where id = p_job for update;
  if not found then raise exception 'Job not found'; end if;
  arr := coalesce(r.data->'assemblies','[]'::jsonb); n := jsonb_array_length(arr); i := null;
  for k in 0..n-1 loop if arr->k->>'id' = p_task then i := k; exit; end if; end loop;
  if i is null then raise exception 'That task is gone'; end if;
  a := arr->i; nm := a->>'name';
  who_before := array(select btrim(x) from unnest(string_to_array(coalesce(a->>'who',''),',')) x where btrim(x) <> '');
  if p_action = 'take' then
    a := a || jsonb_build_object('who',p_who,'takenAt',now_t) || case when a->>'status' = 'bend' then '{}'::jsonb else '{"status":"prog"}'::jsonb end;
    txt := p_who||' took "'||nm||'"';
  elsif p_action = 'release' then
    a := a || jsonb_build_object('who','','status',case when a->>'status' = 'bend' then 'bend' else 'ready' end);
    txt := '"'||nm||'" put back (open)';
  elsif p_action = 'finish' then
    a := a || jsonb_build_object('status','qc','finishedBy',p_who,'finishedAt',now_t);
    txt := p_who||' finished "'||nm||'" - to check';
  elsif p_action = 'checked' then
    a := a || jsonb_build_object('status','done','checkedAt',now_t);
    txt := '"'||nm||'" checked - done';
  elsif p_action = 'redo' then
    a := a || jsonb_build_object('status','prog');
    txt := '"'||nm||'" sent back - not finished';
  else raise exception 'Unknown action %', p_action; end if;
  arr := jsonb_set(arr, array[i::text], a);
  r.data := jsonb_set(r.data, '{assemblies}', arr);
  r.data := jsonb_set(r.data, '{log}', coalesce(r.data->'log','[]'::jsonb) || jsonb_build_array(jsonb_build_object('at',now_t,'text',txt||' (shop board)')));
  update public.gvc_jobs set data = r.data where id = p_job;
  -- time clock: taking a task punches that person in on it; done / put back punches out whoever was on it
  if p_action = 'take' then
    update public.gvc_punches set end_at = now() where who = p_who and end_at is null;
    insert into public.gvc_punches(who, job_id, task_id, job_name, task_name) values (p_who, p_job, p_task, r.data->>'name', nm);
  elsif p_action in ('release','finish') then
    update public.gvc_punches set end_at = now() where who = any(who_before) and task_id = p_task and job_id = p_job and end_at is null;
  end if;
  return a;
end $function$;
revoke all on function public.gvc_board_task(text,text,text,text) from public, anon;
grant execute on function public.gvc_board_task(text,text,text,text) to authenticated;

-- ---------------------------------------------------------------------------
-- UNDO:
--   delete from public.gvc_members where role = 'board';   (and delete the user in Authentication > Users)
--   drop function public.gvc_board_task(text,text,text,text);
--   the _noboard_ rules do nothing once no one has the role.
