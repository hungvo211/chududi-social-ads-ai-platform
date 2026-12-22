# Shared Core Data Model v0.1

Status: proposed implementation candidate, based on ADR-001. See [ADR-002](../../docs/decisions/ADR-002-shared-core-tenancy.md).

## Why this layer exists

All future CHUDUDI domains share stable organization, tenant, property, actor and integration identifiers. A tenant is an isolation boundary, not necessarily a hotel. A customer may own a chain of properties; Finance and HR may operate at organization/tenant level without any property. CHUDUDI's own tenant is separate from client tenants. Authorized staff can work across clients by choosing one authorized tenant context at a time. Portfolio reporting must be a separately authorized aggregation, not a wildcard tenant context.

InnSync owns PMS operational records. CHUDUDI's property registry is a platform identity/mapping, not a replacement for InnSync's authoritative record. The platform can map InnSync property IDs and, later, reservation/guest references using scoped domain contracts.

## ERD

```mermaid
erDiagram
  ORGANIZATIONS ||--o{ TENANTS : owns
  TENANTS ||--o{ PROPERTIES : contains
  USERS ||--o{ AUTH_IDENTITIES : authenticates
  USERS ||--o{ MEMBERSHIPS : joins
  TENANTS ||--o{ MEMBERSHIPS : authorizes
  TENANTS ||--o{ ROLES : defines
  ROLES ||--o{ ROLE_PERMISSIONS : allows
  PERMISSIONS ||--o{ ROLE_PERMISSIONS : maps
  MEMBERSHIPS ||--o{ MEMBERSHIP_GRANTS : holds
  ROLES ||--o{ MEMBERSHIP_GRANTS : grants
  PROPERTIES o|--o{ MEMBERSHIP_GRANTS : scopes
  TENANTS ||--o{ CONNECTIONS : authorizes
  CONNECTIONS ||--o{ EXTERNAL_ACCOUNTS : registers
  EXTERNAL_ACCOUNTS ||--o{ ACCOUNT_PROPERTIES : maps
  PROPERTIES ||--o{ ACCOUNT_PROPERTIES : maps
  PROPERTIES ||--o{ PROPERTY_EXTERNAL_REFS : identifies
```

## Example (synthetic)

| Organization | Tenant | Properties | Access |
|---|---|---|---|
| Operator | Internal workspace | None | Internal staff |
| Hotel group A | Client A workspace | A1, A2 | Group admin may see both; receptionist A1 sees only A1 |
| Hotel B | Client B workspace | B1 | B staff and explicitly assigned operator staff |

An employee can hold membership in both Client A and Client B. The backend must authenticate the employee, resolve the requested tenant, verify active membership and grants, then execute each request with one scoped transaction. Membership in A never authorizes B. An authorized property-specific role is not a tenant-wide role. Missing or expired access fails closed.

## Data dictionary (grain and identifiers)

| Table | Grain and key | Important fields / rules |
|---|---|---|
| core.organizations | one owning entity, UUID | name, lifecycle status |
| core.tenants | one workspace, UUID | organization_id, slug (unique per owner), status |
| core.properties | one property, UUID + tenant key | name, code (unique per tenant), country/currency codes, timezone; no PMS inventory |
| core.users | one platform person, UUID | display_name, status; login data separate |
| core.auth_identities | one external login, UUID | user_id, issuer, subject; unique issuer + subject; no password |
| core.memberships | one user / tenant pair, UUID + tenant key | status, validity interval; revocation checked by backend |
| core.roles | one role defined in a tenant, UUID + tenant key | code unique per tenant |
| core.permissions | one global permission code | description; additions reviewed as tool capabilities grow |
| core.role_permissions | role / permission pair | tenant_id must match role |
| core.membership_grants | one membership / role / optional property grant | null property means explicitly tenant-wide; composite scoped FKs; validity |
| identity.connections | one authorized provider connection | tenant_id, provider, secret_ref, status; no token payload |
| identity.external_accounts | one registered provider asset | tenant_id, connection_id, provider, kind, external_namespace, external_id; unique provider asset, same-tenant/provider connection |
| identity.account_properties | one explicit asset / property mapping | both FKs tenant-scoped; optional unique default message route |
| identity.property_external_refs | one typed link to an external property | source_system, external_namespace, external_id; unique within tenant/source/namespace |

Common fields: UUID primary keys by default; timezone-aware UTC timestamps; explicit scope; status/lifecycle controls; updated_at where mutable. Financial values in later domains should be decimal with original currency; not floating-point. Do not use external IDs as PKs. External namespaces must preserve provider-specific ID scope. No real tokens, customer PII or PMS exports in source control.

## Authorization boundary

- Use trusted server-side authentication and authorization. A property grant is checked for its specific permission; a global scope requires an explicit tenant-wide grant of the relevant permission. Enforce organization, tenant and property status, grant validity and revocation on each request. Roles are not automatically inherited across domains.
- The SQL prototype uses scoped foreign keys and RLS on property/tenant reads, with separate protected identity/authorization catalogs. The runtime read role can neither read credential references nor change grants, create tenants or write records.
- Only trusted application code may set transaction-local context. PostgreSQL custom session settings are not credentials and can be set by a database user; never expose SQL access, allow arbitrary agent-generated SQL, or trust context from request bodies. Use bound parameters and explicit transactions. Production runtime roles must not own tables, hold BYPASSRLS or be superusers.
- Application authorization, service-identity model, privileged provisioning API, provider credential vault and domain-specific RLS/gates are not yet implemented. The prototype must not be deployed to production.

## Asset routing and future data domains

An incoming message is associated with a verified provider account or InnSync connection. Resolve its tenant first, then property from reservation context or an explicit allowed mapping. If ambiguous, queue for resolution; never guess or forward to a different tenant. For ads, one tenant may map an account to multiple properties but actual spend allocations and authorization stay explicit. Cross-tenant reuse is blocked pending a separate approved model.

Use the same tenant/property keys for conversations, leads, campaigns, research data, finance, operations and HR. Market Research competitor entities remain separate observed entities (not automatically tenant properties). Public/reference observations may eventually be governed through explicit data products, not a nullable tenant field that silently allows access to all. For customer/reservation IDs, add typed domain mappings with referential integrity in subsequent milestones.

## Next package

Data governance & integrations: source registry, data asset and job lineage, event envelope, idempotent inbox/outbox, replay and reconciliation, classification/retention metadata; then customer/conversation and AI runs/tools. Define canonical reservation/message event contracts with InnSync before live integrations.
