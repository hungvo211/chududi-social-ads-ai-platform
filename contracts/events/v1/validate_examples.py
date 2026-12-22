"""Validate synthetic events; not a production ingestion/authentication handler."""
import copy
import json
from datetime import datetime
from pathlib import Path
from jsonschema import Draft202012Validator, FormatChecker, ValidationError

ROOT = Path(__file__).resolve().parent
schema = json.loads((ROOT / "event-envelope.schema.json").read_text())
examples = json.loads((ROOT / "examples.json").read_text())
Draft202012Validator.check_schema(schema)
validator = Draft202012Validator(schema, format_checker=FormatChecker())

def validate(event):
    validator.validate(event)
    # jsonschema format checks can be optional depending on installed extras.
    for field in ("occurred_at", "published_at"):
        datetime.fromisoformat(event[field].replace("Z", "+00:00"))
    key = "reservation_ref" if event["aggregate_type"] == "reservation" else "message_ref"
    if event["aggregate_id"] != event["payload"][key]:
        raise ValueError("Aggregate ID must agree with source reference.")

for event in examples:
    validate(event)

mutations = [
    ("missing tenant", lambda e: e.pop("tenant_id")),
    ("missing property", lambda e: e.pop("property_id")),
    ("invalid UUID", lambda e: e.update(event_id="bad")),
    ("unsupported version", lambda e: e.update(schema_version="9.9")),
    ("unsupported event", lambda e: e.update(event_type="unknown.event")),
    ("invalid timestamp", lambda e: e.update(occurred_at="2026-12-22")),
    ("impossible date", lambda e: e.update(occurred_at="2026-02-30T00:00:00Z")),
    ("missing timezone", lambda e: e.update(occurred_at="2026-12-22T00:00:00")),
    ("wrong aggregate type", lambda e: e.update(aggregate_type="reservation")),
    ("wrong aggregate ref", lambda e: e.update(aggregate_id="synthetic-other")),
    ("unexpected guest text", lambda e: e["payload"].update(text="synthetic-text")),
    ("missing source", lambda e: e.pop("source_system")),
    ("invalid classification", lambda e: e.update(classification="public")),
]
for name, mutate in mutations:
    event = copy.deepcopy(examples[0])
    mutate(event)
    try:
        validate(event)
    except (ValidationError, ValueError):
        continue
    raise AssertionError(f"Unexpectedly accepted: {name}")

event = copy.deepcopy(examples[1])
event["payload"]["status"] = "fully_delivered_by_default"
try:
    validate(event)
except ValidationError:
    pass
else:
    raise AssertionError("Unexpectedly accepted invalid delivery status")

print(f"PASS: {len(examples)} valid examples; {len(mutations)+1} invalid examples rejected")
