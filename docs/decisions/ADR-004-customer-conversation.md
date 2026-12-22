# ADR-004: Shared customer and conversation boundary
Status: Proposed. Depends on ADR-001, proposed ADR-002 and ADR-003.

CHUDUDI owns the canonical interaction read model and conversation assignment. InnSync remains authoritative for PMS records and OTA transport. Both UIs use the same conversation API. Provider-native messages remain traceable to their source. No direct PMS writes.

Customer identities are tenant-scoped and provider-namespace scoped. No cross-tenant merge or automatic name-based merge. A customer identity is not a login identity. Property access to a conversation does not imply access to every interaction of that customer. Verified identity links require evidence and audit; uncertain links remain separate.

Initial conversations have one resolved property and one channel/account/thread. Omnichannel customer timelines are authorized projections, not merged provider threads. Unresolved routing remains outside property-scoped conversations; ADR-005 adds a restricted tenant-level pre-routing queue for verified accounts. Unverified provenance or contradictory scope is quarantined. A property conversation is independent of booking and can have zero or more reservation links. Group-wide propertyless conversation inbox is deferred.

AI and humans share a single outbound command boundary. Assignment version is checked at dispatch; takeover invalidates queued AI commands but cannot retract a provider request already in flight. Unknown delivery outcome is reconciled before retry. No live sends in this proposal.

Open: native vs Chatwoot adapter, actual InnSync API, provider capability matrix, retention/consent policy, service principals, customer merge workflow and production authorization. No new vendor selected.
