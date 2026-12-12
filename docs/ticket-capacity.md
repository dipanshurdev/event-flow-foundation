# Free ticket categories and capacity

Ticket categories reuse the existing `TicketCategory` model. No new columns or database migration are required. The organizer API accepts a category name, optional description, positive integer quantity, and optional sales window. It writes a zero price and INR currency; a client cannot choose a paid price. Sales times use the event timezone and must fit inside any event registration window and end no later than the event start.

## Capacity accounting

- The sum of category quantities reserves seats against the event capacity. Sold tickets remain part of the category's quantity, not an extra allocation.
- For events with existing registrations, the capacity check conservatively compares ticket allocations, recorded `soldCount`, and active ticketed registrations, then adds active registrations without a category. Cancelled registrations do not consume event capacity.
- An unset event capacity means unlimited. Events without ticket categories remain supported; existing active registrations still count if an organizer later adds a capacity limit.
- Category updates cannot set quantity below `soldCount`. Categories with sold tickets or registrations cannot be deleted.

All category creates, updates, deletes, reorders, and event capacity edits lock the parent Event row in their transaction. This serializes concurrent organizer allocations and capacity reductions. Existing database CHECK constraints remain in force, including `0 <= soldCount <= quantity` and nonnegative price.

## Future registration transaction

Public registration submission, participant management, and confirmation emails are not implemented. Ticket categories currently configure free inventory for organizers; they do not accept visitor reservations. When registration submission is added, it should use one PostgreSQL transaction, lock the Event row first, verify event capacity and the event's registration/sales windows, then conditionally increment inventory, for example:

```sql
UPDATE "TicketCategory"
SET "soldCount" = "soldCount" + $1,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "id" = $2
  AND "eventId" = $3
  AND "isActive" = TRUE
  AND "soldCount" + $1 <= "quantity"
RETURNING "id";
```

If no row is returned, the requested category is unavailable. The same transaction must create the registration and answers and recheck event-wide capacity while holding the event lock. The event lock establishes the same serialization point used by current ticket and event capacity mutations; the conditional update protects ticket stock if future code paths change.
