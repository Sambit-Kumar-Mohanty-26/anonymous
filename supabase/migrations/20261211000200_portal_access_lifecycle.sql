create table portal_private.account_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  enabled boolean not null default true,
  session_not_before timestamptz not null default '-infinity'
);

create table portal_private.access_audit (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default clock_timestamp(),
  operator_role name not null default session_user,
  user_id uuid not null,
  enabled boolean not null,
  reason text not null,
  sessions_revoked bigint
);

alter table portal_private.account_access enable row level security;
alter table portal_private.access_audit enable row level security;
revoke all on portal_private.account_access, portal_private.access_audit from public, anon, authenticated, service_role;

create function portal_private.provision_account_access()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into portal_private.account_access (user_id) values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke all on function portal_private.provision_account_access() from public, anon, authenticated, service_role;
create trigger provision_portal_access after insert on auth.users
for each row execute function portal_private.provision_account_access();

insert into portal_private.account_access (user_id) select id from auth.users
on conflict (user_id) do nothing;

-- Execute from a privileged database connection. A NULL count means Auth writes
-- were permission-denied. The portal denial and audit row still take effect.
create function portal_private.set_account_access(target_user uuid, allow_access boolean, change_reason text)
returns bigint
language plpgsql
set search_path = ''
as $$
declare
  was_enabled boolean;
  revoked_count bigint := 0;
begin
  if allow_access is null or nullif(btrim(change_reason), '') is null or length(change_reason) > 500 then
    raise exception 'Provide an access decision and a reason of 1–500 characters';
  end if;

  select enabled into strict was_enabled
  from portal_private.account_access where user_id = target_user for update;

  if was_enabled is distinct from allow_access then
    update portal_private.account_access
    set enabled = allow_access, session_not_before = clock_timestamp()
    where user_id = target_user;
  end if;

  if not allow_access or not was_enabled then
    begin
      delete from auth.sessions where user_id = target_user;
      get diagnostics revoked_count = row_count;
      if exists (select 1 from auth.sessions where user_id = target_user) then
        revoked_count := null;
      end if;
    exception when insufficient_privilege then
      revoked_count := null;
    end;
  end if;

  insert into portal_private.access_audit (user_id, enabled, reason, sessions_revoked)
  values (target_user, allow_access, btrim(change_reason), revoked_count);
  return revoked_count;
end;
$$;

revoke all on function portal_private.set_account_access(uuid, boolean, text) from public, anon, authenticated, service_role;

create or replace function public.get_portal_access()
returns table (email text, display_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select
    identity.identity_data ->> 'email',
    nullif(left(btrim(identity.identity_data ->> 'full_name'), 120), '')
  from auth.identities as identity
  join portal_private.account_access as access on access.user_id = identity.user_id
  cross join portal_private.admission_policy as policy
  where identity.user_id = (select auth.uid())
    and access.enabled
    and exists (
      select 1 from auth.sessions as session
      where session.id = case
        when (select auth.jwt()) ->> 'session_id' ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
        then ((select auth.jwt()) ->> 'session_id')::uuid
      end
        and session.user_id = identity.user_id
        and session.created_at >= access.session_not_before
    )
    and identity.provider = 'google'
    and (select auth.jwt()) -> 'app_metadata' ->> 'provider' = 'google'
    and (select auth.jwt()) -> 'amr' @> '[{"method":"oauth"}]'::jsonb
    and identity.identity_data -> 'email_verified' = 'true'::jsonb
    and identity.identity_data ->> 'email' ~ '^[^@[:space:]]+@[^@[:space:]]+$'
    and case policy.mode
      when 'domain' then lower(split_part(identity.identity_data ->> 'email', '@', 2)) = policy.allowed_domain
      when 'staging_email' then lower(identity.identity_data ->> 'email') = policy.staging_email
      else false
    end
  order by identity.provider_id
  limit 1;
$$;
