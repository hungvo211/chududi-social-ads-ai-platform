import unittest
from dataclasses import replace
from runtime import Approval, Context, Gate, Scope, Tool

A = Scope("tenant-a", "hotel-a")
B = Scope("tenant-a", "hotel-b")
FOREIGN = Scope("tenant-b", "hotel-a")
PERMS = frozenset({"crm.lead.read", "inbox.reply", "hospitality.booking.request"})
TOOLS = {
    "get_lead@1": Tool("get_lead@1", "crm.lead.read", "property", "read", frozenset({"lead_id"}), 1),
    "send@1": Tool("send@1", "inbox.reply", "property", "command", frozenset({"conversation_id", "draft_ref", "assignment_version"}), 2),
    "book@1": Tool("book@1", "hospitality.booking.request", "property", "command", frozenset({"lead_id", "quote_ref", "intent_ref"}), 3),
}
MODES = {"get_lead@1": "auto", "send@1": "auto", "book@1": "approval"}
CTX = Context("run-a", "service-a", A, "reception", frozenset(TOOLS), PERMS, PERMS, "policy-1", A, 10, 10)
BOOK = {"lead_id": "lead-a", "quote_ref": "q-a", "intent_ref": "i-a"}
SEND = {"conversation_id": "conv-a", "draft_ref": "draft-a", "assignment_version": "2"}


class RuntimeTests(unittest.TestCase):
    def gate(self, ctx=CTX, modes=None):
        return Gate(ctx, dict(TOOLS), dict(MODES if modes is None else modes))

    def test_read_lead_without_reservation(self):
        self.assertEqual(self.gate().propose("get_lead@1", {"lead_id": "lead-a"}, A, "read", 0).outcome, "mock_read")

    def test_cross_property_denied(self):
        self.assertEqual(self.gate().propose("send@1", SEND, B, "one", 0).reason, "scope_mismatch")

    def test_cross_tenant_denied(self):
        self.assertEqual(self.gate().propose("send@1", SEND, FOREIGN, "one", 0).reason, "scope_mismatch")

    def test_scope_grant_must_match(self):
        self.assertEqual(self.gate(replace(CTX, granted_scope=B)).propose("send@1", SEND, A, "one", 0).reason, "scope_mismatch")

    def test_missing_service_grant(self):
        g = self.gate(replace(CTX, principal_permissions=frozenset()))
        self.assertEqual(g.propose("send@1", SEND, A, "one", 0).reason, "permission")

    def test_missing_agent_allowlist(self):
        g = self.gate(replace(CTX, agent_tools=frozenset()))
        self.assertEqual(g.propose("send@1", SEND, A, "one", 0).reason, "permission")

    def test_missing_delegation(self):
        g = self.gate(replace(CTX, delegated_permissions=frozenset()))
        self.assertEqual(g.propose("send@1", SEND, A, "one", 0).reason, "permission")

    def test_unknown_tool(self):
        self.assertEqual(self.gate().propose("sql@1", {}, A, "one", 0).reason, "unknown_tool")

    def test_model_scope_injection(self):
        self.assertEqual(self.gate().propose("send@1", {**SEND, "tenant": "tenant-b"}, A, "one", 0).reason, "invalid_arguments")

    def test_default_policy_denied(self):
        self.assertEqual(self.gate(modes={}).propose("send@1", SEND, A, "one", 0).reason, "policy")

    def test_draft_mode_no_command(self):
        g = self.gate(modes={"send@1": "draft"})
        r = g.propose("send@1", SEND, A, "one", 0)
        self.assertEqual(r.outcome, "draft")
        self.assertIsNone(r.command_ref)

    def test_auto_only_creates_intent(self):
        r = self.gate().propose("send@1", SEND, A, "one", 0)
        self.assertEqual((r.outcome, r.reason), ("command_intent", "not_dispatched"))

    def test_booking_requires_approval(self):
        r = self.gate().propose("book@1", BOOK, A, "one", 0)
        self.assertEqual(r.outcome, "approval_required")
        self.assertIsNotNone(r.fingerprint)

    def test_valid_bound_approval(self):
        g = self.gate()
        r = g.propose("book@1", BOOK, A, "one", 0)
        g.approvals["ap"] = Approval("ap", r.fingerprint, 10, True, True)
        result = g.propose("book@1", BOOK, A, "one", 1, "ap")
        self.assertEqual(result.outcome, "command_intent")
        self.assertIn("ap", g.consumed_approvals)

    def test_changed_quote_invalidates_approval(self):
        g = self.gate()
        r = g.propose("book@1", BOOK, A, "one", 0)
        g.approvals["ap"] = Approval("ap", r.fingerprint, 10, True, True)
        self.assertEqual(g.propose("book@1", {**BOOK, "quote_ref": "q-b"}, A, "one", 1, "ap").reason, "invalid_approval")

    def test_expired_approval(self):
        g = self.gate()
        r = g.propose("book@1", BOOK, A, "one", 0)
        g.approvals["ap"] = Approval("ap", r.fingerprint, 2, True, True)
        self.assertEqual(g.propose("book@1", BOOK, A, "one", 2, "ap").reason, "invalid_approval")

    def test_unauthorized_approver(self):
        g = self.gate()
        r = g.propose("book@1", BOOK, A, "one", 0)
        g.approvals["ap"] = Approval("ap", r.fingerprint, 10, True, False)
        self.assertEqual(g.propose("book@1", BOOK, A, "one", 1, "ap").reason, "invalid_approval")

    def test_approval_reused_other_action(self):
        g = self.gate()
        r = g.propose("book@1", BOOK, A, "one", 0)
        g.approvals["ap"] = Approval("ap", r.fingerprint, 10, True, True)
        g.propose("book@1", BOOK, A, "one", 1, "ap")
        self.assertEqual(g.propose("book@1", BOOK, A, "two", 2, "ap").reason, "invalid_approval")

    def test_idempotent_retry_no_double_charge(self):
        g = self.gate()
        a = g.propose("send@1", SEND, A, "one", 0)
        b = g.propose("send@1", SEND, A, "one", 1)
        self.assertEqual(a, b)
        self.assertEqual(g.spent, 2)

    def test_conflicting_replay(self):
        g = self.gate()
        g.propose("send@1", SEND, A, "one", 0)
        self.assertEqual(g.propose("send@1", {**SEND, "draft_ref": "new"}, A, "one", 1).reason, "idempotency_conflict")

    def test_budget_limit(self):
        g = self.gate(replace(CTX, budget_units=1))
        self.assertEqual(g.propose("send@1", SEND, A, "one", 0).reason, "budget")
        self.assertEqual(g.spent, 0)

    def test_step_limit(self):
        g = self.gate(replace(CTX, max_steps=1))
        g.propose("send@1", SEND, A, "one", 0)
        self.assertEqual(g.propose("send@1", SEND, A, "two", 1).reason, "step_limit")

    def test_cancelled_run(self):
        g = self.gate()
        g.stopped = True
        self.assertEqual(g.propose("send@1", SEND, A, "one", 0).reason, "run_stopped")

    def test_property_tool_rejects_tenant_scope(self):
        s = Scope("tenant-a", None)
        g = self.gate(replace(CTX, scope=s, granted_scope=s))
        self.assertEqual(g.propose("send@1", SEND, s, "one", 0).reason, "scope_kind")

    def test_audit_does_not_log_args(self):
        g = self.gate()
        g.propose("send@1", {**SEND, "draft_ref": "private-example"}, A, "one", 0)
        self.assertNotIn("private-example", repr(g.audit))


if __name__ == "__main__":
    unittest.main()
