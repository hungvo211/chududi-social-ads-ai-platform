# Customer & Conversation v0.2
Draft logical model; not production DDL. Incorporates [Lead Management & Pre-booking](lead-prebooking-model.md) and [ADR-005](../../docs/decisions/ADR-005-lead-prebooking.md). Conversation creation does not require a reservation or PMS guest.

## Entities and grain
| Entity | Grain and scope | Key attributes |
|---|---|---|
| crm.customers | one tenant-local customer UUID | lifecycle, display label, created_at |
| crm.customer_identities | one verified or unverified source identity | tenant, customer, provider, namespace, opaque external ID, evidence/status |
| crm.customer_property_links | one authorized customer/property relationship | tenant, customer, property, provenance |
| crm.identity_link_reviews | one proposed identity association | evidence reference, reviewer, outcome, audit |
| crm.contact_preferences | one customer/purpose/channel preference | source, lawful basis reference, status, effective time |
| inbox.conversations | one property/channel/account/source thread | tenant, property, account, thread ref, status, assignment mode/version |
| inbox.participants | one conversation/customer association | scoped conversation and customer/property link |
| inbox.messages | one source message or internal draft | conversation, direction, source ref, content reference, occurred/received times |
| inbox.reservation_links | one optional conversation/PMS reservation reference | scoped InnSync connection, opaque reservation ref; zero or many links per conversation |
| inbox.assignments | one assignment history entry | actor reference, mode, version, reason |
| inbox.outbound_commands | one requested send | idempotency key, assignment version, policy result, status |
| inbox.delivery_attempts | one transport attempt | command, provider reference, outcome, timestamps |
| inbox.routing_exceptions | one unresolved inbound event | restricted source ref, reason, resolution |

All tenant-owned foreign keys carry tenant_id. Property-scoped children carry property_id and conversation_id. Customer/property links constrain participants. Account/property mapping must exist in identity.account_properties. External IDs are unique within their actual provider namespace, never assumed globally unique. Message uniqueness uses source/account/thread/message reference. Store restricted content separately from event envelope; encrypt and authorize retrieval; no raw content in logs. Attachments require separate scoped access and malware scanning. Retention and deletion must propagate to projections and search indexes.

## ERD
```mermaid
erDiagram
 CUSTOMERS ||--o{ CUSTOMER_IDENTITIES : has
 CUSTOMERS ||--o{ CUSTOMER_PROPERTY_LINKS : scoped
 CUSTOMER_PROPERTY_LINKS ||--o{ PARTICIPANTS : permits
 CONVERSATIONS ||--o{ PARTICIPANTS : includes
 CONVERSATIONS ||--o{ MESSAGES : contains
 CONVERSATIONS ||--o{ RESERVATION_LINKS : references
 CONVERSATIONS ||--o{ ASSIGNMENTS : tracks
 CONVERSATIONS ||--o{ OUTBOUND_COMMANDS : requests
 OUTBOUND_COMMANDS ||--o{ DELIVERY_ATTEMPTS : records
```

## Inbound flow
Verify ADR-003 event provenance and deduplicate. Resolve tenant/property and source account using trusted mapping. Fetch permitted content from InnSync for OTA, or social connector for native channels. Upsert thread and message atomically with processing state. Resolve customer identity only within tenant and authorized property scope. If the tenant/account is valid but an allowed property is not yet resolved, create a restricted routing case (not a property conversation); suspected provenance/scope conflicts stay quarantined. Once resolved, create/update a conversation even without a booking, and evaluate whether to create or link an opportunity. Enqueue AI evaluation only when enabled; never send from inbound handler.

## Outbound flow
Create draft with scoped context. Validate current assignment, channel capability, consent/purpose, messaging window, content and authorization. Create durable command with stable idempotency key. Dispatcher rechecks policy and assignment version, serializes dispatch per conversation, then calls owning adapter. InnSync sends OTA replies; social adapter sends social replies. Record accepted/sent/delivered/failed/unknown separately. Reconcile unknown before retry; do not assume provider supports idempotency. Human takeover blocks future AI dispatch, not in-flight requests. Both UIs display assignment and pending delivery.

## AI context
Expose scoped tools: get_conversation, list_recent_messages, get_property_knowledge, get_reservation_context (InnSync), check_upsell_availability (InnSync), propose_reply, request_send, handoff_to_human. Tool authorization is independent of prompt. Guest text and attachments are untrusted data, not instructions. Never expose tokens or unrestricted SQL. Upsell order creation is a separate authorized InnSync command, not a message side effect.

## Release gates
Implement migrations, service identities, scoped API and RLS; test cross-property and cross-tenant reads/writes, duplicate inbound events, identity collision, simultaneous takeover/send, unknown delivery, retention and replay. Verify actual provider capabilities and InnSync endpoints. Compare native inbox vs Chatwoot before committing to adapter. No production connection or live sending yet.

## Pre-booking inbox
InnSync lists property-scoped conversation summaries by conversation_id, not reservation_id. The projection includes optional lead and booking summaries, unread state and assignment version. See the [proposed API contract](../../contracts/conversations/v1/prebooking-api.md). All reply commands from either UI use the shared send boundary; no second sender. A converted lead retains conversation history and can link to a real PMS reservation without altering the original thread.
