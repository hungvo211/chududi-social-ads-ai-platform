# Data governance & integration model v0.1

Status: draft candidate. Builds on ADR-001 and the proposed Shared Core in ADR-002. [ADR-003](../../docs/decisions/ADR-003-integration-event-contracts.md) is proposed, not accepted.

## Logical tables and grain

| Domain/table | Grain | Required links / important attributes |
|---|---|---|
| governance.data_sources | one approved source/connection context | source_id, owning domain, source system/instance, tenant or governed reference scope, connection_id when applicable, collection method, status, owner |
| governance.data_assets | one versioned dataset/API data product | asset_id, source_id, domain, schema version, classification, allowed purpose, owner, retention-policy reference, access policy |
| governance.data_runs | one ingestion/transform run | run_id, source_id, asset_id, started/finished time, status, rows, error category, watermark, code/contract version |
| governance.lineage_edges | one source-to-output relationship for a run | upstream/downstream asset/version, run_id, transform reference |
| governance.retention_policies | one approved policy version | data class, owner, allowed purpose, retention/delete/export rules, review and effective dates; no assumed periods |
| integration.outbox_events | one locally committed domain event | event_id, envelope, state, occurred_at, published_at, attempt schedule; committed with owning business change |
| integration.inbox_events | one verified inbound event per consumer | consumer, event_id, source, tenant/property, payload digest, received_at, processing state, outcome |
| integration.processing_attempts | one attempt per event | event/consumer, attempt number, started/finished, result, safe error code, retry time |
| integration.command_requests | one validated outbound command | command_id, idempotency key, target connection/scope, policy decision, correlation ID, status and safe result reference |
| integration.reconciliation_runs | one scoped reconciliation run | source, watermark, expected/actual counts, unresolved references, outcome |

These names/fields describe grain, not final DDL. Scope belongs on every tenant-owned record. Reference/public data gets an explicit governed access scope and asset classification, not a missing tenant ID as an authorization bypass. Finance and HR retain separate ownership and restricted access. Row-level access checks, retention enforcement and runtime roles need implementation.

## Reliable event lifecycle

```mermaid
sequenceDiagram
 participant S as Source domain
 participant O as Source outbox
 participant G as CHUDUDI event gateway
 participant B as Durable inbox
 participant W as Domain worker
 participant A as Owning API
 S->>O: Commit domain change and event in one transaction
 O->>G: Authenticated event delivery / retry
 G->>G: Verify source, scope, schema and mappings
 G->>B: Persist unique consumer/event ID + digest
 B-->>G: Accepted or known duplicate
 G-->>O: Acknowledge durable acceptance
 B->>W: Process pending event
 W->>A: Fetch scoped context or submit validated command
 A-->>W: Result / safe outcome reference
 W->>B: Mark processed, retry or quarantine
```

- Producer assigns a globally unique event_id once and reuses it across retries. Store immutable semantic content. The producer must not publish before local commit; delivery metadata such as published_at is set once when the envelope is first emitted and reused.
- Verify transport authentication and tenant/connection ownership independently of claims in the event. A valid JSON schema is not proof of authorization. Canonical organization/tenant/property IDs must be established during onboarding and validated against Shared Core; unknown or contradictory mapping is quarantined. Do not route by user-entered hotel name.
- Deduplicate by consumer and event_id, binding the stored event to producer, scope and a stable canonical payload digest. Same ID with different contents or provenance is a conflict requiring investigation. Reconcile producer event count/status as needed. Provider-native inbound deduplication occurs at the source connector.
- Workers should atomically persist internal effects and processed state where feasible. External actions require a separate command, stable idempotency key and provider-specific reconciliation before retry when outcome is unknown. Never claim exactly-once delivery or blindly resend a payment, booking or guest message.
- Where a producer has a monotonic aggregate version, use it to detect stale or missing state. For message events, ordered delivery is not guaranteed; fetch canonical context from source and preserve source timestamps and IDs. No trustworthy ordering key means do not overwrite newer data based only on arrival time.
- For permanent errors, record safe error code and quarantine; retry transient faults with bounded backoff; support reconciliation and operator replay without bypassing authorization or deduplication.
- Inbound event handlers do not send AI replies directly. Conversation processing creates a proposed reply or validated command; the send step rechecks current human/AI assignment, channel capability, messaging window, permission and idempotency.
- Delivery status distinguishes accepted by provider from delivered to guest; not all providers emit delivery confirmation. Only turn a status into a UI claim if supported by evidence.

## Initial contracts

See [event contract v1](../../contracts/events/v1/README.md). Intended source: InnSync. All sample IDs are fictitious; actual InnSync endpoints and Channex feature access are not established in this repository.

| Event | Producer | Consumer objective |
|---|---|---|
| hospitality.message.received | InnSync | Create/update shared conversation, fetch permitted content, enqueue AI if enabled |
| hospitality.message.delivery_updated | InnSync | Reconcile outgoing delivery attempt status without assuming delivery |
| hospitality.reservation.changed | InnSync | Invalidate cached PMS context, refresh scoped read model/analytics |

For social messages, CHUDUDI's native social connector will publish a separate versioned event using the same envelope principles. For paid ad or upsell actions, commands/results require separate policy contracts.

## HMIS and future data products

Register sources with collection/usage rights, observation granularity and permitted purpose. HMIS price observations include observed_at, collected_at, stay_date, comparison room/rate basis, currency, source_id, research_run_id and optional raw_payload_ref under retention controls. Observed availability is not verified inventory or realized occupancy; preserve uncertainty and method. Gold aggregates and raw retention must be designed separately according to volume and approved HMIS policy. Operations, Finance and HR introduce domain-specific assets and metrics with ownership and sensitivity rather than reusing hospitality tables.

## Release gate

1. Agree canonical property and source ID mapping with InnSync.
2. Confirm provider feature/permission matrix, message fetch/reply and authentication contract.
3. Build DB migrations and scoped API/event handlers; add tests for duplicates/conflicts, tenant mismatch, out-of-order events, failed delivery and replay; implement outbox/inbox durability and retention.
4. Test in a sandbox with synthetic events before a limited real hotel pilot. No live sending or booking writes until authorized and validated.
