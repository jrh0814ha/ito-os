alter table public.ito_media
  add column if not exists file_name text,
  add column if not exists mime_type text,
  add column if not exists data_base64 text,
  add column if not exists storage_backend text not null default 'base64'
    check (storage_backend in ('base64','r2','supabase_storage'));

comment on column public.ito_media.data_base64 is 'Base64-encoded image payload for the initial inline storage backend; migrate to object storage later.';
comment on column public.ito_media.storage_backend is 'Storage abstraction: base64 initially, R2 or Supabase Storage later.';
