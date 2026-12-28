-- Upgrade the existing single-admin installation. Bind the policy to a fixed UUID
-- once, without exposing the address or trusting user-editable profile fields.
do $migration$
declare
  admin_id uuid;
  tab text;
begin
  select distinct u.id into strict admin_id
  from auth.users u
  join public.admin_email_mfa_grants g on g.user_id = u.id
  where u.email_confirmed_at is not null
    and u.deleted_at is null and not u.is_anonymous
    and (u.banned_until is null or u.banned_until <= now());

  -- Check the Supabase-signed password session for both PostgREST and the API.
  execute format($definition$
    create or replace function public.is_budget_admin()
    returns boolean
    language sql stable security invoker
    set search_path = ''
    as $fn$
      select coalesce(
        auth.uid() = %L::uuid
        and (auth.jwt() ->> 'session_id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        and (auth.jwt() -> 'amr') @> '[{"method":"password"}]'::jsonb,
        false
      );
    $fn$;
  $definition$, admin_id);
  revoke all on function public.is_budget_admin() from public, anon;
  grant execute on function public.is_budget_admin() to authenticated;

  foreach tab in array array[
    'clients', 'services', 'budgets', 'budget_items', 'company_settings',
    'mail_messages', 'mail_attachments', 'mail_events', 'mail_blocklist'
  ] loop
    -- Fail the entire upgrade on a missing table. Keep all ownership policies.
    execute format('alter table public.%I enable row level security', tab);
    execute format('drop policy if exists budget_admin_required on public.%I', tab);
    execute format(
      'create policy budget_admin_required on public.%I as restrictive for all to authenticated
       using ((select public.is_budget_admin())) with check ((select public.is_budget_admin()))',
      tab
    );
    execute format('drop policy if exists admin_email_mfa_required on public.%I', tab);
  end loop;

  -- Retain the private historical records for rollback only.
  revoke execute on function public.admin_email_mfa_verified() from authenticated;
  notify pgrst, 'reload schema';
end;
$migration$;
