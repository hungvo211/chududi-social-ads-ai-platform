# CHUDUDI platform

One repository for the systems CHUDUDI builds to run its services and its own departments. Each function is a module. Modules share the same identifiers, permissions, tasks, approvals and logs, so they work as one company instead of separate tools.

## Layout

| Path | Contents |
|---|---|
| `platform/` | Index of the shared services every module must use |
| `modules/client_delivery/client_management/` | Client hotel accounts: ads, social and OTA messages, and their agents |
| `modules/client_delivery/revenue/` | Room price proposals for managed hotels |
| `modules/market_data/` | Vietnam travel market data |
| `contracts/` | Versioned event, conversation and AI runtime contracts |
| `database/` | Schema prototypes and migrations |
| `pilot/`, `prototype/` | Runnable sandbox and offline AI runtime gate, synthetic data only |
| `architecture/`, `docs/` | Design, policies and decisions |

InnSync stays in its own repository and connects through APIs and events. See [ADR-007](docs/decisions/ADR-007-platform-monorepo-and-unified-data-system.md).

## Status

Design and local sandbox. Nothing here runs in production or connects to InnSync, an ads provider or an AI model.

- [Shared Core](architecture/data-platform/shared-core-model.md)
- [Governance and integration](architecture/data-platform/integration-and-governance-model.md)
- [Customer and conversation](architecture/data-platform/customer-conversation-model.md)
- [Lead and pre-booking](architecture/data-platform/lead-prebooking-model.md)
- [Shared AI runtime](architecture/data-platform/shared-ai-runtime-model.md)
- [Start the Control Center sandbox](pilot/README.md)

## Rules

- Adding a module: follow [the module contract](docs/module-contract.md).
- How agents and people work together: [operating model](docs/operating-model.md).
- No secrets, customer data or client names in this repository.
