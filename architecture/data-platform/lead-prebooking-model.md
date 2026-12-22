# Lead Management & Pre-booking v0.1
Status: logical model; implementation pending. See ADR-005 and prebooking-api.md in contracts/conversations/v1.

## Ownership and grain
| Entity | Grain | Required scope and attributes |
|---|---|---|
| crm.leads | one commercial opportunity | tenant, property, customer, lead UUID, stage, stage_version, opened_at, desired stay/party if provided, owner, closure reason |
| crm.lead_conversations | one lead / conversation association | tenant, property, lead and conversation; customer must be an authorized participant |
| crm.lead_stage_events | one transition | lead, prior/new stage, actor, reason, occurred_at, version, idempotency/source reference |
| crm.lead_attributions | one observed campaign touch on an opportunity | tenant/property, lead, channel, source/medium, connection/account, campaign/ad/click opaque IDs when permitted, observed_at, evidence type, confidence/status |
| crm.customer_guest_links | one verified customer ↔ PMS guest mapping | tenant/property/customer, InnSync connection, opaque guest ID, source evidence/status |
| crm.lead_reservation_links | one opportunity ↔ confirmed PMS reservation link | tenant/property/lead, connection, opaque reservation reference, status, linked_at, verification/provenance |
| crm.booking_intents | one booking request | tenant/property, lead, command reference, idempotency key, quote ref/version, status (draft/pending/confirmed/rejected/unknown), confirmation evidence |
| crm.prebooking_quotes | one quote version | tenant/property, lead, PMS quote or rate reference, dates, room/rate basis, currency, total, expiry, availability timestamp, terms reference; not inventory |
| inbox.routing_cases | one verified but unresolved account/thread inquiry | tenant and account, stable source thread/ref, state/version, allowed property candidates from mapping, reason, restricted content ref, resolver/audit |

All keys and link tables use scoped FKs; customer/property membership and account/property mapping checked server-side. No null property loophole: routing_cases alone has tenant-wide restricted access before resolution. A lead's property is non-null. For a group inquiry with ambiguous property, route first; no propertyless lead exposed to hotel staff. Atomic route resolution binds the case/version to one property thread exactly once; duplicates resume same resolution. Suspected cross-tenant/conflicting events go to security quarantine, never routing. Identity links are scoped by connection/provider namespace; raw click IDs, message bodies, guest details and payment details are restricted and not in logs/events. No direct PMS writes.

## Lead lifecycle
new → qualifying → qualified → quoted → booking_pending → converted
Active stages can move to lost or closed; reopen through an audited transition or create a new opportunity for a different stay. Quotes can expire → qualified; failed booking returns to qualified/quoted as applicable. Pending/unknown booking requests are reconciled first; no duplicate submit. Converted is supported by a verified PMS reservation (not AI assertion); booking cancellation changes linked reservation status and commercial reporting; a recovered sale follows a new audited opportunity or link, never erases historical conversion.

One customer may have multiple leads over time. Repeated inbound messages deduplicate using integration inbox and provider IDs; server selects an existing compatible opportunity or asks for review when ambiguous. Routine OTA post-booking messages do not automatically create sales leads. A reservation can be linked to multiple conversations and leads for operational context, but reporting assigns at most one credited conversion per reservation under an explicit attribution policy. Distinguish bookings created, cancellations, net booked value and recognized revenue; do not equate booking with collected cash or revenue. Use decimal monetary amounts with source currency and timing. Unattributed leads are retained; a campaign touch is not proof of cause.

```mermaid
erDiagram
 CUSTOMERS ||--o{ LEADS : opens
 CUSTOMER_PROPERTY_LINKS ||--o{ LEADS : permits
 LEADS ||--o{ LEAD_CONVERSATIONS : has
 CONVERSATIONS ||--o{ LEAD_CONVERSATIONS : links
 LEADS ||--o{ LEAD_STAGE_EVENTS : records
 LEADS ||--o{ LEAD_ATTRIBUTIONS : observes
 LEADS ||--o{ PREBOOKING_QUOTES : receives
 LEADS ||--o{ BOOKING_INTENTS : requests
 LEADS ||--o{ LEAD_RESERVATION_LINKS : converts
 CUSTOMERS ||--o{ CUSTOMER_GUEST_LINKS : maps
```

## Day-one InnSync experience
Existing inbox UI adds All, Pre-booking, Booking and Post-stay filters based on authorized conversation summaries and verified reservation status; no fake reservations. Conversation can be opened with only its canonical UUID. Show channel, display label, optional lead stage, assignment, unread state, optional reservation summaries and observed campaign source if permitted. Record booking intent and use InnSync booking workflow; on verified result link reservation and guest and update lead, keeping history and unread state. Both UIs read the same assignment and enqueue through the same gateway. Existing OTA conversations must be mapped by provider thread/source IDs before enabling unified sending; reconcile counts, duplicates and pending sends; a shadow/read-only rollout precedes switching write authority.
