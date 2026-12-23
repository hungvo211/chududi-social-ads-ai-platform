# CHUDUDI Control Center — runnable sandbox v0.1

**Synthetic data only. Localhost only. Not production or a connection to InnSync, Meta, Google Ads, Channex, or an LLM.** The purpose is to prove the approved conversation-first workflow, access boundaries and command lifecycle before building real adapters.

## Start on Windows (PowerShell)

Download/clone this branch, unzip if needed, then open a terminal at the repository root (the folder containing `pilot/`).

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r pilot\requirements.txt
.\.venv\Scripts\python.exe -m pilot.run
```

Open **http://127.0.0.1:8765** for the Client Management interface (invented data, no login). Open **http://127.0.0.1:8765/sandbox** for the API workflow sandbox described below. The first launch prints a randomly generated local demo password. Save it for subsequent sessions. Optional: set `CHUDUDI_DEMO_PASSWORD` before the very first launch (12+ chars). Use **operator** for control center, **reception** for one hotel only, and **other** for the synthetic second tenant. All three share the local sandbox password intentionally; this is not production authentication. No real customer data, secrets, or platform accounts should be entered.

Linux/macOS:

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r pilot/requirements.txt
.venv/bin/python -m pilot.run
```

Press Ctrl+C to stop. The local SQLite file is persisted under `.local/chududi-demo.sqlite` (ignored by Git). Start with a fresh database via `python -m pilot.run --db .local/another-demo.sqlite` if needed; existing databases are never overwritten during initialization.

## Test the business workflow

1. Login as **operator**. Select An Nhiên Boutique. Open **Tiếp nhận khách** and choose Facebook · An Nhiên. Submit the fictitious inquiry. It appears in **Unified Inbox**, without a reservation.
2. Choose **Chạy AI mẫu**: a deterministic example response is queued and consumes one synthetic AI unit. Click **Xử lý mô phỏng** to insert one outbound message. The same message cannot create a second automated run until a new inbound message arrives.
3. Click **Lễ tân tiếp quản** if you want to test human control. Any outstanding AI command becomes stale. Enter a human reply and process its shared command.
4. Create a synthetic quote, tick **Khách demo xác nhận**, request booking. The operator reviews and approves, then processes it. The mock reservation is confirmed in an adapter-owned table, the Lead becomes converted and the same conversation remains.
5. Log out, login as **reception**: the same converted conversation is visible in **InnSync Inbox · mock**. This is an InnSync-role simulation, not a modification of InnSync. Hotel B is not visible.
6. Operator can simulate a group campaign account: the inquiry appears in **Hàng đợi phân tuyến** until assigned to an allowed property.
7. In **Quảng cáo**, the fake operator can pause/resume fake campaigns or apply simple CPA threshold optimization. No live ad spend/provisioning. **AI Runtime** displays mock runs, cost units and safe audit metadata.

## Implementation and verification

- FastAPI backend, server-side token hash/expiry/scrypt password hash for local demo, explicit property grants and operator role, parameterized SQL, scoped FK constraints, serialized SQLite transactions.
- Synthetic account mapping, intake deduplication/conflict check, restricted routing queue, property conversation and lead, quotes, mock booking command, approval, assignment versions, replay-safe local command effects.
- Deterministic mock Reception agent; budget units and audit persist. No LLM orchestration, Redis, real rate/availability, actual provider sends or spend.
- Minimal campaign records and pause/resume/rule-based optimization; no publishing or campaign creation through real APIs.
- UI without dependencies beyond browser; no third-party JavaScript or external images.
- Local API docs at `/docs`. Health endpoint at `/health`.

Run automated API tests:

```sh
python -m unittest pilot.test_pilot -v
```

Optional browser smoke test in fresh virtual environment after installing dependencies:

```sh
python -m pip install playwright
python -m playwright install chromium
python -m pilot.browser_smoke
```

Set CHROMIUM_PATH to an installed Chromium executable if needed. Tests use fresh temporary DBs and synthetic fixture credentials; no changes to persistent pilot database. Tested locally with Python 3.12 and FastAPI 0.141.1, uvicorn 0.52.1, httpx 0.28.1; 26 API tests passed and browser JavaScript passed node --check. Chromium E2E could not execute locally because the system wrapper is present but the browser binary is missing; the script and CI job are included for a suitable runner. The API test client may emit a Starlette/httpx deprecation warning; it did not prevent the tests.

## Differences from approved production architecture

This is deliberately a portable **SQLite-only sandbox** because the current execution environment lacks PostgreSQL server/Docker. The approved PostgreSQL shared-core prototype remains in database/prototypes/shared-core. This pilot is not a migration of that database: compact property-local customer identity, direct grants and local command transactions simulate only the minimum workflow. Event, audit, identity, memory, retention, role configuration, service-principal and accounting schemas in ADR-001–006 need physical production migrations and tests. No Postgres RLS claims, SSO, rate limiting, concurrent distributed workers, production authorization, provider secrets, real prices, settlement/retention or disaster recovery are implemented. OTA intake explicitly rejects requests: history/mapping and single-sender migration must be developed against actual InnSync APIs. Quote/availability are fixed synthetic, not real. Campaign metrics are fake seeded values. No payment flow.

Production/staging gate:
1. Inspect InnSync repository/real APIs and verify source account mappings, existing Inbox and booking contract.
2. Implement PostgreSQL migrations for scoped CRM, inbox, leads, governance, runtime and command ledgers; tenant RLS and least-privilege service roles; transactional durable outbox, workers and atomic budget reservations.
3. Add authentication via approved identity provider, encrypted credential vault, permissions, observability, privacy/retention, security tests and recovery.
4. Implement a real model adapter with data-use permissions, cost/token caps, knowledge ACLs and evaluation; connect InnSync sandbox and social adapters; validate actual message, quote, booking and ad command policies and reconcile uncertain provider outcomes.
5. Stage with synthetic then explicitly authorized pilot hotel; shadow/migrate existing OTA history and verify single send authority before live access. No real external actions by default.

The app deliberately binds loopback only; do not expose this local demo to the public internet or use it with production data.
