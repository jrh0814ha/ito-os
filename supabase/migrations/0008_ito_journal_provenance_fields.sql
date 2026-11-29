alter table public.ito_journal add column if not exists source text not null default 'ito_authored', add column if not exists metadata jsonb not null default '{}'::jsonb;
