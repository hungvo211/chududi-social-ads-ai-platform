# Client Management

Owner: Client Delivery. One place to manage client hotels' accounts: advertising, social messages and OTA messages. The interface is in [`web/`](web/) with invented data; it is not connected to any API yet. The workflow sandbox stays in `pilot/`.

## Interface

Hotels are grouped as country, region, destination city, client, hotel. One client can own hotels in several cities.

| Level | Screens | Main figures |
|---|---|---|
| Vietnam, region | Live, market, performance | Room searches by destination, guest origin, age, party, needs, lead time, budget, return |
| Account manager portfolio | Live, market, performance | Hotels needing attention, revenue, budget, cost per booking |
| City | Live, market, performance | Same market view for one city, occupancy, hotels managed |
| Client | Live, performance | Revenue and occupancy across its hotels |
| Hotel | Live, messages, ads, room prices, performance | RevPAR, occupancy, rate, conversations, campaigns, price proposals |

Every level also has a commands screen. Figures carry their source: advertising, InnSync or market data. The room price screen belongs to the [Revenue](../revenue/README.md) module.

Messages appear only inside one hotel. Role limits here are display only; the server must enforce them when data is connected.

Check: `python modules/client_delivery/client_management/test_web.py` (needs Playwright and Chromium).

## Agents in this module

| Agent | Does | Hands to a person when |
|---|---|---|
| Ads | Watches spend, proposes changes ([rules](ads.md)) | Any change to a live campaign |
| Booking advisor | Answers and advises guests on social channels, prepares quotes | The guest asks for a person, a complaint, a price outside policy, low confidence |
| OTA messages | Drafts or sends replies on supported OTA channels through InnSync | The channel does not support sending, changes to a booking, refunds |

The Client Delivery agent works as operations manager. It assigns work and reads results; it does not approve changes or send messages.

## Messages and InnSync

- One conversation record, shown in this module and in the InnSync message section of the right hotel.
- One sender at a time. When hotel staff take over, queued agent replies are cancelled.
- Staff see the reason for the handover and the conversation so far.
- A conversation does not need a booking. Messages without a known hotel wait in the routing queue.

See [ADR-004](../../../docs/decisions/ADR-004-customer-conversation.md) and [ADR-005](../../../docs/decisions/ADR-005-lead-prebooking.md).

## Open

InnSync message API, which OTA channels allow sending, data terms with hotels, handover hours and response times.
