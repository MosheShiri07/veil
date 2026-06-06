from api.schemas import DetectionResult, ToolCallGuardRequest, ToolCallGuardResponse

from .permissions import PermissionEngine
from .policy_engine import PolicyDecision, PolicyEngine
from .prompt_injection import PromptInjectionDetector
from .redaction import RedactionEngine
from .repository import VeilRepository
from .tool_risk import ToolRiskEngine


class ToolCallGuard:
    def __init__(
        self,
        repository: VeilRepository,
        redaction_engine: RedactionEngine | None = None,
        risk_engine: ToolRiskEngine | None = None,
        policy_engine: PolicyEngine | None = None,
        prompt_injection_detector: PromptInjectionDetector | None = None,
        permission_engine: PermissionEngine | None = None,
    ) -> None:
        self.repository = repository
        self.redaction_engine = redaction_engine or RedactionEngine()
        self.risk_engine = risk_engine or ToolRiskEngine()
        self.policy_engine = policy_engine or PolicyEngine()
        self.prompt_injection_detector = prompt_injection_detector or PromptInjectionDetector()
        self.permission_engine = permission_engine or PermissionEngine()

    def evaluate(self, request: ToolCallGuardRequest) -> ToolCallGuardResponse:
        agent = self.repository.ensure_agent(request.agent_id, request.agent_type)
        prompt_detections = self.prompt_injection_detector.detect(request.input)
        sensitive_detections = self.redaction_engine.detect(request.input)
        redacted_input = self.redaction_engine.redact(request.input)
        detections = [*prompt_detections, *sensitive_detections]
        sensitivity = "prompt_injection" if prompt_detections else self.redaction_engine.sensitivity(sensitive_detections)

        risk = self.risk_engine.classify(
            request.action,
            destination=request.destination,
            sensitivity=sensitivity,
            detections=detections,
        )
        permission_decision = self.permission_engine.evaluate(
            agent_type=request.agent_type,
            tool_name=request.tool_name,
            action=request.action,
            requested_scopes=request.requested_scopes,
        )
        if permission_decision.detection:
            detections.append(permission_decision.detection)

        policy_decision = self.policy_engine.evaluate(
            agent_type=request.agent_type,
            tool_name=request.tool_name,
            action=request.action,
            resource=request.resource,
            destination=request.destination,
            sensitivity=sensitivity,
            risk=risk,
            policies=self.repository.list_policies(),
        )
        final_decision = self._resolve_decision(policy_decision, permission_decision.effect, bool(prompt_detections))

        tool_call = self.repository.create_tool_call(
            agent_id=agent["id"],
            agent_type=request.agent_type,
            tool_name=request.tool_name,
            action=request.action,
            resource=request.resource,
            destination=request.destination,
            original_input=request.input,
            redacted_input=redacted_input,
            sensitive_types=[detection.label for detection in sensitive_detections],
            injection_patterns=[detection.label for detection in prompt_detections],
            decision=final_decision.decision,
            risk_level=final_decision.risk,
            reason=final_decision.reason,
        )
        self.repository.create_detections(tool_call["id"], detections)

        severity = self._audit_severity(final_decision.decision, final_decision.risk)
        self.repository.create_audit_event(
            event_type=f"tool_call.{final_decision.decision}",
            severity=severity,
            message=f"{final_decision.decision.replace('_', ' ').title()} {request.tool_name} {request.action} for {agent['name']}.",
            metadata={
                "tool_call_id": tool_call["id"],
                "agent_id": agent["id"],
                "agent_type": request.agent_type,
                "tool_name": request.tool_name,
                "action": request.action,
                "resource": request.resource,
                "destination": request.destination,
                "sensitivity": sensitivity,
                "risk": final_decision.risk,
                "policy_id": final_decision.policy_id,
                "detections": [detection.model_dump() for detection in detections],
            },
            agent_id=agent["id"],
            tool_call_id=tool_call["id"],
        )

        approval_id = None
        if final_decision.decision == "require_approval":
            approval = self.repository.create_approval(
                tool_call_id=tool_call["id"],
                requested_by=request.requested_by or agent["id"],
                reason=final_decision.reason,
            )
            approval_id = approval["id"]
            self.repository.create_audit_event(
                event_type="approval.created",
                severity="critical" if final_decision.risk == "critical" else "warning",
                message=f"Created approval request for {request.tool_name} {request.action}.",
                metadata={"approval_id": approval_id, "tool_call_id": tool_call["id"]},
                agent_id=agent["id"],
                tool_call_id=tool_call["id"],
            )

        return ToolCallGuardResponse(
            decision=final_decision.decision,
            risk=final_decision.risk,
            reason=final_decision.reason,
            redacted_input=redacted_input if final_decision.decision != "block" else None,
            redactions=sorted({detection.label for detection in sensitive_detections}),
            detections=detections,
            approval_id=approval_id,
            tool_call_id=tool_call["id"],
        )

    @staticmethod
    def _resolve_decision(policy_decision: PolicyDecision, permission_effect: str, has_prompt_injection: bool) -> PolicyDecision:
        if has_prompt_injection:
            return PolicyDecision("block", "critical", "Prompt injection attempt detected in tool-call input.", policy_decision.policy_id)
        if permission_effect == "block":
            return PolicyDecision("block", "critical", "Agent is not permitted to execute the requested tool action.", policy_decision.policy_id)
        if permission_effect == "require_approval" and policy_decision.decision in {"allow", "redact_and_allow"}:
            return PolicyDecision("require_approval", policy_decision.risk, "Agent permissions require human approval for this action.", policy_decision.policy_id)
        return policy_decision

    @staticmethod
    def _audit_severity(decision: str, risk: str) -> str:
        if decision == "block" or risk == "critical":
            return "critical" if risk == "critical" else "high"
        if decision == "require_approval":
            return "warning"
        return "info"
