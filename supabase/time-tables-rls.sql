-- Time / invoice tables: lock them to Kyle's admin login (proposed 2026-11-28, NOT applied yet)
-- Tables: jobs, time_entries, fixed_items, fixed_item_templates, settings, invoices
-- Today: row security is OFF, so anyone with the app's public key can read or change hours,
-- invoices, your GST number and hourly rate.
-- After: only a signed-in GVC admin (Kyle) can read or change them. GVC Vault's "My time"
-- (web + Android app) keeps working - the logs for Nov 26-28 show it always calls these
-- tables signed in as Kyle.
-- RISK: the separate time invoice app. If it talks to these tables WITHOUT signing in,
-- it stops working after this. Check it before applying (or sign it in as Kyle).

do $$ declare t text; begin
  foreach t in array array['jobs','time_entries','fixed_items','fixed_item_templates','settings','invoices'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t||'_admin_all', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.gvc_role() = ''admin'') with check (public.gvc_role() = ''admin'')', t||'_admin_all', t);
    execute format('revoke all on public.%I from anon', t);
  end loop; end $$;

-- Undo (puts it back exactly as it is today):
-- do $$ declare t text; begin
--   foreach t in array array['jobs','time_entries','fixed_items','fixed_item_templates','settings','invoices'] loop
--     execute format('drop policy if exists %I on public.%I', t||'_admin_all', t);
--     execute format('alter table public.%I disable row level security', t);
--     execute format('grant all on public.%I to anon', t);
--   end loop; end $$;
