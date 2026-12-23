# CHUDUDI platform

One repository for the systems CHUDUDI builds to run its services and its own departments. Each function is a module. Modules share the same identifiers, permissions, tasks, approvals and logs, so they work as one company instead of separate tools.

## Layout

| Path | Contents |
|---|---|
| `platform/` | Shared services every module must use |
| `modules/client_delivery/ads_control/` | Advertising control for client hotels, a function of Client Delivery |
| `modules/market_data/` | Vietnam travel market data |
| `database/` | Migrations and fixtures |
| `architecture/`, `docs/` | Design, policies and decisions |

InnSync stays in its own repository and connects through APIs and events. See [ADR-002](docs/decisions/ADR-002-platform-monorepo-and-unified-data-system.md).

## Status

Design stage. No application code or production schema exists yet.

## Rules

- Adding a module: follow [the module contract](docs/module-contract.md).
- How agents and people work together: [operating model](docs/operating-model.md).
- No secrets, customer data or client names in this repository.
