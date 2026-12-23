# ADR-001: Shared AI and Data Platform
Status: Accepted, amended by ADR-007
Date: 2026-12-22
Decision: CHUDUDI is the shared AI/Data Platform; InnSync remains PMS source of truth and OTA gateway. Shared conversation and AI capabilities are exposed via APIs. Domain-owned writes only; reliable events for integration. Start modular monolith and PostgreSQL domain schemas for CHUDUDI; do not require migration of InnSync database. Keep logical database design in this repository; physical migrations under database/. Extract when justified.
Open decisions: physical schema, tenancy cardinality, OTA channel capabilities, inbox implementation, exact AI action thresholds, cross-hotel ad allocation, retention and consent.
Consequences: reusable intelligence with clear ownership; integration contracts, tenant isolation and governance are foundational.
