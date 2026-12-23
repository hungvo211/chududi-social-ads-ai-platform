# Shared services

A module may not build its own version of these.

| Service | What it gives every module | Where it stands |
|---|---|---|
| Identity | One set of IDs: organization, tenant, property, user | SQL prototype, [ADR-002](../docs/decisions/ADR-002-shared-core-tenancy.md) |
| Data access | Permission checks by workspace, property, purpose and data class | Partly in the prototype |
| Events | Reliable messages between InnSync and the platform | Contracts, [ADR-003](../docs/decisions/ADR-003-integration-event-contracts.md) |
| Approvals and AI runs | Policy gate, approval queue, budget, run log | Offline prototype, [ADR-006](../docs/decisions/ADR-006-shared-ai-runtime.md) |
| Tasks between departments | One board for work passed from one department to another | Not started |
| Owner overview | Decisions, exceptions, indicators, trace to source | Not started; the sandbox shows hotel work only |
