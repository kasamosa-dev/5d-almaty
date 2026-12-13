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
