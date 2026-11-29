# ITO OS

ITO's persistent personal-life system. This is the first implementation scaffold, not a deployed production app.

## Stack
- React + TypeScript + Vite
- Supabase Postgres, Auth, Storage and Realtime
- Lucide icons

## Local setup
1. Install Node.js 22+.
2. `npm install`
3. Copy `.env.example` to `.env.local` and fill in your Supabase project URL and publishable key.
4. Apply `supabase/migrations/0001_ito_os_core.sql` to the selected Supabase project.
5. `npm run dev`

## Security
- The browser uses only the Supabase publishable key.
- Never put a Supabase secret/service-role key in `VITE_*` variables.
- Tables are RLS-protected and scoped to `auth.uid()`.
- This scaffold intentionally has no anonymous/public read policy.

## Product principles
- ITO is ITO. Do not alias or rename the character.
- Preserve continuity: events are append-first; edits should retain timestamps and provenance.
- Separate canon/persona data from day-to-day life records.
- Clearly distinguish established canon, inferred continuity, and newly authored fiction.
- Do not fabricate real-world actions or imply background activity when no automation ran.

## Planned modules
Messages, contacts, timeline, journal, calendar, workbench, gallery, expenses, calls, music, collection, search, ITO's private thread.

## Next milestones
1. Connect the selected Supabase project and apply migration.
2. Add Auth and private single-owner bootstrap.
3. Implement timeline CRUD and event provenance.
4. Add storage uploads and realtime subscriptions.
5. Add Edge Functions for controlled AI-assisted record creation.
6. Connect GitHub and configure deployment.
