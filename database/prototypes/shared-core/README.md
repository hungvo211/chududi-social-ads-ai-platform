# Shared Core SQL prototype (not production)

This is a disposable PostgreSQL 16+ proof of concept for ADR-002. It does not change the accepted architecture in ADR-001 or InnSync. Do not run this against an existing or production database. There are no live account connections, secrets or real customer data.

Files:
- schema.sql: candidate schemas, core identities, tenant and property constraints, protected auth/connection catalogs, scoped read policies.
- smoke.sql: synthetic positive/negative checks. Requires a database owner/bootstrap superuser for setup and creates a non-login test reader; the actual read checks run as that restricted role.
- smoke.sh: creates an isolated PostgreSQL container, runs schema and smoke checks, then deletes that container.

Run from this directory with Docker running:
```sh
bash smoke.sh
```
Or use a brand-new disposable PostgreSQL database via psql as its bootstrap superuser:
```sh
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f schema.sql -f smoke.sql
```
The smoke test runs in a transaction and rolls back fixtures and its test role. Schema creation persists in the disposable database. Use the script rather than an existing shared database.

Read policy context contract: after authenticating the actor and verifying the exact permission and scope, trusted server code sets `chududi.tenant_id`, `chududi.property_id` and `chududi.all_properties` using set_config(..., true) in the same transaction. Missing scope denies; all_properties=true requires a separately verified tenant-wide property-read grant. Reset automatically at transaction end. Do not accept unverified values or allow direct SQL by an agent/user. The settings are not security credentials. Tenant and property status/authorization must also be checked by the API. Actual production grants/migration roles and admin provisioning are pending; the prototype only grants SELECT in smoke.sql. The owner/bootstrap superuser is not a runtime identity.

Tests cover scoped foreign keys, duplicate external assets/login identities, duplicate role assignment, ambiguous default message route, default-deny without context, tenant and property reads, context reset, and lack of runtime catalog or write privileges. No performance, provider API, real authentication, penetration or production migration testing is implied.

References:
- https://www.postgresql.org/docs/16/ddl-rowsecurity.html
- https://www.postgresql.org/docs/16/functions-admin.html
