# ADR-005: Lead management and conversation-first InnSync inbox
Status: Proposed implementation design; product direction confirmed. Depends on ADR-001–004.

## Decision
CHUDUDI owns customer identity, opportunity lifecycle, marketing touches and the canonical conversation read model. InnSync owns guest and reservation lifecycle, availability, price and booking commands, including OTA transport. InnSync's existing inbox becomes a consumer of the shared conversation API with pre-booking and post-booking views; the exact UI/database migration depends on inspecting InnSync. Never create placeholder PMS guests or bookings merely to display a lead. Reservation IDs are optional links; conversations retain stable IDs and original messages through conversion.

Use tenant/property authorization and verified account-to-property mappings. For an authenticated group campaign whose property is not known, hold original source references in a restricted tenant-level routing queue; only an explicitly authorized tenant-wide router can resolve it to a mapped active property. No hotel receptionist sees an unresolved group inquiry by default. Unverified source, conflicting identity/scope or account mismatch is quarantined. If a customer asks about another property later, create a separately authorized opportunity/routing case; no silent reassignment of history or cross-tenant transfer.

A lead is a sales opportunity, not a person, message or booking. Repeat messages do not create a new lead by default; separate stays may have separate opportunities. A lead can have several conversations and verified reservation links. Mark conversion only after a verified PMS outcome, allow cancellation/adjustment without deleting historical conversion, and deduplicate reservation totals. Track advertising attribution as observed evidence, not guaranteed causation. A channel is where the message actually arrives; source campaign may be unknown. Attribution policy and reporting currency are separately versioned.

AI may qualify a lead, check live inventory/rates, prepare a quote or request a booking through an authorized domain command. Hotel policy determines approved automation and exceptions. Do not promise a room on cached information. Single outbound dispatch authority and human takeover remain ADR-004 requirements. No live booking or messaging enabled by this ADR.

Open: inspect actual InnSync Inbox, adapter authentication and endpoints; agree PII/retention, attribution policy, quote expiry and hotel booking/payment policy; implement migrations and shadow rollout.
