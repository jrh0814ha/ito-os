create table public.ito_app_seen (
  owner_id uuid not null references auth.users(id) on delete cascade,
  app_key text not null check (char_length(app_key) between 1 and 40),
  last_seen_at timestamptz not null default now(),
  primary key (owner_id, app_key)
);

alter table public.ito_app_seen enable row level security;

create policy ito_app_seen_select_own on public.ito_app_seen for select to authenticated using ((select auth.uid())=owner_id);
create policy ito_app_seen_insert_own on public.ito_app_seen for insert to authenticated with check ((select auth.uid())=owner_id);
create policy ito_app_seen_update_own on public.ito_app_seen for update to authenticated using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);

revoke all on public.ito_app_seen from anon;
grant select, insert, update on public.ito_app_seen to authenticated;

create function public.ito_mark_app_seen(p_app_key text) returns void
language sql security invoker set search_path = public as $$
  insert into public.ito_app_seen (owner_id, app_key, last_seen_at)
  values ((select auth.uid()), p_app_key, now())
  on conflict (owner_id, app_key) do update set last_seen_at = now();
$$;

revoke execute on function public.ito_mark_app_seen(text) from public, anon;
grant execute on function public.ito_mark_app_seen(text) to authenticated;
