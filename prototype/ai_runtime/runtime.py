"""Offline, in-memory reference gate. No actual tools, models, network or side effects."""
from dataclasses import dataclass, field
from hashlib import sha256
import json


@dataclass(frozen=True)
class Scope:
    tenant: str
    property: str | None


@dataclass(frozen=True)
class Tool:
    name: str
    permission: str
    scope_kind: str
    effect: str
    fields: frozenset[str]
    units: int


@dataclass(frozen=True)
class Context:
    run_id: str
    principal: str
    scope: Scope
    purpose: str
    agent_tools: frozenset[str]
    principal_permissions: frozenset[str]
    delegated_permissions: frozenset[str]
    policy_version: str
    # Exact scope grant; a tenant-wide grant is explicit, not a wildcard.
    granted_scope: Scope
    max_steps: int
    budget_units: int


@dataclass(frozen=True)
class Approval:
    approval_id: str
    fingerprint: str
    expires_at: int
    approved: bool
    # Represents a trusted pre-verified approval record in this prototype.
    approver_authorized: bool


@dataclass(frozen=True)
class Result:
    outcome: str
    reason: str
    command_ref: str | None = None
    fingerprint: str | None = None


@dataclass
class Gate:
    context: Context
    tools: dict[str, Tool]
    modes: dict[str, str]
    steps: int = 0
    spent: int = 0
    stopped: bool = False
    audit: list[dict] = field(default_factory=list)
    accepted: dict[str, tuple[str, Result]] = field(default_factory=dict)
    consumed_approvals: set[str] = field(default_factory=set)
    approvals: dict[str, Approval] = field(default_factory=dict)

    def _record(self, tool_name, result):
        # Never log arguments or raw customer/model text. Unknown tool names omitted.
        self.audit.append({"run_id": self.context.run_id,
                           "tool": tool_name if tool_name in self.tools else "unknown",
                           "outcome": result.outcome, "reason": result.reason})
        return result

    def propose(self, name: str, args: dict, scope: Scope, action_id: str,
                now: int, approval_id: str | None = None) -> Result:
        c = self.context
        def done(outcome, reason, command_ref=None, fingerprint=None):
            return self._record(name, Result(outcome, reason, command_ref, fingerprint))

        if self.stopped:
            return done("deny", "run_stopped")
        if self.steps >= c.max_steps:
            self.stopped = True
            return done("deny", "step_limit")
        self.steps += 1
        if scope != c.scope or c.granted_scope != scope or not scope.tenant:
            return done("deny", "scope_mismatch")
        tool = self.tools.get(name)
        if tool is None:
            return done("deny", "unknown_tool")
        if (tool.scope_kind == "property" and not scope.property) or (
                tool.scope_kind == "tenant" and scope.property is not None):
            return done("deny", "scope_kind")
        if (name not in c.agent_tools or tool.permission not in c.principal_permissions
                or tool.permission not in c.delegated_permissions):
            return done("deny", "permission")
        if (not isinstance(action_id, str) or not action_id or len(action_id) > 100
                or not isinstance(args, dict) or set(args) != tool.fields
                or not all(isinstance(v, str) and 0 < len(v) <= 500 for v in args.values())):
            return done("deny", "invalid_arguments")
        # Scope and capability come from trusted configuration, not args.
        fp = sha256(json.dumps({
            "run": c.run_id, "principal": c.principal, "purpose": c.purpose,
            "tenant": scope.tenant, "property": scope.property, "policy": c.policy_version,
            "tool": name, "action_id": action_id, "args": args
        }, sort_keys=True, separators=(",", ":")).encode()).hexdigest()
        mode = self.modes.get(name, "deny")
        if mode not in {"auto", "draft", "approval"}:
            return done("deny", "policy")
        if action_id in self.accepted:
            old_fp, result = self.accepted[action_id]
            if old_fp != fp:
                return done("deny", "idempotency_conflict")
            return self._record(name, result)

        approval = None
        if mode == "approval":
            if approval_id is None:
                return done("approval_required", "human_decision", fingerprint=fp)
            approval = self.approvals.get(approval_id)
            if (approval is None or not approval.approved or not approval.approver_authorized
                    or approval.fingerprint != fp or approval.expires_at <= now
                    or approval_id in self.consumed_approvals):
                return done("deny", "invalid_approval")
        if tool.units < 0 or self.spent + tool.units > c.budget_units:
            return done("deny", "budget")
        self.spent += tool.units
        if approval:
            self.consumed_approvals.add(approval.approval_id)
        if mode == "draft" or tool.effect == "draft":
            result = Result("draft", "local_draft_only")
        elif tool.effect == "read":
            result = Result("mock_read", "no_domain_call")
        elif tool.effect == "command":
            result = Result("command_intent", "not_dispatched", "intent-" + fp[:24])
        else:
            result = Result("deny", "unknown_effect")
        if result.outcome != "deny":
            self.accepted[action_id] = (fp, result)
        return self._record(name, result)
