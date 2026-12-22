# Shared AI Runtime & Tool Registry v0.1
Proposed design plus offline policy reference. See ADR-006.

## Runtime flow

```mermaid
flowchart TD
 E[Event / human task / scheduled job] --> G[Task intake + verified scope]
 G --> Q[Durable task queue]
 Q --> O[Orchestrator]
 O --> R[Agent version registry]
 O --> K[Context / knowledge / memory retrieval]
 O --> M[Model adapter]
 M --> T[Tool request / structured proposal]
 T --> P[Tool registry + policy + budget gate]
 P -->|read or draft| D[Scoped domain read / draft]
 P -->|requires decision| A[Approval queue]
 A -->|approved action| C[Durable command gateway]
 P -->|auto within policy| C
 C --> V[Fresh domain checks + dispatch]
 V --> X[Owning domain adapter]
 D --> O
 X --> O
 O --> L[Run audit / usage / evaluation]
```

## Shared layers
| Component | Responsibility |
|---|---|
| Task intake | Verify source, normalize task, deduplicate trigger, determine property or explicitly tenant-wide scope, authorized priority and purpose |
| Orchestrator | Durable workflow/task states, plan/delegate to registered agents, bounded steps/time/retries/depth, checkpoint and resume |
| Agent registry | Immutable versioned definitions and tenant/property activation; prompt/template reference and reviewed tool allowlist; roll back by changing activation |
| Model router | Provider-neutral interface, approved model/profile selection, fallback by data class/task/quality/cost; no automatic fallback to an unapproved provider |
| Knowledge retrieval | Tenant/property/purpose-filtered assets and versioned sources; post-retrieval ACL check; citations and freshness; untrusted content cannot alter instructions |
| Memory | Short-term run context, conversation continuity from shared Inbox, scoped curated durable facts; no cross-tenant sharing or uncontrolled model self-learning |
| Tool registry | Typed, versioned tools, domain owner, effect class, input/output schemas, permissions, scope constraints, timeout, idempotency and result redaction |
| Policy / decision engine | Independent allow/deny/draft/approve gate; verified grants, purpose/field access, tool/domain policies and budget; reason codes |
| Approval queue | Human decisions only when required; exact command fingerprint, approver grant, expiry, no self-approval where separation of duties required |
| Command gateway | Durable single effect authority, stable idempotency key, dispatch checks, result and unknown-outcome reconciliation |
| Observability | Run/step state, counters, redacted decision and tool results, latency, model/provider usage, failure/approval reasons, evaluations, human feedback |
| Cost control | Per tenant/team/agent/run daily/monthly caps; atomic pre-reservation then usage settlement; alerts, pause chains; business spend separately governed |

## Logical entities
All records scoped by tenant; property scope for property tasks, explicit tenant scope for authorized tenant tasks. Global catalogs of reviewed definitions contain no customer data; tenant activations are separate. IDs are UUIDs; timestamps UTC. Money is decimal with currency.

| Table | Grain / essential fields |
|---|---|
| ai.agent_definitions | one immutable agent/version: domain, purpose, instructions_ref, output contract, allowed tool versions, model profile, limits |
| ai.agent_activations | one approved version activation/scope: tenant, exact property or explicit tenant-wide scope, effective interval/status |
| ai.service_principals | one machine identity: tenant, status, authentication/credential reference only |
| ai.principal_grants | one principal/permission/scope grant with validity, policy version, revocation; no grant from free-text agent instructions |
| ai.tool_definitions | one tool/version: owning domain, input/output contract, effect class, permission and scope rules, timeout, reconciliation |
| ai.policy_versions | one approved ruleset/scope/version: action mode, conditions, budgets, thresholds, emergency stop |
| ai.model_profiles | one model routing version: approved providers/models, data class, region constraints, token limits, pricing snapshot reference |
| ai.tasks | one validated work item: trigger/causation, scope, requested purpose, identity, idempotency key, priority, state |
| ai.runs | one agent invocation: root/parent run, task, agent version, activation, scope, principal/delegation ref, policy/version, state, deadline |
| ai.run_steps | one ordered step per run: model/tool/plan/checkpoint type, status, safe result refs, usage correlation |
| ai.tool_calls | one typed invocation request: tool/version, scope, run, input digest, request/command ref, status, decision ref |
| ai.policy_decisions | one policy evaluation: run/tool, policy version, action fingerprint, outcome/reason, grants snapshot refs |
| ai.approvals | one requested decision: bound action fingerprint, scope, approver/permission, status/expiry, approved limits |
| ai.delegations | one parent/child authority: subset of tools/purpose/scope, max budget, expiration, source grants |
| ai.knowledge_collections | one tenant/property/purpose governed collection: governance asset/policy refs |
| ai.knowledge_items | one versioned knowledge asset/chunk: provenance, ACL, validity, content/embedding refs, classification |
| ai.memory_items | one curated scoped memory: subject/type, provenance, confidence, TTL, deletion status, purpose; not free-form permanent transcript |
| ai.budget_limits | one approved bounded cost pool/window: currency/unit, owner, hard cap, soft threshold, version |
| ai.budget_reservations | one invocation allocation: pool, run/step, worst-case amount, state and expiry |
| ai.usage_ledger | one settled model/tool usage charge: provider/model, token units, amount/currency, pricing/version, reservation, reconciliation state |
| ai.evaluation_runs | one evaluation suite/version execution: agent/tool version, synthetic dataset ref, score, safety outcome, rollout gate |
| ai.feedback | one authorized feedback/evidence reference: scope, run/decision, category, resolution |

Do not implement direct SQL tools with shared database credentials. Scoped APIs read/write their own domains. Outbound actions reference integration.command_requests or inbox.outbound_commands, not parallel send pathways. Enforce composite scope FKs, RLS and application authorization, protected grant catalogs and explicit service roles. Keep credentials in a vault. Treat messages, retrieval, external pages and tool results as untrusted data. Evidence refs and summaries must obey data classification, retention, and deletion across indexes/memory.

## Agent organization and capabilities
| Department | Candidate agents | Examples of gated tools |
|---|---|---|
| Marketing | Marketing Supervisor, Content Agent, Social Publishing Agent, Ads Operator, Performance Analyst | draft content; campaign analytics; propose/publish/update campaign under provider & tenant caps |
| Sales / hospitality | Lead Qualification, Reception, Reservation, Upsell | get conversation; qualify lead; check live quote; draft reply; request send; request booking; propose/submit upsell |
| Market Research | Collection Scheduler, Data Quality, Hotel Market Analyst | approved source observations, validate/aggregate, read HMIS features |
| Finance | Finance Supervisor, Reconciliation, FP&A | read scoped ledger; propose adjustment; report variance; never post or move funds without owning policy |
| Operations | Service Coordinator, Incident Triage | inspect tasks, request approved workflow, escalate exception |
| HR | Recruitment and HR Ops | scoped candidate/employee tools; sensitive decisions remain with authorized decision owners |

Same runtime, different activated definitions/grants. Department supervisory agents coordinate but cannot inherit arbitrary access to other domains. Approved cross-domain tools expose only minimal data: e.g. Marketing reads attribution/booking aggregate, not all guest details. Reception may get live InnSync context but cannot modify ads; Upsell uses explicit reservation context and command policy. CHUDUDI internal organization and hotel tenants have distinct activations. Future Finance/HR schemas and tools are not implemented by this package.

## Autonomy configuration (proposed default profile)
- Read-only and drafts: automatic inside granted scope and purpose, with rate/usage limits.
- Service messages and lead qualification: automatic after pilot, channel rules, consent/purpose, current assignment and policy; route unresolved cases to an authorized queue.
- Booking: current quote, verified inventory, required details, customer confirmation and approved hotel policy; pending/unknown reconciles before further action.
- Publishing/ads: automated within approved campaign objectives, account/client authorization, spend and change envelopes; emergency pause, no cap bypass. Policy exception requests to human instead of silently expanding authority.
- Payments, financial posting, sensitive HR decisions and other consequential exceptions: separate domain procedures, explicit authority and approval gates; not supported in prototype.
- Human takeover: stops queued AI message dispatch on stale assignment; cannot retract an in-flight provider request. Both UIs display outcome; failures escalate.
- Default deployment: disabled/sandbox until tenant onboarding, quotas, provider permissions, evaluations and dispatch controls are verified.

## Reception & lead workflow
Inbound event → ADR-003 durable intake → ADR-005 mapped conversation/lead (may have no reservation) → task for Lead Qualification or Reception. Orchestrator retrieves recent scoped messages, property knowledge, current lead context; calls quote tool on InnSync only when needed; produces grounded draft; command gate checks channel/assignment/consent before reply. For converting a lead, request booking with quote version/expiry, confirmed customer intent and approved policy. InnSync owns execution; confirmed result links existing conversation and updates lead. Missing inventory, ambiguity, escalation trigger or unknown outcome goes to appropriate queue. No phantom booking.

## Deployment sequence and release gates
1. Implement durable registry, grants, scoped routes and migrations with isolation tests. Define approved model profiles, privacy/knowledge policy and cost caps.
2. Build task intake/worker leases, atomic budgets, durable tool/command ledger, approval and kill-switch. Test restart/replay/parallel reservation.
3. Connect model adapter in synthetic sandbox, enforce strict typed outputs and verify untrusted input and retrieval segregation.
4. Implement InnSync API contract and social adapters; validate actual capability/account permissions, shadow sync and only one sender. Test handover, stale quote, duplicate booking/unknown outcomes.
5. Pilot one property, with logged human approvals, quality metrics, bounded automation and kill-switch; expand approved routine autonomous scopes when results meet release gate.
6. Add ads and future domain agents without new privileged runtime. No live credentials, model calls, sending, booking, ad spend or payment in v0.1 prototype.
