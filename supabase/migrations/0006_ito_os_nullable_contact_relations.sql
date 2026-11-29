alter table public.ito_social_posts drop constraint if exists ito_social_posts_author_same_owner_fk;
alter table public.ito_social_posts add constraint ito_social_posts_author_same_owner_fk foreign key(owner_id,author_contact_id) references public.ito_contacts(owner_id,id) on delete set null (author_contact_id);
alter table public.ito_call_logs drop constraint if exists ito_call_logs_contact_same_owner_fk;
alter table public.ito_call_logs add constraint ito_call_logs_contact_same_owner_fk foreign key(owner_id,contact_id) references public.ito_contacts(owner_id,id) on delete set null (contact_id);
