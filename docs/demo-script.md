# EventFlow demo script (3–5 minutes)

Use a disposable development database and a test organization created through `/signup`. No verified test credentials currently exist, so do not reuse personal or production credentials. The current app has no registration or ticket workflows; those assignment steps are called out below and should not be represented as working.

## 1. Organization signup and login — works

- **Click:** Open `/signup`, enter an organization name, email, and a strong password; submit. Sign out and sign in at `/login`.
- **Show:** Account creation, login, and the protected dashboard redirect when signed out.
- **Say:** “Organizations create their own accounts. Passwords are bcrypt hashes, and login uses a server-side session in an HttpOnly cookie.”

## 2. Dashboard overview — works

- **Click:** After login, inspect `/dashboard` and the Events navigation.
- **Show:** Event counts, upcoming events, and the event list scoped to the signed-in organization. Empty states are expected on a fresh account.
- **Say:** “The dashboard reads real database records and derives the organization scope from the session.”

## 3. Create an event — works

- **Click:** Choose **Create event**, enter required event details and dates, and save as Draft.
- **Show:** Validation, generated public slug, and saved draft in the event list.
- **Say:** “New events are not silently published; ownership comes from the session.”

## 4. Build and customize its landing page — works

- **Click:** Open **Page builder** for the event. Add About, Schedule, Speakers, Sponsors, Venue, FAQs, or Contact; edit content, reorder with the controls, and change theme settings.
- **Show:** Save, reload to demonstrate persisted order/content, and inspect the preview.
- **Say:** “Typed, versioned JSON documents live in EventSection.content, while sortOrder stores a stable order.”

## 5. Configure a dynamic registration form — not implemented

- **Click:** No working UI/API is available for this step.
- **Show:** The database has RegistrationField and RegistrationAnswer foundation models only.
- **Say:** “Dynamic registration form management is a remaining milestone; I’m not presenting it as implemented.”

## 6. Configure free ticket categories and capacity — not implemented

- **Click:** No ticket-category management UI/API is available.
- **Show:** The TicketCategory model supports quantity, sold count, price, and currency, but no organizer workflow uses it.
- **Say:** “Ticket inventory is represented in the schema, but ticket setup and sales are not implemented.”

## 7. Publish the event — works

- **Click:** Open the event edit form, change status to Published, and save.
- **Show:** The event becomes publicly available.
- **Say:** “Only published events are visible from the public event route.”

## 8. Open the public event page — works

- **Click:** Visit `/events/<event-slug>`.
- **Show:** Event details, saved sections, theme, and Register button; then visit a draft event URL to show its 404.
- **Say:** “The server selects only renderable fields for a published event; private organization and session data are not returned.”

## 9. Register as a visitor — not implemented

- **Click:** The Register button currently leads to an informational placeholder; there is no registration form.
- **Show:** Do not submit a visitor registration.
- **Say:** “Visitor registration is planned but not part of the working app yet.”

## 10. Show the confirmation page — not implemented

- **Click:** No confirmation page exists.
- **Show:** Nothing; do not fabricate a registration.
- **Say:** “A confirmation flow depends on the unimplemented registration workflow.”

## 11. Return to organizer dashboard — works

- **Click:** Navigate back to `/dashboard` while signed in.
- **Show:** The organizer’s dashboard remains protected by the server-side session.
- **Say:** “Organizer pages require an authenticated organization session.”

## 12. View participants and export CSV — not implemented

- **Click:** No participant list or export action exists.
- **Show:** The dashboard registration metrics are database-backed summaries, not an attendee management screen.
- **Say:** “Participant management and CSV export are still to be implemented.”
