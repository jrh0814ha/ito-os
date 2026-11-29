# Project map

```text
ito-os/
├── src/
│   ├── App.tsx                 # Phone shell and module navigation
│   ├── main.tsx                # React entry
│   ├── styles.css              # Graphite / slate visual system
│   └── lib/supabase.ts         # Supabase browser client (publishable key only)
├── supabase/migrations/
│   └── 0001_ito_os_core.sql    # Core tables + owner-scoped RLS
├── .env.example
└── README.md
```

## Data model
- `ito_profiles`: ITO identity, persona, world rules
- `ito_contacts`: recurring people and relationships
- `ito_events`: canonical timeline, provenance and canon status
- `ito_messages`: private and group message history
- `ito_journal`: private diary and dated entries
- `ito_media`: metadata for Storage assets
- `ito_records`: extensible module records (calendar, work, spending, calls, music, collections)

All rows are owner-scoped. A later AI writer should use an authenticated server-side function and validate `owner_id`; it must never accept arbitrary owner IDs from an untrusted browser.
