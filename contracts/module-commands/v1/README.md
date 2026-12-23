# Module commands v1 (proposal)

How a department agent gets work done by the modules under it. No endpoint is deployed. It builds on the [runtime contract](../../ai-runtime/v1/README.md); it does not add a second path for sending commands.

## Flow

1. Each module lists the commands it accepts in `module.json`.
2. The department agent opens a task, then sends a command for one hotel with a reason and an expiry.
3. The gate checks that the agent may command this module, that the hotel is in scope, and that the request is within limits.
4. `read` and `draft` commands run. `change` commands wait for a person, who approves that exact command.
5. The module runs it and returns a result. The agent reads the result and closes or reopens the task.

| Status | Meaning |
|---|---|
| `waiting` | Needs a person |
| `sent` | Accepted by the module, not done yet |
| `running` | In progress |
| `done` | Confirmed by the module |
| `failed` | Not done, with a reason |
| `unknown` | No confirmation. Check the target system before trying again |

## Rules

- An agent commands modules only through this path. It has no access to their tables, passwords or provider accounts.
- A module does not command another module. It returns a signal and the department agent decides.
- The same `idempotency_key` never runs twice.
- An expired or edited command needs a new approval.
- Each module has an off switch that stops new commands.

Example: Revenue sees empty nights and returns `rates.signal_ads`. The Client Delivery agent sends `ads.propose_change`. A person approves, and `ads.apply_change` runs.

Check: `pip install jsonschema` then `python contracts/module-commands/v1/validate.py`.
