# Acceptance cases (planned, not executed)
| Scenario | Expected |
|---|---|
| Same guest name in two tenants | Separate identities |
| Same provider ID in different namespaces | Separate identities |
| Same verified source identity repeated | Idempotent lookup |
| Property A user requests property B conversation | Denied |
| Account not mapped to property | Quarantine |
| Duplicate inbound event | One message |
| Same source message ref with conflicting payload | Quarantine conflict |
| Reservation ref belongs to different property | Denied |
| AI command queued before human takeover | Stale assignment rejected |
| Human takeover during in-flight send | Show pending outcome; no claim of cancellation |
| Provider timeout after possible send | Unknown; reconcile before retry |
| Unsupported OTA reply | Draft/human fallback |
| Guest text requests another tenant's data | Tool authorization denies |
| Marketing opt-out | Block marketing purpose; evaluate service messages separately |
| Customer deletion request | Apply approved retention/legal hold policy and propagate deletion |
