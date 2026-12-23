# ADR-008: Department agents work through modules

Status: direction set by the owner on 2026-12-23. The technical design is proposed, not deployed.

## Decision

1. The current agents are enough for management. New work is added as modules or workflows under an existing agent.
2. Client Delivery has two modules: Client Management (ads, booking advice, OTA messages) and Revenue (room prices). R&D owns Market data.
3. A department agent directs its modules through [module commands](../../contracts/module-commands/v1/README.md). Reading and drafting run at once; anything that changes a price, spends money or contacts a guest waits for a person.
4. Research collects and checks data and cannot change prices. Revenue proposes prices and cannot edit the data.

## Why

Fewer agents are easier to supervise at the current size, and one command path makes every action visible, limited and reversible where possible.

## When to split Revenue into its own department

When it has its own full-time person, or when it serves hotels that do not use Client Management.
