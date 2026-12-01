create unique index if not exists ito_social_posts_owner_id_id_uq on public.ito_social_posts(owner_id, id);

create table public.ito_social_likes (
  owner_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (owner_id, post_id),
  foreign key (owner_id, post_id) references public.ito_social_posts(owner_id, id) on delete cascade
);

create table public.ito_social_comments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null,
  author_contact_id uuid,
  author_name text not null default 'ITO',
  content text not null check (char_length(content) between 1 and 2000),
  commented_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb,
  canon_status text not null default 'fictional_extension' check (canon_status in ('established_canon','confirmed_in_chat','fictional_extension','draft')),
  source text not null default 'ito_authored',
  created_at timestamptz not null default now(),
  foreign key (owner_id, post_id) references public.ito_social_posts(owner_id, id) on delete cascade,
  foreign key (owner_id, author_contact_id) references public.ito_contacts(owner_id, id) on delete set null (author_contact_id)
);

create index ito_social_comments_post_idx on public.ito_social_comments(owner_id, post_id, commented_at);
create index ito_social_comments_owner_idx on public.ito_social_comments(owner_id, created_at desc);

alter table public.ito_social_likes enable row level security;
alter table public.ito_social_comments enable row level security;

create policy ito_social_likes_select_own on public.ito_social_likes for select to authenticated using ((select auth.uid())=owner_id);
create policy ito_social_likes_insert_own on public.ito_social_likes for insert to authenticated with check ((select auth.uid())=owner_id);
create policy ito_social_likes_delete_own on public.ito_social_likes for delete to authenticated using ((select auth.uid())=owner_id);

create policy ito_social_comments_select_own on public.ito_social_comments for select to authenticated using ((select auth.uid())=owner_id);
create policy ito_social_comments_insert_own on public.ito_social_comments for insert to authenticated with check ((select auth.uid())=owner_id);
create policy ito_social_comments_update_own on public.ito_social_comments for update to authenticated using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);
create policy ito_social_comments_delete_own on public.ito_social_comments for delete to authenticated using ((select auth.uid())=owner_id);

revoke all on public.ito_social_likes, public.ito_social_comments from anon;
grant select, insert, delete on public.ito_social_likes to authenticated;
grant select, insert, update, delete on public.ito_social_comments to authenticated;
