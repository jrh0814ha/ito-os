# ITO OS Data API Map

The app is a static HTML/CSS/JavaScript client using the Supabase JS Data API with the signed-in user's session and publishable key. It does not use a custom server. Never put a service-role or secret key in browser code.

## App-to-table mapping

| App | Table(s) | Primary fields |
|---|---|---|
| Messages | ito_messages | conversation_key, sender_name, recipient_name, content, sent_at, is_group |
| Journal | ito_journal | entry_date, title, content, mood, canon_status |
| Contacts | ito_contacts | name, relationship, profile |
| Calendar | ito_events | event_type, title, body, occurred_at, location_label, participants, canon_status |
| Timeline | ito_events | same event source, rendered chronologically |
| Work | ito_projects | title, description, status, progress, started_at, due_at, priority |
| Notes | ito_notes | title, content, category, is_pinned, reminder_at, tags |
| Social | ito_social_posts | author_contact_id, author_name, content, posted_at, visibility, media_ids |
| Wallet | ito_transactions | title, amount, currency, transaction_type, category, merchant, occurred_at |
| Calls | ito_call_logs | contact_id, contact_name, direction, started_at, duration_seconds, call_type |
| Music | ito_playlists + ito_tracks | playlist metadata and ordered tracks with artist, album and duration |
| Collection | ito_collections | title, description, category, creator, acquired_at, external_url |
| Places | ito_places | name, address, latitude, longitude, visited_at, category, rating |
| Health | ito_health_logs | metric, value_numeric/value_text, unit, measured_at |
| Thread | ito_relationships + ito_contacts + ito_events | directed relationship edges and linked people/events |
| Photos | ito_media | storage_path/data_base64, mime_type, caption, taken_at, album |

ito_records remains available as a flexible extension table, not the primary store for the apps above.

## Provenance

Domain records carry canon_status (established_canon, confirmed_in_chat, fictional_extension, draft), source (for example user_confirmed, chat_history, ito_authored, imported), and metadata. Defaults are fictional_extension and ito_authored. Only mark a record confirmed when its source supports that claim.

## API and security

- Read/write through supabase.from(table) in the authenticated browser client.
- RLS restricts each new table to owner_id = auth.uid().
- New domain tables grant CRUD to authenticated and revoke access from anon.
- Never expose the service-role key.
- Query only the app's own table, order by its date field, and limit result sets.
- Keep Base64 media small; migrate large media to object storage later.

## Browser CRUD helper

After authentication, the client exposes `window.itoApi` for application code and trusted automation workflows. It supports `list(table, options)`, `create(table, payload)`, `update(table, id, patch)`, and `remove(table, id)`. The helper uses the current authenticated session, injects the current owner ID on create, blocks unsupported table names, prevents owner ID changes on update, and relies on RLS as the final authorization boundary. No write controls are exposed in the user interface.

Example:

```js
const notes = await window.itoApi.list('ito_notes', { orderBy: 'updated_at' });
const note = await window.itoApi.create('ito_notes', {
  title: 'Example', content: 'Private note', is_pinned: false,
  canon_status: 'fictional_extension', source: 'ito_authored'
});
await window.itoApi.update('ito_notes', note.id, { is_pinned: true });
```


## Generated image archiving

Use `window.itoApi.saveGeneratedImage({ base64, mimeType, fileName, album, caption, takenAt })` after an image-generation result is available as a Base64 data URL or raw Base64 payload. It inserts a private row in `ito_media`, defaults the album to `ITO / Generated`, marks the entry as `fictional_extension` with source `image_gen`, and rejects payloads larger than 8 MB. For larger images, use object storage and save the object path instead. Image-generation outputs are not automatically discoverable by a scheduled task; the generated file bytes must be explicitly handed to this helper.

## App title consistency

The desktop label and `appWindowTitle` use the same display-name map: 工作、行事曆、日記、備忘錄、朋友圈、絲線、錢包、收藏、足跡、音樂、健康、通話、訊息、相簿、時間線.


## Sync ledger and deduplication

Table: `ito_sync_logs`. Each extracted source item must have a stable `sourceKey` and a normalized `contentHash` (SHA-256 recommended). Unique constraints on `(owner_id, source_key)` and `(owner_id, content_hash)` prevent repeated imports. Record each item with `window.itoApi.recordSyncItem({ sourceKey, contentHash, itemType, targetTable, targetId, status, summary, metadata })`. If `inserted:false`, do not write the target content again. A duplicate must be skipped, not updated. Use a stable source message identifier when available; otherwise hash normalized content plus its source date/type. Never hash only a generated timestamp.
