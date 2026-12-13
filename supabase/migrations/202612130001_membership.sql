create table public.membership_applications (
  id uuid primary key,
  created_at timestamptz not null default now(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  phone text not null check (phone ~ '^\+?[0-9 ()-]{7,30}$'),
  email text not null check (char_length(email) <= 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  consent boolean not null check (consent = true),
  privacy_version text not null,
  privacy_operator text not null,
  privacy_retention text not null,
  status text not null default 'new' check (status in ('new','contacted','approved'))
);
create index membership_created_at_idx on public.membership_applications (created_at desc, id desc);
alter table public.membership_applications enable row level security;
revoke all on public.membership_applications from anon, authenticated;
grant select, delete on public.membership_applications to authenticated;
grant update (status) on public.membership_applications to authenticated;
grant all on public.membership_applications to service_role;
create policy "admins_read" on public.membership_applications for select to authenticated
  using ((select auth.jwt()->'app_metadata'->>'role') = 'membership_admin');
create policy "admins_update" on public.membership_applications for update to authenticated
  using ((select auth.jwt()->'app_metadata'->>'role') = 'membership_admin')
  with check ((select auth.jwt()->'app_metadata'->>'role') = 'membership_admin');
create policy "admins_delete" on public.membership_applications for delete to authenticated
  using ((select auth.jwt()->'app_metadata'->>'role') = 'membership_admin');
-- Anonymous insert/select is intentionally prohibited. Public submissions go through the server validation endpoint.
create schema if not exists membership_private;
revoke all on schema membership_private from public, anon, authenticated;
create table membership_private.settings (
  singleton boolean primary key default true check (singleton),
  operator text not null,
  retention text,
  version text not null
);
insert into membership_private.settings (operator,retention,version) values ('5D-Almaty','신청 처리 완료 후 5년','2026-12-13-v1');
create function public.membership_public_config() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('operator',operator,'retention',coalesce(retention,''),'version',version)
  from membership_private.settings where singleton = true;
$$;
revoke all on function public.membership_public_config() from public;
grant execute on function public.membership_public_config() to anon, authenticated;
create function public.submit_membership(request_id uuid,applicant_name text,applicant_phone text,applicant_email text,agreed boolean,policy_version text)
returns void language plpgsql security definer set search_path = '' as $$
declare config membership_private.settings%rowtype;
begin
  select * into strict config from membership_private.settings where singleton = true;
  if nullif(btrim(config.retention),'') is null or policy_version is distinct from config.version then
    raise exception 'Registration unavailable or privacy notice outdated';
  end if;
  if agreed is distinct from true then raise exception 'Consent required'; end if;
  insert into public.membership_applications(id,name,phone,email,consent,privacy_version,privacy_operator,privacy_retention)
  values(request_id,btrim(applicant_name),btrim(applicant_phone),btrim(applicant_email),agreed,config.version,config.operator,config.retention)
  on conflict (id) do nothing;
end;
$$;
revoke all on function public.submit_membership(uuid,text,text,text,boolean,text) from public;
grant execute on function public.submit_membership(uuid,text,text,text,boolean,text) to anon, authenticated;
