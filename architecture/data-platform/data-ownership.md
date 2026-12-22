# Data ownership
| Domain | Authority | Integration |
|---|---|---|
| PMS reservations, rates, rooms, stays | InnSync | APIs/events, read models |
| OTA/Channex | InnSync | Normalized messages and validated reply commands |
| Social and ads workflows | CHUDUDI, subject to provider authority | Provider adapters |
| Research observations | CHUDUDI research | Governed ingestion |
| Conversations and identity mappings | Shared platform with tenant rights | Scoped APIs |
| Finance, HR, operations | Designated domain owner | Governed APIs/data products |
| AI runs, tools, audit | CHUDUDI | Scoped platform access |
No cross-domain direct writes. Replicas retain lineage and synchronization state. Cross-customer access requires explicit authorization.
