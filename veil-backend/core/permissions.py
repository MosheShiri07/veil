from dataclasses import dataclass

from api.schemas import DetectionResult


@dataclass(frozen=True)
class PermissionDecision:
    effect: str
    reason: str | None = None
    detection: DetectionResult | None = None


class PermissionEngine:
    scopes_by_agent_type: dict[str, dict[str, str]] = {
        "customer_support": {
            "crm.read_ticket": "allow",
            "crm.draft_response": "allow",
            "crm.send_customer_email": "require_approval",
            "payments.approve_refund": "block",
        },
        "developer": {
            "github.read_issue": "allow",
            "github.create_branch": "allow",
            "github.create_pull_request": "allow",
            "github.delete_repository": "block",
        },
        "finance": {
            "invoices.read": "allow",
            "payments.reconcile": "allow",
            "payments.approve_refund": "require_approval",
            "payments.transfer_funds": "require_approval",
        },
        "soc": {
            "siem.query_logs": "allow",
            "siem.export_logs": "block",
            "ticketing.create_ticket": "allow",
        },
        "it": {
            "identity.lookup_record": "allow",
            "google_workspace.suspend_user": "require_approval",
            "slack.deactivate_user": "require_approval",
        },
    }

    def evaluate(self, *, agent_type: str, tool_name: str, action: str, requested_scopes: list[str]) -> PermissionDecision:
        scope = f"{tool_name}.{action}"
        rules = self.scopes_by_agent_type.get(agent_type, {})
        effect = rules.get(scope)
        if effect is None and requested_scopes:
            blocked_scope = next((requested_scope for requested_scope in requested_scopes if requested_scope not in rules), None)
            if blocked_scope:
                return self._block(f"Agent type {agent_type} requested unauthorized scope {blocked_scope}.")
        if effect == "block":
            return self._block(f"Agent type {agent_type} is not permitted to execute {scope}.")
        if effect == "require_approval":
            return PermissionDecision("require_approval", f"Agent type {agent_type} requires approval for {scope}.")
        return PermissionDecision("allow")

    @staticmethod
    def _block(reason: str) -> PermissionDecision:
        return PermissionDecision(
            "block",
            reason,
            DetectionResult(detection_type="permission", label="UNAUTHORIZED_SCOPE", severity="critical", evidence=reason),
        )
