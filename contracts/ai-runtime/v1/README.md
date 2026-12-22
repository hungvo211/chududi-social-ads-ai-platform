# Runtime contract v1 (proposed)
These operation shapes are not deployed endpoints. JSON types/validation, authentication and durable transactions must be implemented server-side.

| Operation | Essential input | Output / invariant |
|---|---|---|
| submitTask | verified event ref or authorized client request; purpose; scoped subject refs; idempotency key | durable task ID/version; duplicate returns original; conflicting replay rejected |
| startRun | task ID; activated agent/version; parent/delegation if present | verified scope/purpose/principal; reserved limits; run ID/state |
| proposeToolCall | run ID; tool/version; validated arguments; action ID | typed decision (deny/draft/approval/auto), reason, command fingerprint; no effect on proposal |
| reviewAction | approval ID; exact fingerprint; decision; expiry/limits | audited approval/denial by authorized actor; not a dispatch |
| dispatchCommand | durable command ref; stable idempotency key | current authorization/domain checks; accepted/pending/confirmed/failed/unknown; no claiming success from acceptance |
| cancel/pauseRun | run ID; actor; expected version | stops future work; in-flight requests reconciled |
| getRunSummary | run ID/scoped query | status, redacted decisions, usage, outcome refs; restricted content separate |

Task/run state: queued → running → waiting_approval / waiting_domain / retry_scheduled → running → completed / failed / cancelled. Unknown effect is waiting_domain until reconciled. Deadline, lease and cancellation rechecked on resume. At-least-once delivery, exactly-once business effect only if proven by owning domain idempotency; otherwise no blind resend.

Authority: scope comes from verified session/event mapping. Each worker reloads effective grants, policy and asset/object authorization before reads or writes. Agent, parent, service principal, user delegation (when required) and domain policy intersect; sub-agent can't widen them. An approval authorizes one exact canonical request/version until expiry, not all future tool calls. Tool requests are data; output from models cannot create permissions or approvals.

Budget: reserve worst-case cost from all required pools before model/tool work (atomic and concurrency-safe), settle actual provider usage, retain unreconciled holds when actuals unknown; prevent overspending by parallel runs. Model budget is not ad spend. Logs exclude raw messages/prompt/credentials and sensitive inputs; store authorized refs and safe codes.

Prototype acceptance tests cover only deterministic local gate behavior, not production auth, durability, cost pricing, provider adapters or dispatcher races. See prototype/ai_runtime/README.md.
