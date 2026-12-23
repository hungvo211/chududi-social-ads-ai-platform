# Operating model

Agents do not talk to each other freely. Work moves through the task board, so every handover is visible. The technical gate for each run is defined in [ADR-006](decisions/ADR-006-shared-ai-runtime.md).

1. **Signal**: a schedule, a data change or a directive.
2. **Task**: the GM agent opens it, names the department, input, expected output and due date.
3. **Work**: the department agent reads what it is allowed to see, sends [commands](../contracts/module-commands/v1/README.md) to the modules under it and saves a draft.
4. **Check**: rules run first, then a reviewer that did not write the draft.
5. **Decision**: a person approves, or the GM agent does within its written limits.
6. **Action and result**: the action is logged and its effect is measured later.

## Autonomy levels

| Level | Agent may | Default for |
|---|---|---|
| 0 | Read and report | New agents |
| 1 | Draft for approval | All departments |
| 2 | Act within limits, reversible actions only | After a proven record, per task type |

Payments, contracts, tax filings, hiring and data deletion always need a person.

## What the owner sees

- **Daily**: decisions waiting, exceptions, cash, agents that did not run.
- **Weekly**: indicators by department and by client, cost of AI, rejected proposals.
- **Any number** opens to its task, source and the person or agent responsible.

A missing report counts as an exception, not as good news.
