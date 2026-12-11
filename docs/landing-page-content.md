# Event landing page content

Landing page data uses the existing `EventSection` table. Each visible section stores its discriminator and a versioned JSON document in `content`:

```json
{
  "version": 1,
  "kind": "about",
  "data": { "body": "A description of the event." }
}
```

`title` and `sortOrder` stay in their existing database columns. The builder sorts by `sortOrder` (then creation time as a stable tie breaker); reordering writes `100`, `200`, `300`, and so on. It does not depend on the request array's order after saving.

Supported `kind` values and their `data` shapes:

- `about`: `{ "body": string }`
- `schedule`: `{ "items": [{ "id": UUID, "time": string, "title": string, "description": string }] }`
- `speakers` / `sponsors`: `{ "items": [{ "id": UUID, "name": string, "role": string, "description": string, "imageUrl": string, "link": string }] }`
- `venue`: `{ "address": string, "details": string, "mapUrl": string }`
- `faqs`: `{ "items": [{ "id": UUID, "question": string, "answer": string }] }`
- `contact`: `{ "email": string, "phone": string, "website": string, "message": string }`

The `EventSection.type` enum stays aligned with the kind: About uses `RICH_TEXT`, Schedule uses `SCHEDULE`, Venue uses `LOCATION`, FAQs use `FAQ`, and Speakers, Sponsors, and Contact use `CUSTOM`. Zod validates each document before writing and again before public rendering. Text is rendered as text; no HTML is interpreted.

Theme settings use one reserved `CUSTOM` row per event with the title `__eventflow_page_theme__`, `sortOrder: -1`, and content `{ "version": 1, "kind": "page-theme", "data": { "background": "#ffffff", "foreground": "#17231f", "accent": "#245e4c", "font": "sans" } }`. The theme route locks the parent Event row while finding or creating this record, so simultaneous first saves cannot create two theme rows. Section CRUD and public section rendering always exclude this reserved row.
