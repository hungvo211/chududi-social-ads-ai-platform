# Shared AI Runtime gate — offline reference prototype

Dependency-free Python 3.10+ example. Run at repository root:

    python -m unittest discover -s prototype/ai_runtime -p 'test_*.py' -v

This is an in-memory synthetic tool-gate demonstration, not an AI model, production orchestrator, database, API, or external dispatcher. Calls represent model-proposed steps; outcomes are mock reads, local drafts or local command intents. It uses fictitious budget units, not actual USD/token or ad budgets. The trusted context, grants/policy, approvals and clock are injected by test code; production must authenticate identities, load/refresh grants and policy, check domain object ownership, use typed tool schemas, securely bind approvals, reserve/settle durable concurrent budgets, handle retries/leases and recheck commands at dispatch. The prototype does not perform side effects or persist PII. Scope IDs in tests are synthetic.

The policy gate rejects wrong scope, unregistered tools, missing intersection grants, unexpected argument fields and invalid/replayed approvals; handles draft/approval/auto intent modes, step and budget limits, cancellation, safe audit and idempotency for accepted command intents within a run. Production idempotency spans retries, restarts and run/task boundaries via a durable owning-domain key. Prototype does NOT simulate actual read results, provider costs, prompt injection resistance, data retrieval ACLs or dispatch/handover races; those are release gates in the architecture.
