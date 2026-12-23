# Market data

Research and collection on the Vietnam travel market: prices over time, events, visitor numbers, destinations and guest experience.

## What a collection workflow must deliver

One row per observation:

| Field | Meaning |
|---|---|
| `source_id` | Registered source, with storage rights approved first |
| `entity_id` or `area_id` | The business or area observed |
| `observed_at` | When it was seen |
| `stay_date` | The date the price applies to, for prices |
| `value`, `unit`, `currency` | The observation |
| `method` | Manual, licensed API, official statistics, survey |
| `confidence` | 0 to 1 |
| `raw_ref` | Link to the original evidence |
| `job_id` | The collection run |

## Use in the dashboard

The dashboard reads this store and labels each figure with its source, time and confidence. Advertising results and InnSync figures stay separate sources.

## Rules

- Append only. A new price is a new row; history is the asset.
- An observed price is not a sold price.
- Do not collect from sites whose terms forbid it.
- Client hotel data enters only as aggregates, with contract permission, and never in a way that identifies one hotel.
