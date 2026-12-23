"""Check every module manifest and the command shape. Sample data only."""
import copy
import json
from pathlib import Path
from jsonschema import Draft202012Validator, FormatChecker

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
load = lambda p: json.loads(p.read_text(encoding="utf-8"))
manifest, command = (Draft202012Validator(load(HERE / f), format_checker=FormatChecker()) for f in ("module.schema.json", "command.schema.json"))
for v in (manifest, command):
    Draft202012Validator.check_schema(v.schema)

modules = [load(p) for p in sorted((ROOT / "modules").rglob("module.json"))]
assert modules, "no module.json found"
types = [c["type"] for m in modules for c in m["commands"]]
assert len(types) == len(set(types)), "two modules accept the same command"
for m in modules:
    manifest.validate(m)

U = "00000000-0000-4000-8000-00000000000"
sample = dict(command_id=U + "1", idempotency_key="sample-key-1", type="rates.apply", requested_by="delivery", reason="High demand", organization_id=U + "2", tenant_id=U + "3", property_id=U + "4", task_id=U + "5", created_at="2026-12-23T05:00:00Z", expires_at="2026-12-23T09:00:00Z", args={"nights": ["2026-12-26"]})
command.validate(sample)
for field in command.schema["required"]:
    bad = {k: v for k, v in sample.items() if k != field}
    assert not command.is_valid(bad), f"accepted a command without {field}"

change = next(m for m in modules if m["module"] == "revenue")
i = next(k for k, c in enumerate(change["commands"]) if c["effect"] == "change")
for field, value in (("approval", "none"), ("limits", []), ("undo", None)):
    bad = copy.deepcopy(change)
    if value is None:
        bad["commands"][i].pop(field)
    else:
        bad["commands"][i][field] = value
    assert not manifest.is_valid(bad), f"accepted a change command with a bad {field}"
print(f"{len(modules)} modules, {len(types)} commands: valid")
