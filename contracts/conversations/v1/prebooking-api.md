# CHUDUDI ↔ InnSync Pre-booking contract (proposal)
These are proposed operation names, not deployed endpoints. All authenticated actor/service grants, tenant, property, account/connection and object ownership are checked on server; never trust scope from query/body alone. IDs are opaque and examples synthetic.

| Operation | Owner | Contract |
|---|---|---|
| listConversationSummaries | CHUDUDI | property filter, cursor, optional lead/booking filter; returns canonical conversation_id, channel, customer label, lead refs/stages, reservation summaries (possibly []), assignment mode/version, unread version, updated_at |
| getConversation | CHUDUDI | conversation_id; scoped paginated messages and optional lead/reservation links |
| markConversationRead | CHUDUDI | conversation_id + actor + observed message/version; per-actor read state, no global unread overwrite |
| takeOver/releaseConversation | CHUDUDI | expected_assignment_version; returns new version or stale conflict |
| submitReply | CHUDUDI | conversation_id, expected_assignment_version, content_ref, request idempotency key; accepted command is not delivered |
| getAvailabilityAndQuote | InnSync | property, stay, party, currency; live price/availability, expiry, terms/version or unavailable |
| submitBookingIntent | CHUDUDI | lead_id, property, quote ref/version, consent/required guest details via protected API, idempotency key; invokes owning InnSync command after policy |
| createReservation/getCommandStatus | InnSync | authenticated scoped command and idempotency key; returns pending/confirmed/rejected/unknown plus opaque reservation ref on confirmation |
| resolveRoutingCase | CHUDUDI | case ID, expected version, mapped property; tenant-wide routing grant required |

Example summary before booking: {"conversation_id":"conv-example-1","channel":"social","lead_refs":[{"id":"lead-example-1","stage":"qualified"}],"reservations":[],"assignment":{"mode":"ai","version":2},"unread_version":12}. Conversion adds a verified reservation summary to this same UUID, not a new conversation. IDs illustrative, not UUID test fixtures.

Synchronization: adapter consumes authorized change notifications via ADR-003 outbox/inbox principles (new conversation/lead event types need separate versioned schema before implementation). Notification carries references/version, not raw guest details. App fetches current scoped summaries; ignores stale versions, reconciles gaps and paginates with stable order; initial sync and cursor recovery fetch canonical read model. For existing OTA inbox use a migration mapping rather than dual senders. InnSync reservation.changed is a refresh trigger; verify actual booking status and correlation before conversion. A lost HTTP response after booking submit is unknown; query command status/reconcile before retry. Missing endpoints/capabilities fail closed to human assistance.

Permissions: inbox.read, inbox.reply, inbox.assign, crm.lead.read, crm.lead.manage, crm.route.resolve, hospitality.quote.read, hospitality.booking.request (proposed codes pending registry). PII/marketing attribution require separate field/purpose controls. No real provider calls in this proposal.

## Planned acceptance
1. Facebook/site chat with mapped property and no booking appears in the same InnSync inbox.
2. OTA guest with reservation appears once; no duplicate lead by routine support message.
3. Duplicate delivery and concurrent intake do not duplicate message/opportunity for the same resolved intake.
4. Shared campaign unresolved property is visible only to authorized router, and resolves once.
5. Unmapped/contradictory account is quarantined, not guessed.
6. Hotel B staff cannot see A's lead or group routing queue.
7. Quote expiry/inventory change blocks stale booking.
8. Confirmed booking links existing conversation without replacing history.
9. Unknown booking outcome reconciles before retry; duplicate confirmation links once.
10. Cancellation updates verified booking status and net booked value, retains original conversion.
11. Missing campaign metadata is unattributed; repeat messages do not multiply attribution touches.
12. Human takeover blocks pending AI reply, with in-flight status visible.
13. Multiple threads/lead links to same reservation count one credited conversion.
14. Out-of-order change notification cannot overwrite newer state.
15. Existing booking-only inbox migration preserves OTA history and only one sender.
