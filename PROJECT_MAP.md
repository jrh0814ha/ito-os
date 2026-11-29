# Project map

```text
ito-os/
├── index.html
├── styles.css
├── app.js
├── config.example.js
├── config.js                 # local only; ignored by Git
├── supabase/migrations/
│   ├── 0001_ito_os_core.sql
│   └── 0002_tighten_api_privileges.sql
├── README.md
└── .gitignore
```

## Data model
- ito_profiles: ITO identity, persona, world rules
- ito_contacts: recurring people and relationships
- ito_events: timeline, provenance and canon status
- ito_messages: private and group message history
- ito_journal: private diary and dated entries
- ito_media: metadata for Storage assets
- ito_records: extensible module records

All rows are owner-scoped through RLS and auth.uid().
