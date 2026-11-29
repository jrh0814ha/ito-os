-- Ensure relationships never cross user ownership boundaries.
create unique index if not exists ito_contacts_owner_id_id_uq on public.ito_contacts(owner_id,id);
create unique index if not exists ito_playlists_owner_id_id_uq on public.ito_playlists(owner_id,id);
alter table public.ito_relationships add constraint ito_relationships_from_same_owner_fk foreign key(owner_id,from_contact_id) references public.ito_contacts(owner_id,id) on delete cascade;
alter table public.ito_relationships add constraint ito_relationships_to_same_owner_fk foreign key(owner_id,to_contact_id) references public.ito_contacts(owner_id,id) on delete cascade;
alter table public.ito_social_posts add constraint ito_social_posts_author_same_owner_fk foreign key(owner_id,author_contact_id) references public.ito_contacts(owner_id,id) on delete set null (author_contact_id);
alter table public.ito_call_logs add constraint ito_call_logs_contact_same_owner_fk foreign key(owner_id,contact_id) references public.ito_contacts(owner_id,id) on delete set null (contact_id);
alter table public.ito_tracks add constraint ito_tracks_playlist_same_owner_fk foreign key(owner_id,playlist_id) references public.ito_playlists(owner_id,id) on delete cascade;
