# System overview
CHUDUDI hosts shared conversation service, identity context, AI orchestration, knowledge, policy and analytics. InnSync can surface the same conversation APIs in its UI.
```mermaid
sequenceDiagram
 participant OTA
 participant C as Channex
 participant I as InnSync
 participant P as CHUDUDI
 participant A as AI agent
 OTA->>C: Guest message
 C->>I: Supported message event
 I->>P: Normalized event
 P->>I: Scoped reservation context
 I-->>P: Context
 P->>A: Message and authorized tools
 A-->>P: Proposed reply
 P->>I: Validated reply command
 I->>C: Supported reply
 C->>OTA: Deliver reply
 C-->>I: Delivery result
 I-->>P: Status event
```
Verify receive/send capability per OTA and message type; unsupported sends become staff drafts. Upsell: check reservation, service availability and policy via InnSync; offer service; create order via InnSync API; record attribution in CHUDUDI.
