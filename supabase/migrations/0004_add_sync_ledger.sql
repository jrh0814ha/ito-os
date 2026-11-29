-- ITO OS: idempotent conversation synchronization ledger
create table if not exists public.ito_sync_logs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  sync_batch_id uuid not null default gen_random_uuid(),
  source_key text not null,
  content_hash text not null,
  source_type text not null default 'chatgpt_conversation',
  source_conversation_id text,
  source_message_id text,
  item_type text not null,
  target_table text,
  target_id uuid,
  sync_status text not null default 'written' check (sync_status in ('written','duplicate_skipped','ignored','failed')),
  summary text,
  processed_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint ito_sync_logs_owner_source_key_unique unique(owner_id,source_key),
  constraint ito_sync_logs_owner_content_hash_unique unique(owner_id,content_hash)
);
create index if not exists ito_sync_logs_owner_processed_idx on public.ito_sync_logs(owner_id,processed_at desc);
create index if not exists ito_sync_logs_batch_idx on public.ito_sync_logs(sync_batch_id);
alter table public.ito_sync_logs enable row level security;
drop policy if exists "ito_sync_logs_select_own" on public.ito_sync_logs;
create policy "ito_sync_logs_select_own" on public.ito_sync_logs for select to authenticated using ((select auth.uid())=owner_id);
drop policy if exists "ito_sync_logs_insert_own" on public.ito_sync_logs;
create policy "ito_sync_logs_insert_own" on public.ito_sync_logs for insert to authenticated with check ((select auth.uid())=owner_id);
drop policy if exists "ito_sync_logs_update_own" on public.ito_sync_logs;
create policy "ito_sync_logs_update_own" on public.ito_sync_logs for update to authenticated using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);
grant select,insert,update on public.ito_sync_logs to authenticated;
