# EventFlow database schema

This document reflects `prisma/schema.prisma` and the checked-in migrations. PostgreSQL is the database provider. The schema has eight models: the original event and registration foundation plus the later `OrganizationSession` model for authentication.

## Models

### Organization

An organization account and event owner. Fields: UUID `id`, `name`, unique `email`, `passwordHash`, optional `phone` and `logo`, unique `slug`, optional `description`, and `createdAt`/`updatedAt`. Password hashes are private and must never be included in public queries.

### OrganizationSession

A server-side login session. Stores UUID `id`, `organizationId`, unique SHA-256 `tokenHash`, `expiresAt`, and `createdAt`. The raw cookie token is not stored in this table. Organization deletion cascades to its sessions.

### Event

An event owned by one organization. Includes title, unique slug, category, optional description/banner/logo/venue/organizer/contact details, `eventMode`, optional capacity, draft/published/cancelled/completed status, event start/end timestamps, registration opening/closing timestamps, timezone, and timestamps. `organizationId` is indexed and references `Organization` with `RESTRICT` deletion, preventing accidental organization deletion while events remain. Status/start time is indexed.

### EventSection

One configurable landing page section belonging to an event. Stores enum `type`, optional `title`, JSONB `content`, stable integer `sortOrder`, and timestamps. Indexed by `(eventId, sortOrder)`. Sections cascade when their event is deleted. The page theme is currently encoded in a reserved section row; see [landing-page-content.md](landing-page-content.md).

### RegistrationField

A configurable event form field. Stores a server-generated field `key`, `label`, optional description, `RegistrationFieldType`, required flag, JSONB options, order, and timestamps. The builder stores versioned placeholder and choice data in the existing JSONB options column. `(eventId, key)` is unique; `(id, eventId)` is unique to support same-event answer foreign keys. Indexed by `(eventId, sortOrder)`. Fields cascade with an event. Visitor submissions and answer writes are not implemented.

### TicketCategory

A ticket inventory model with name, description, decimal price (default zero), currency (default INR), quantity, sold count, active flag, order, optional sales dates, and timestamps. The organizer UI/API manages free categories. `(eventId, name)` is unique; `(id, eventId)` is unique for same-event registration references. Indexed by `(eventId, sortOrder)`. Ticket categories cascade with their event, but a category referenced by a registration cannot be deleted because that reference uses `RESTRICT`. Capacity checks serialize through a parent-event row lock; see [ticket-capacity.md](ticket-capacity.md).

### Registration

A participant record foundation with event, optional ticket category, unique registration code, participant name/email, status, registration time, and timestamps. Indexed for event/date, event/status, event/email, ticket category/event, and email lookups. Event deletion is restricted while registrations exist. Its composite ticket category foreign key ensures that a selected ticket category belongs to the same event.

### RegistrationAnswer

A JSONB answer linking one registration to one registration field. `(registrationId, registrationFieldId)` is unique. Composite foreign keys include `eventId`, ensuring the registration and field belong to the same event. Deleting a registration cascades to its answers; deleting a field with answers is restricted.

## Relationships

```mermaid
erDiagram
  Organization ||--o{ Event : owns
  Organization ||--o{ OrganizationSession : has
  Event ||--o{ EventSection : contains
  Event ||--o{ RegistrationField : defines
  Event ||--o{ TicketCategory : offers
  Event ||--o{ Registration : receives
  TicketCategory o|--o{ Registration : selected_for
  Registration ||--o{ RegistrationAnswer : has
  RegistrationField ||--o{ RegistrationAnswer : answered_by
```

`Registration.ticketCategoryId` is optional. Each registration has exactly one event; each answer references a registration and a field from that same event.

## Important constraints and indexes

- UUID primary keys on every model.
- Unique organization email and slug; unique event slug; unique registration code; unique ticket name within an event; unique registration field key within an event; unique answer per registration/field pair.
- Composite unique keys and foreign keys enforce that tickets and form fields referenced by registrations/answers belong to the same event.
- Database CHECK constraints in the initial migration require positive event capacity when set, valid event and registration date ranges, nonnegative ticket quantity and price, `0 <= soldCount <= quantity`, and valid ticket sales date ordering.
- Foreign-key deletion rules preserve participant data: registrations prevent event deletion, and registrations prevent referenced ticket category deletion. Child event sections and registration fields cascade from their event.
- Registration query indexes cover event/date, event/status, and event/email; ticket category references and answer relations are also indexed.

## Organization data isolation

The database associates an event with `Event.organizationId`. Application authorization must derive that ID from the authenticated server-side session and include it in event reads, updates, and deletes. Public pages query by slug and `PUBLISHED` status and select only fields required for rendering. Database foreign keys enforce record consistency; they do not replace application authorization.

## Scope note

Registration and ticket models exist. Dynamic registration field management, public field preview, and organizer-side free ticket categories are implemented. Public registration submission and answer storage, ticket purchasing, participant management, confirmation pages and emails, and CSV export are not implemented in the current app.
