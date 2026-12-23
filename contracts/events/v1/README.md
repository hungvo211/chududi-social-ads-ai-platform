# InnSync → CHUDUDI event envelope v1 (proposal)

Transport agnostic, JSON Schema Draft 2020-12. This is not an existing InnSync API, and does not imply support for any particular OTA's messaging endpoints. Three event types illustrate the first integration contract; actual implementation is pending.

- `event-envelope.schema.json`: schema; exact known version and payload fields.
- `examples.json`: synthetic valid events.
- `validate_examples.py`: local contract checks (Python 3 + jsonschema installed).
- `requirements-dev.txt`: validation-only dependency.

```sh
python -m pip install -r requirements-dev.txt
python validate_examples.py
```

Versioning: consumers support known schema versions and event types only; unknown versions/types quarantine. Maintain compatibility intentionally with a new version and producer/consumer tests. The event_id is globally unique and reused for delivery retries. correlation_id groups a workflow; causation_id may be null for its first event. occurred_at is time of source-domain event; published_at is first publication time. Use timezone-qualified ISO timestamps in the documented subset (uppercase T/Z or numeric offset; no leap seconds). The validation helper also validates real calendar dates because optional JSON Schema format validators may be absent. Store retry/receipt times separately. aggregate_id is the producer's stable message or reservation reference, not assumed to be a CHUDUDI entity UUID. Canonical IDs in the envelope refer to authorized Shared Core mappings.

The schema and test cannot validate transport authenticity, actual membership or mapping, freshness, data rights or business rules; the gateway must do that. Timestamps and provider IDs have provenance but do not prove order or delivery. Payloads deliberately contain no guest message, attachment bytes, reservation details or secrets. Retrieve details through an authorized InnSync API (to be designed), or hold for human review if unavailable. Do not put personally identifiable values in opaque IDs.
