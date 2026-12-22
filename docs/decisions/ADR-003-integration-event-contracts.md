# ADR-003: Governed source registry and versioned integration events

- Status: Proposed
- Date: 2026-12-22
- Depends on: accepted ADR-001 and proposed ADR-002 (Shared Core)

## Decision proposed

Use source-owned transactions and an outbox for changes that cross CHUDUDI/InnSync or other owning domains. Deliver at least once, verify provenance and tenant scope, record each event durably and consume idempotently. Do not claim exactly-once network delivery. Acknowledging an inbound event means it is durably accepted, not that the AI responded or an external command succeeded.

Use versioned JSON contracts. Start with three minimal InnSync events: inbound guest message, message delivery status and reservation change. Event payloads carry opaque source references; retrieve detailed message/booking content by an authenticated, scoped domain API if authorized. No guest text, attachments, payment details, credentials or raw provider payload in these event samples. A future source may extend the event registry under an explicit contract.

Use a separate command boundary for outbound messages and consequential PMS actions, with idempotency key, policy checks and outcomes. Channex remains in InnSync. Only one conversation send authority per channel; AI/human takeover must be enforced at send time.

Register data sources, assets, runs, classification and lineage before ingestion. Market Research observations stay separate from operational data; public/reference data requires an explicit access policy instead of a wildcard tenant. Exact retention, allowed uses and ingestion permissions are reviewed separately.

## Open items

Confirm actual InnSync API/event availability and source ID mappings, Channex message capabilities per channel, signing/mTLS choice, delivery adapter, retention periods, idempotency window and queue/retry settings. Database migrations and transport deployment must follow these decisions; no provider connections are enabled by this proposal.
