-- Saw cut plan (Nov 30 2026, spec: claude/gvc-saw-cut-plan-spec.md, code: www/nest.js + www/sawplan.js)
-- Additive only. Already applied to the database.

-- keep length per material: crops shorter than this are scrap (default 12")
alter table public.gvc_structural_stock add column if not exists keep_in numeric not null default 12;

-- one plan per material being cut; the saw screen saves after every step so phone and PC agree
create table if not exists public.gvc_cut_plans (
  id uuid primary key default gen_random_uuid(),
  profile text not null,                 -- Russel name, e.g. "4 X 3 X .250 HSR 50W C"
  jobs text[] not null default '{}',     -- job numbers cut for
  status text not null default 'active', -- active | done | cancelled
  plan jsonb not null,                   -- {bins:[...], opt:{kerf,miter,trimNew,keep}, stickLen, tooLong:[...]}
  state jsonb not null default '{}',     -- {step, done:[...], log:[...]}
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists gvc_cut_plans_active on public.gvc_cut_plans (profile) where status = 'active';
alter table public.gvc_cut_plans enable row level security;
drop policy if exists gvc_cut_plans_members on public.gvc_cut_plans;
create policy gvc_cut_plans_members on public.gvc_cut_plans for all to authenticated
  using (public.gvc_is_member()) with check (public.gvc_is_member());
-- the look-only login can see plans but not change them (same as viewer-role.sql does for every gvc table)
drop policy if exists gvc_cut_plans_noview_ins on public.gvc_cut_plans;
drop policy if exists gvc_cut_plans_noview_upd on public.gvc_cut_plans;
drop policy if exists gvc_cut_plans_noview_del on public.gvc_cut_plans;
create policy gvc_cut_plans_noview_ins on public.gvc_cut_plans as restrictive for insert to public with check (public.gvc_role() is distinct from 'viewer');
create policy gvc_cut_plans_noview_upd on public.gvc_cut_plans as restrictive for update to public using (public.gvc_role() is distinct from 'viewer') with check (public.gvc_role() is distinct from 'viewer');
create policy gvc_cut_plans_noview_del on public.gvc_cut_plans as restrictive for delete to public using (public.gvc_role() is distinct from 'viewer');
drop trigger if exists gvc_cut_plans_touch on public.gvc_cut_plans;
create trigger gvc_cut_plans_touch before update on public.gvc_cut_plans for each row execute function public.gvc_touch();
do $$ begin alter publication supabase_realtime add table public.gvc_cut_plans; exception when duplicate_object then null; end $$;

-- cut-list names that didn't match Russel's (Kyle approved Nov 30): match them so stock and parts line up
update public.gvc_job_parts set profile = '3 X 3 X 3/8 STR ANG 44W' where profile = '3 X 3 X 3/8 HR ANG 44W';
update public.gvc_job_parts set profile = '1 1/2 SQ X .188 RD CRN 6061-T6' where profile = '1-1/2 SQ X .188 RD CRN 6061-T6 (alum square tube)';

-- Russel's names for structural, from their quotes and order acks - the list stock is picked from
create or replace view public.gvc_russel_materials with (security_invoker = true) as
  select item as profile, max(kind) as kind, max(length_ft) as stick_ft
  from public.gvc_prices
  where vendor ilike 'russel%' and kind in ('tube','angle','channel','flat bar','round','pipe','beam')
  group by item;
