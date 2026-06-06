from dataclasses import dataclass
from typing import Any

from api.schemas import Decision, RiskLevel


@dataclass(frozen=True)
class PolicyDecision:
    decision: Decision
    risk: RiskLevel
    reason: str
    policy_id: str | None = None


RESTRICTIVENESS: dict[str, int] = {
    "allow": 0,
    "redact_and_allow": 1,
    "require_approval": 2,
    "block": 3,
}


def _matches(pattern: str, value: str) -> bool:
    return pattern == "*" or pattern.lower() == value.lower()


class PolicyEngine:
    def evaluate(
        self,
        *,
        agent_type: str,
        tool_name: str,
        action: str,
        resource: str,
        destination: str,
        sensitivity: str,
        risk: RiskLevel,
        policies: list[dict[str, Any]],
    ) -> PolicyDecision:
        matching = [
            policy
            for policy in policies
            if _matches(policy["agent_type"], agent_type)
            and _matches(policy["tool_name"], tool_name)
            and _matches(policy["action"], action)
            and _matches(policy["resource"], resource)
            and _matches(policy["destination"], destination)
            and _matches(policy["sensitivity"], sensitivity)
        ]
        matching.sort(key=self._precedence, reverse=True)
        if matching:
            policy = matching[0]
            effect = policy["effect"]
            policy_risk = policy["risk_level"] or risk
            return PolicyDecision(
                effect,
                policy_risk,
                self._reason(effect, agent_type, tool_name, action, resource, destination, sensitivity),
                policy["id"],
            )

        if risk == "low":
            return PolicyDecision("allow", risk, "No policy matched. Low-risk actions are allowed by default.")
        if risk == "medium":
            return PolicyDecision("require_approval", risk, "No policy matched. Medium-risk actions require approval by default.")
        if risk == "high":
            return PolicyDecision("require_approval", risk, "No policy matched. High-risk actions require approval by default.")
        return PolicyDecision("require_approval", risk, "No policy matched. Critical actions require approval by default.")

    @staticmethod
    def _precedence(policy: dict[str, Any]) -> tuple[int, int]:
        specificity = sum(
            1
            for field in ("agent_type", "tool_name", "action", "resource", "destination", "sensitivity")
            if policy[field] != "*"
        )
        return RESTRICTIVENESS[policy["effect"]], specificity

    @staticmethod
    def _reason(effect: str, agent_type: str, tool_name: str, action: str, resource: str, destination: str, sensitivity: str) -> str:
        target = f"{tool_name}.{action} on {resource}"
        if destination and destination != "*":
            target = f"{target} to {destination}"
        if effect == "allow":
            return f"Policy allows {agent_type} to execute {target}."
        if effect == "redact_and_allow":
            return f"Policy allows {target} only after redacting {sensitivity} data."
        if effect == "block":
            return f"Policy blocks {target} because it matches {sensitivity} security controls."
        return f"Policy requires human approval for {target}."
