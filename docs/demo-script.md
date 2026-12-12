# EventFlow demo script (3–5 minutes)

Use a disposable development database and a test organization created through `/signup`. No verified test credentials currently exist, so do not reuse personal or production credentials. Organizer form configuration and free ticket capacity management are implemented. Visitor registration submission, ticket purchase, attendee management, and confirmation emails are not implemented; do not present the project as a complete registration system.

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

## 5. Configure a dynamic registration form — works

- **Click:** From the event list, open **Form builder**. Add a field, choose its type, edit the label/help/placeholder, mark it required, and add choices for a dropdown, radio, or checkbox group. Reorder fields and save.
- **Show:** The live preview updates while you edit. Open the published event page to show its fields in saved order.
- **Say:** “Field definitions use the existing RegistrationField table. The public page renders them, but it does not save visitor responses yet.”

## 6. Configure free ticket categories and capacity — works

- **Click:** Open **Tickets** from the event list or **Ticket categories** from event editing. Create two free categories with quantities and optional sales dates.
- **Show:** Category quantity, sold and remaining counts, total allocated tickets, event capacity, and remaining event capacity. Try reducing event capacity below allocations to show the server rejection.
- **Say:** “Category allocations and event capacity edits serialize on the event row, so concurrent organizer changes cannot over-allocate seats.”

## 7. Publish the event — works

- **Click:** Open the event edit form, change status to Published, and save.
- **Show:** The event becomes publicly available.
- **Say:** “Only published events are visible from the public event route.”

## 8. Open the public event page — works

- **Click:** Visit `/events/<event-slug>`.
- **Show:** Event details, saved sections, theme, and Register button; then visit a draft event URL to show its 404.
- **Say:** “The server selects only renderable fields for a published event; private organization and session data are not returned.”

## 9. Register as a visitor — not implemented

- **Click:** The event page displays the configured fields as an interactive preview, but there is no submit action.
- **Show:** Do not claim that visitor answers are saved or create a registration.
- **Say:** “The public form submission endpoint is a separate milestone; this demo shows the organizer’s saved form configuration.”

## 10. Show the confirmation page or email — not implemented

- **Click:** No confirmation page or confirmation email exists.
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
