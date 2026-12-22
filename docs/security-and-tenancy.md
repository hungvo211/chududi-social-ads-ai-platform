# Security and tenancy
Use stable internal organization, tenant, property, user and agent identifiers. Membership and role policies determine resource access; exact organization/tenant relationship remains open. Enforce authorization in backend and tool handlers; PostgreSQL RLS is defense in depth. Finance/HR need stricter field and resource controls.
AI Gateway authenticates actor, resolves scope, checks purpose/classification, validates tool arguments, applies action policy, calls owning domain API and audits outcome. No unrestricted agent SQL.
Keep credentials in protected configuration, encrypt transport/storage, separate environments, back up data and rotate credentials. Never commit secrets or real customer records.
