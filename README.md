# CHUDUDI AI Platform

Shared AI and Data Platform for CHUDUDI, InnSync and future Market Research, Finance, Operations and HR domains.

## Approved architecture — 2026-12-22

CHUDUDI provides shared AI orchestration, governed tools, knowledge, conversations, marketing and analytics. InnSync remains the authoritative PMS and Channex/OTA gateway. Integrate via APIs and reliable events, never direct cross-domain writes.

Start with a modular monolith, PostgreSQL domain schemas, Redis workers and object storage. Keep InnSync operational storage separate. Agents operate under tenant-scoped permissions, action limits and audit. Store logical data design in architecture/data-platform and physical migrations in database. Split repositories or services only when justified.

No secrets or customer data belong in this repository. Physical schema and implementation details remain subject to review.

## Current draft design stack

- [Shared Core](architecture/data-platform/shared-core-model.md)
- [Governance and integration](architecture/data-platform/integration-and-governance-model.md)
- [Customer and Conversation](architecture/data-platform/customer-conversation-model.md)
- [Lead & Pre-booking](architecture/data-platform/lead-prebooking-model.md)
- [Shared AI Runtime](architecture/data-platform/shared-ai-runtime-model.md)
- [Offline runtime gate prototype](prototype/ai_runtime/README.md) — synthetic tests only. No production deployment, credentials or external actions.

## Runnable local sandbox v0.1

[Start the CHUDUDI Control Center pilot](pilot/README.md). Synthetic lead-to-booking workflow, shared inbox with operator/reception views, a deterministic AI simulator, SQLite persistence and mock campaign controls. 26 API tests passed locally; browser smoke test is included for CI but not locally verified (browser binary unavailable). This is an isolated demonstration, not production PostgreSQL/Redis or live InnSync/ads/LLM connectivity.
