-- Job number as a real field (Nov 30 2026, see GLOSSARY.md).
-- gvc_jobs.job_no is filled in by the database from the job name ("1086WT - Avalanche Winch Tractor" -> 1086WT),
-- using the same rule as jobNum() in www/jobs-extra.js. Nothing writes it; rename the job and it follows.
-- Tables still link to jobs by the hidden key (job_id) - keys never change, numbers can get corrected.
-- The job_no copies kept in other tables are kept in step by the triggers below.

alter table public.gvc_jobs add column if not exists job_no text
  generated always as (substring(upper(data->>'name') from '^\s*([0-9]{4}[A-Z0-9_]{0,4}|INV)\M')) stored;
create index if not exists gvc_jobs_job_no on public.gvc_jobs (job_no);

-- tables that store both job_id and job_no: job_no always comes from the job
create or replace function public.gvc_fill_job_no() returns trigger language plpgsql security definer set search_path = public as $$
declare n text;
begin
  if new.job_id is not null then
    select job_no into n from gvc_jobs where id = new.job_id;
    if n is not null then new.job_no := n; end if;
  end if;
  return new;
end $$;

drop trigger if exists gvc_job_files_job_no on public.gvc_job_files;
create trigger gvc_job_files_job_no before insert or update of job_id, job_no on public.gvc_job_files
  for each row execute function public.gvc_fill_job_no();
drop trigger if exists gvc_quote_parts_job_no on public.gvc_quote_parts;
create trigger gvc_quote_parts_job_no before insert or update of job_id, job_no on public.gvc_quote_parts
  for each row execute function public.gvc_fill_job_no();

-- when a job's number changes, carry it to every table that keys on job_no
create or replace function public.gvc_job_no_changed() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.job_no is distinct from old.job_no and new.job_no is not null then
    update gvc_job_files   set job_no = new.job_no where job_id = new.id;
    update gvc_quote_parts set job_no = new.job_no where job_id = new.id;
    if old.job_no is not null then
      update gvc_job_parts   set job_no = new.job_no where job_no = old.job_no;
      update gvc_part_revs   set job_no = new.job_no where job_no = old.job_no;
      update gvc_part_tasks  set job_no = new.job_no where job_no = old.job_no;
      update gvc_inspections set job_no = new.job_no where job_no = old.job_no;
    end if;
  end if;
  -- punches keep a copy of the job name for display (team, widget, today, AI); keep it current
  if (new.data->>'name') is distinct from (old.data->>'name') and coalesce(new.data->>'name','') <> '' then
    update gvc_punches set job_name = new.data->>'name' where job_id = new.id and job_name is distinct from new.data->>'name';
  end if;
  return new;
end $$;

drop trigger if exists gvc_jobs_job_no_changed on public.gvc_jobs;
create trigger gvc_jobs_job_no_changed after update on public.gvc_jobs
  for each row execute function public.gvc_job_no_changed();

-- one-time fix: Prime Towing files were filed as "job-prime-towing" before the job had a number
update public.gvc_job_files f set job_no = j.job_no from public.gvc_jobs j
  where j.id = f.job_id and j.job_no is not null and f.job_no is distinct from j.job_no;

-- one-time fix: punches still showing an old job name (e.g. "2015G - Shop cleanup")
update public.gvc_punches p set job_name = j.data->>'name' from public.gvc_jobs j
  where j.id = p.job_id and coalesce(j.data->>'name','') <> '' and p.job_name is distinct from j.data->>'name';
