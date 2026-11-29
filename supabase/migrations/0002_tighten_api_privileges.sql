-- Tighten ITO OS Data API privileges.
-- RLS policies remain the row-level boundary; grants restrict which roles can reach tables.
revoke all privileges on table
  public.ito_profiles,
  public.ito_contacts,
  public.ito_events,
  public.ito_messages,
  public.ito_journal,
  public.ito_media,
  public.ito_records
from anon;

revoke truncate, references, trigger on table
  public.ito_profiles,
  public.ito_contacts,
  public.ito_events,
  public.ito_messages,
  public.ito_journal,
  public.ito_media,
  public.ito_records
from authenticated;

create index if not exists ito_contacts_owner_idx on public.ito_contacts(owner_id);
create index if not exists ito_media_owner_idx on public.ito_media(owner_id);

alter default privileges for role postgres in schema public
  revoke all on tables from anon;
alter default privileges for role postgres in schema public
  revoke truncate, references, trigger on tables from authenticated;
