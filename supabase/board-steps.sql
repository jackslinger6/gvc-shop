-- GVC Vault: tick off a task's steps from the shop board (Kyle, 2026-12-02). Code: www/board.js (steps / tickStep)
-- A task's steps are the lines of its "What needs doing" (meta). Ticked steps are kept on the task as
-- steps_done: [{ "s": step text, "by": who, "at": iso time }], matched by text so editing the list doesn't
-- shift ticks onto the wrong step. Additive.
-- Anyone on the board can tick - the shop screen login too (this is the only change it can make);
-- viewer and parts logins can't.
create or replace function public.gvc_board_step(p_job text, p_task text, p_step text, p_done boolean)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare
  r public.gvc_jobs%rowtype; arr jsonb; a jsonb; i int; n int; role text := public.gvc_role();
  sd jsonb; who text; now_t text := to_char(now() at time zone 'utc','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
begin
  if not public.gvc_is_member() or role is null or role in ('viewer','parts') then raise exception 'not allowed'; end if;
  if p_step is null or btrim(p_step) = '' then raise exception 'Which step?'; end if;
  who := case when role = 'board' then 'Shop screen' else coalesce(public.gvc_my_name(), 'Someone') end;
  select * into r from public.gvc_jobs where id = p_job for update;
  if not found then raise exception 'Job not found'; end if;
  arr := coalesce(r.data->'assemblies','[]'::jsonb); n := jsonb_array_length(arr); i := null;
  for k in 0..n-1 loop if arr->k->>'id' = p_task then i := k; exit; end if; end loop;
  if i is null then raise exception 'That task is gone'; end if;
  a := arr->i;
  sd := coalesce((select jsonb_agg(x) from jsonb_array_elements(coalesce(a->'steps_done','[]'::jsonb)) x where x->>'s' <> btrim(p_step)), '[]'::jsonb);
  if p_done then sd := sd || jsonb_build_array(jsonb_build_object('s', btrim(p_step), 'by', who, 'at', now_t)); end if;
  a := a || jsonb_build_object('steps_done', sd);
  arr := jsonb_set(arr, array[i::text], a);
  r.data := jsonb_set(r.data, '{assemblies}', arr);
  r.data := jsonb_set(r.data, '{log}', coalesce(r.data->'log','[]'::jsonb) || jsonb_build_array(jsonb_build_object('at',now_t,
    'text', who||case when p_done then ' ticked ' else ' unticked ' end||'"'||btrim(p_step)||'" on "'||(a->>'name')||'" (shop board)')));
  update public.gvc_jobs set data = r.data where id = p_job;
  return a;
end $function$;
revoke all on function public.gvc_board_step(text,text,text,boolean) from public, anon;
grant execute on function public.gvc_board_step(text,text,text,boolean) to authenticated;
-- UNDO: drop function public.gvc_board_step(text,text,text,boolean);
