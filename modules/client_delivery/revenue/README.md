# Revenue

Owner: Client Delivery. Proposes room prices for managed hotels and tells the ads function which nights need demand. It is a function, not a department, until the workload justifies one.

## Inputs

| Source | Used for |
|---|---|
| InnSync | Own prices, rooms booked, booking pace |
| Market data | Demand, competitor prices, events |
| Ads | Cost per booking |

## Rules

- A person approves every price change. InnSync applies it and updates the sales channels; this module never writes to a channel directly.
- Floor, ceiling and maximum daily change come from the hotel contract. Without them no price can be sent. Agents cannot edit them.
- On a slow night that is more than a week away, advertise first and lower the price later.
- One hotel's private figures are never used to price another hotel. Legal review is needed before pricing several hotels in one area.
- A competitor price is a listed price, not a sold price.

## Open

Who approves for each hotel, limit values, approved price sources, and the InnSync connection (its rate API exists; this module does not call it yet).
