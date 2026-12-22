# Target architecture
```mermaid
flowchart TB
 C[CHUDUDI Control Center] --> P[Shared AI and Data Platform]
 I[InnSync PMS] <--> P
 I <--> O[Channex / OTA]
 P --> M[Social and Ads adapters]
 P --> R[Market Research]
 P --> F[Future Finance / HR / Operations]
 P --> D[(PostgreSQL domain schemas)]
```
Platform modules: identity, tenancy, conversation, AI gateway, orchestration, tool registry, policy, knowledge, marketing, research, attribution, audit and integration.
Start modular monolith plus workers; candidate stack FastAPI, React/Next.js, PostgreSQL, Redis/Celery, S3-compatible storage, Docker Compose. Evaluate Postiz and mkt-cli behind adapters; Chatwoot versus native inbox remains open. Extract services only when scale/security/ownership warrants.
InnSync owns PMS and Channex; CHUDUDI owns its marketing and research workflows. APIs/events connect domains. No direct cross-domain writes. AI actions invoke validated business APIs.
