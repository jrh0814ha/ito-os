# ITO OS

ITO's persistent personal-life system. This is an early working scaffold, not a production deployment.

## Stack
- React + TypeScript + Vite
- Supabase Postgres, Auth, Storage and Realtime
- Lucide icons

## Local setup
1. Install Node.js 22+.
2. Clone this repository and run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env.local`.
5. Ensure the Supabase Data API is enabled and `public` is listed under exposed schemas in Project Settings → API.
6. Confirm Email Auth is enabled in Authentication → Providers. Configure the Site URL and allowed redirect URLs for your local and deployed app.
7. Run `npm run dev`.

## Database
Migrations are stored in `supabase/migrations`. The initial core schema and API privilege hardening have already been applied to the ITO OS Supabase project. For a fresh environment, apply migrations in numerical order.

## Security
- The browser uses only the Supabase publishable key.
- Never put a Supabase secret/service-role key in `VITE_*` variables or commit `.env.local`.
- Tables are RLS-protected and scoped to `auth.uid()`.
- Anonymous table privileges are revoked; authenticated CRUD remains subject to RLS.
- The app currently supports email/password sign-in and sign-up.
- This scaffold intentionally has no anonymous/public read policy.

## Current working slice
- Email/password authentication via Supabase Auth
- Automatic ITO profile bootstrap after sign-in
- Persistent timeline read/create using `ito_events`
- Canon status and event source are stored with each timeline entry

## Product principles
- ITO is ITO. Do not alias or rename the character.
- Preserve continuity: events are append-first; edits should retain timestamps and provenance.
- Separate canon/persona data from day-to-day life records.
- Clearly distinguish established canon, inferred continuity, and newly authored fiction.
- Do not fabricate real-world actions or imply background activity when no automation ran.

## Planned modules
Messages, contacts, timeline, journal, calendar, workbench, gallery, expenses, calls, music, collection, search, ITO's private thread.

## Next milestones
1. Configure Data API exposure and Auth redirect URLs.
2. Run the app locally and test account verification/sign-in.
3. Add timeline edit/delete with audit history.
4. Implement contacts and journal CRUD.
5. Add private Storage buckets and upload policies.
6. Add Edge Functions for controlled AI-assisted record creation.
7. Configure deployment (Vercel or GitHub Pages).
