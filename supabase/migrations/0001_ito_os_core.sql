-- ITO OS core schema
create extension if not exists pgcrypto;

create table if not exists public.ito_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null default 'ITO' check (display_name = 'ITO'),
  persona jsonb not null default '{}'::jsonb,
  world_rules jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(owner_id)
);

create table if not exists public.ito_contacts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  relationship text,
  profile jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ito_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null,
  title text not null,
  body text,
  occurred_at timestamptz not null,
  location_label text,
  participants uuid[] not null default '{}',
  canon_status text not null default 'fictional_extension'
    check (canon_status in ('established_canon','confirmed_in_chat','fictional_extension','draft')),
  source text not null default 'ito_authored',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ito_messages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  conversation_key text not null,
  sender_name text not null,
  recipient_name text,
  content text not null,
  sent_at timestamptz not null,
  is_group boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.ito_journal (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  title text not null,
  content text not null,
  mood text,
  visibility text not null default 'private' check (visibility in ('private','friends','public')),
  canon_status text not null default 'fictional_extension'
    check (canon_status in ('established_canon','confirmed_in_chat','fictional_extension','draft')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ito_media (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null,
  caption text,
  taken_at timestamptz,
  album text,
  is_private boolean not null default true,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.ito_records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  module text not null,
  title text not null,
  content jsonb not null default '{}'::jsonb,
  occurred_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ito_events_owner_time_idx on public.ito_events(owner_id, occurred_at desc);
create index if not exists ito_messages_owner_time_idx on public.ito_messages(owner_id, sent_at desc);
create index if not exists ito_journal_owner_date_idx on public.ito_journal(owner_id, entry_date desc);
create index if not exists ito_records_owner_module_idx on public.ito_records(owner_id, module, occurred_at desc);

do $$
declare t text;
begin
  foreach t in array array['ito_profiles','ito_contacts','ito_events','ito_messages','ito_journal','ito_media','ito_records']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for select to authenticated using ((select auth.uid()) = owner_id)', t || '_select_own', t);
    execute format('create policy %I on public.%I for insert to authenticated with check ((select auth.uid()) = owner_id)', t || '_insert_own', t);
    execute format('create policy %I on public.%I for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id)', t || '_update_own', t);
    execute format('create policy %I on public.%I for delete to authenticated using ((select auth.uid()) = owner_id)', t || '_delete_own', t);
  end loop;
end $$;

-- New Supabase projects may require explicit Data API exposure in Dashboard.
