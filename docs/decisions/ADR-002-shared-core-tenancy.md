# ADR-002: Shared Core identity, tenancy and account boundaries

- Status: Proposed (implementation candidate; not an accepted decision)
- Date: 2026-12-22
- Depends on: ADR-001

## Decision proposed

1. An organization is an owning business entity; a tenant is a security/data boundary (workspace) owned by exactly one organization. One organization may own multiple tenants. A tenant may contain zero or more properties. CHUDUDI's own operations use a tenant like any other business.
2. A hotel customer may be one tenant with multiple properties. CHUDUDI can operate customer workspaces by explicit, revocable memberships, not by sharing ownership, tokens or passwords. Use tenant-wide or property-specific role grants; do not infer customer access from employment by CHUDUDI.
3. Users have stable internal UUIDs and external login links (issuer + subject). Authentication is delegated to an identity provider; application passwords are not stored in this model. Non-human service identities are a separate follow-on design.
4. Tenant-owned foreign keys include tenant_id; use UUIDs and explicit source/provider mappings instead of provider IDs as internal keys. Do not automatically merge identities across tenants.
5. Connections hold only opaque secret references. External assets remain customer/provider-owned; the platform owns the authorization/mapping records. An asset is registered to one tenant in this first model, with explicit links to properties; no implicit cross-tenant asset sharing.
6. One PostgreSQL 16+ prototype, core and identity schemas. InnSync remains authoritative for PMS; link its property identifiers rather than moving PMS ownership. No operational deployment or live connector credentials in the prototype.
7. Application authorization is primary; RLS adds a fail-closed tenant/property read guard. Only a trusted backend may set transaction-local scope; raw SQL access by end users or agents is forbidden. The prototype exposes no runtime writes.

## Tradeoffs and open decisions

- Default workspace per customer, with multiple properties. Confirm the exceptional case of independent properties under separate legal entities or group-wide contracts before production.
- Shared external ad accounts across tenants are intentionally blocked; shared accounts within one tenant may map to multiple properties. Ambiguous inbound messages must be held for resolution, not routed arbitrarily.
- Role and permission catalog is structural; final role matrix, service-account authentication, identity provider, membership provisioning, revocation lifecycle and production DB roles remain to be implemented/reviewed.
- Country/currency code formats are validated; authoritative reference catalogs, FX, calendar and time-zone validation belong to the next work package.
- This ADR does not set AI budgets, customer data retention or cross-customer analytics rights.
