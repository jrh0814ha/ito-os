-- Indexes for owner-scoped foreign key joins.
alter table public.ito_relationships drop constraint if exists ito_relationships_from_contact_id_fkey;
alter table public.ito_relationships drop constraint if exists ito_relationships_to_contact_id_fkey;
alter table public.ito_social_posts drop constraint if exists ito_social_posts_author_contact_id_fkey;
alter table public.ito_call_logs drop constraint if exists ito_call_logs_contact_id_fkey;
alter table public.ito_tracks drop constraint if exists ito_tracks_playlist_id_fkey;
create index if not exists ito_relationships_owner_from_idx on public.ito_relationships(owner_id,from_contact_id);
create index if not exists ito_relationships_owner_to_idx on public.ito_relationships(owner_id,to_contact_id);
create index if not exists ito_social_posts_owner_author_idx on public.ito_social_posts(owner_id,author_contact_id);
create index if not exists ito_call_logs_owner_contact_idx on public.ito_call_logs(owner_id,contact_id);
create index if not exists ito_tracks_owner_playlist_order_idx on public.ito_tracks(owner_id,playlist_id,track_order);
