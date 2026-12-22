# Logical domain model
Conceptual entities, not approved physical tables.
- Shared core: organizations, tenants, properties, users, memberships, roles, permissions, connections, external_accounts, sync_jobs, currencies, timezones, countries, calendar.
- Customer: customers, customer_identities, external_identities, conversations, messages, participants, leads, interactions.
- Hospitality (InnSync authoritative): reservations, rooms, rate plans, availability, stays, services.
- Marketing: campaigns, ad_accounts, social_accounts, posts, ads, attribution touchpoints, conversions.
- Research: markets, market_areas, market_entities, property_snapshots, price_observations, availability_observations, review_observations, research_jobs.
- Finance: revenue, expense, invoice, payment, budget, P&L.
- Operations/HR: task, maintenance, employee, shift, performance, payroll.
- Governance/AI: data_sources, data_assets, data_jobs, agents, agent_runs, tool_calls, knowledge_documents, recommendations, decisions, approvals, audit_logs, access_policies, data_classifications.
Stable internal IDs; map external IDs using tenant_id, entity_type, internal_entity_id, source_system, external_account_id, external_id and timestamps. Never merge identities on name alone.
Organization/tenant/property cardinalities require detailed review. Conversations contain messages and participants; agents invoke scoped tools; observations reference source and collection job.
