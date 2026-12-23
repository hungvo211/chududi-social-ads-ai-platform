# ADR-007: Platform monorepo and unified data system

Status: Proposed, accepted when merged
Date: 2026-12-23
Depends on: ADR-001 to ADR-006. Amends: ADR-001

## Decision

1. This repository becomes the CHUDUDI platform. Client Management, which includes ads and guest messages, is one module owned by Client Delivery.
2. Data is one **unified system**, not one database for everything. Databases may be separate; identifiers, catalog, permissions and sharing rules are common.
3. Stores are separated by ownership: client data, CHUDUDI internal data, market data. Departments share through published views with permissions.
4. InnSync stays in its own repository and keeps writing its own data. It adopts the shared identifiers first and joins the unified system later. Identity follows ADR-002: organization, tenant (workspace), property.
5. AI for conversations and operations is centralized here, not in InnSync.

## Why

Modules built separately have different IDs, no common tasks and no common view of results. Shared services fix that without merging the products. Shared core (ADR-002), events (ADR-003), conversations and leads (ADR-004, ADR-005) and the AI runtime (ADR-006) already provide most of them in draft. What is missing is the company layer: work passed between departments and one overview for the owner.

## Consequences

- ADR-001 did not require moving the InnSync database. It now joins the unified system later, after its data is split into tables.
- Guest profiles are a shared, permissioned domain, opened only once legal terms allow it.
- References between databases cannot be enforced by foreign keys, so sync jobs need reconciliation checks.
- A module that outgrows the platform can be split out later because its boundaries are explicit.

## Open

Physical database layout, legal terms for guest data, repository name.
