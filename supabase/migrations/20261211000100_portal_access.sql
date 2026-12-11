create schema if not exists portal_private;
revoke all on schema portal_private from public, anon, authenticated;

create table portal_private.admission_policy (
  singleton boolean primary key default true check (singleton),
  mode text not null default 'domain' check (mode in ('domain', 'staging_email')),
  allowed_domain text not null check (
    allowed_domain = lower(allowed_domain)
    and allowed_domain ~ '^[a-z0-9-]+([.][a-z0-9-]+)+$'
  ),
  staging_email text,
  check (
    (mode = 'domain' and staging_email is null)
    or (mode = 'staging_email' and staging_email is not null
      and staging_email = lower(staging_email)
      and staging_email ~ '^[^@[:space:]]+@[^@[:space:]]+$')
  )
);

alter table portal_private.admission_policy enable row level security;
revoke all on portal_private.admission_policy from public, anon, authenticated;

insert into portal_private.admission_policy (allowed_domain) values ('hbplus.fit');

-- An OAuth session is necessary but application access is decided independently.
-- Read only the current user's Google identity and only return data on admission.
create function public.get_portal_access()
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
  cross join portal_private.admission_policy as policy
  where identity.user_id = (select auth.uid())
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

revoke all on function public.get_portal_access() from public, anon, authenticated;
grant execute on function public.get_portal_access() to authenticated;
