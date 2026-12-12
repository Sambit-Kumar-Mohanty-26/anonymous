begin;

insert into auth.users (id, email)
values ('fb000000-0000-4000-8000-000000000001', 'portal-auth-fixture@example.test');

insert into auth.sessions (id, user_id, created_at)
values ('fa000000-0000-4000-8000-000000000001', 'fb000000-0000-4000-8000-000000000001', clock_timestamp());

insert into auth.identities (user_id, provider_id, provider, identity_data)
values (
  'fb000000-0000-4000-8000-000000000001', 'portal-auth-fixture', 'google',
  '{"sub":"portal-auth-fixture","email":"Official@HBPLUS.FIT","email_verified":true,"full_name":"Portal Fixture"}'
);

insert into portal_private.admission_policy (singleton, mode, allowed_domain, staging_email)
values (true, 'domain', 'hbplus.fit', null)
on conflict (singleton) do update set mode = excluded.mode, allowed_domain = excluded.allowed_domain, staging_email = null;

do $$
begin
  if has_function_privilege('anon', 'public.get_portal_access()', 'execute') then
    raise exception 'Anonymous users can execute the access function';
  end if;
  if has_schema_privilege('authenticated', 'portal_private', 'usage') then
    raise exception 'Authenticated users can access the private policy schema';
  end if;
end;
$$;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"fb000000-0000-4000-8000-000000000001","session_id":"fa000000-0000-4000-8000-000000000001","app_metadata":{"provider":"google"},"amr":[{"method":"oauth"}]}', true);
do $$
begin
  if (select email from public.get_portal_access()) is distinct from 'Official@HBPLUS.FIT' then
    raise exception 'Verified exact-domain identity was denied';
  end if;
end;
$$;

select set_config('request.jwt.claims', '{"sub":"fb000000-0000-4000-8000-000000000002","session_id":"fa000000-0000-4000-8000-000000000001","app_metadata":{"provider":"google"},"amr":[{"method":"oauth"}]}', true);
do $$
begin
  if exists (select 1 from public.get_portal_access()) then
    raise exception 'An account without a Google identity received another account';
  end if;
end;
$$;

select set_config('request.jwt.claims', '{"sub":"fb000000-0000-4000-8000-000000000001","session_id":"fa000000-0000-4000-8000-000000000001","app_metadata":{"provider":"google"},"amr":[{"method":"password"}]}', true);
do $$
begin
  if exists (select 1 from public.get_portal_access()) then
    raise exception 'A password session received Google-only access';
  end if;
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"fb000000-0000-4000-8000-000000000001","session_id":"fa000000-0000-4000-8000-000000000001","app_metadata":{"provider":"google"},"amr":[{"method":"oauth"}],"user_metadata":{"email":"official@hbplus.fit","email_verified":true}}', true);
do $$
declare
  candidate text;
begin
  foreach candidate in array array['official@gmail.com', 'official@sub.hbplus.fit', 'official@hbplus.fit.example.test', 'official@@hbplus.fit', 'official hbplus.fit'] loop
    update auth.identities set identity_data = jsonb_set(identity_data, '{email}', to_jsonb(candidate))
      where provider_id = 'portal-auth-fixture';
    if exists (select 1 from public.get_portal_access()) then
      raise exception 'An invalid or wrong-domain identity passed';
    end if;
  end loop;

  update auth.identities set identity_data = '{"email":"official@hbplus.fit","email_verified":false}'
    where provider_id = 'portal-auth-fixture';
  if exists (select 1 from public.get_portal_access()) then
    raise exception 'An unverified Google identity passed';
  end if;

  update portal_private.admission_policy set mode = 'staging_email', staging_email = 'approved@gmail.com';
  update auth.identities set identity_data = '{"email":"approved@gmail.com","email_verified":true}'
    where provider_id = 'portal-auth-fixture';
  if (select email from public.get_portal_access()) is distinct from 'approved@gmail.com' then
    raise exception 'The explicitly approved staging identity was denied';
  end if;

  update auth.identities set identity_data = '{"email":"denied@gmail.com","email_verified":true}'
    where provider_id = 'portal-auth-fixture';
  if exists (select 1 from public.get_portal_access()) then
    raise exception 'The staging policy admitted an unapproved identity';
  end if;
end;
$$;

do $$
declare
  fixture_user uuid := 'fb000000-0000-4000-8000-000000000001';
  old_session uuid := 'fa000000-0000-4000-8000-000000000001';
  new_session uuid := 'fa000000-0000-4000-8000-000000000002';
  claims jsonb := auth.jwt();
begin
  if has_function_privilege('authenticated', 'portal_private.set_account_access(uuid, boolean, text)', 'execute')
    or has_table_privilege('authenticated', 'portal_private.access_audit', 'select') then
    raise exception 'Authenticated users can administer accounts or read the audit log';
  end if;

  update auth.identities set identity_data = '{"email":"approved@gmail.com","email_verified":true}'
    where provider_id = 'portal-auth-fixture';
  if not exists (select 1 from public.get_portal_access()) then
    raise exception 'Baseline session should have access';
  end if;

  if portal_private.set_account_access(fixture_user, false, 'QA offboarding') is distinct from 1::bigint then
    raise exception 'Offboarding did not revoke the original session';
  end if;
  if exists (select 1 from auth.sessions where id = old_session)
    or exists (select 1 from public.get_portal_access()) then
    raise exception 'Offboarding did not remove session access';
  end if;

  -- Signing in at Google while disabled can mint an Auth session, but cannot grant portal access.
  insert into auth.sessions (id, user_id, created_at) values (new_session, fixture_user, clock_timestamp());
  perform set_config('request.jwt.claims', jsonb_set(claims, '{session_id}', to_jsonb(new_session))::text, true);
  if exists (select 1 from public.get_portal_access()) then
    raise exception 'Disabled account with a freshly issued session received access';
  end if;

  if portal_private.set_account_access(fixture_user, true, 'QA reinstatement') is distinct from 1::bigint then
    raise exception 'Reinstatement did not revoke the session issued during offboarding';
  end if;
  if exists (select 1 from public.get_portal_access()) then
    raise exception 'A pre-reinstatement session regained access';
  end if;
  insert into auth.sessions (id, user_id, created_at) values (new_session, fixture_user, '2000-01-01');
  if exists (select 1 from public.get_portal_access()) then
    raise exception 'A retained pre-reinstatement session passed the cutoff';
  end if;
  update auth.sessions set created_at = clock_timestamp() where id = new_session;
  if not exists (select 1 from public.get_portal_access()) then
    raise exception 'The reinstated account cannot start a new eligible session';
  end if;
  if (select count(*) from portal_private.access_audit where user_id = fixture_user and sessions_revoked = 1) <> 2 then
    raise exception 'Access changes were not audited';
  end if;
end;
$$;

rollback;
