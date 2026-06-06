from datetime import datetime, timezone
from typing import Any, Literal

from pydantic import BaseModel, Field


Decision = Literal["allow", "block", "require_approval", "redact_and_allow"]
RiskLevel = Literal["low", "medium", "high", "critical"]
ApprovalStatus = Literal["pending", "approved", "rejected"]
ExecutionStatus = Literal["not_applicable", "pending_approval", "ready", "executed", "blocked", "rejected"]
AgentStatus = Literal["active", "idle", "suspended", "error"]
PolicyEffect = Literal["allow", "block", "require_approval", "redact_and_allow"]
AuditSeverity = Literal["info", "warning", "high", "critical"]
DetectionType = Literal["sensitive_data", "prompt_injection", "permission"]
IntegrationStatus = Literal["mocked", "planned", "connected", "disabled"]


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


JsonValue = dict[str, Any] | list[Any] | str | int | float | bool | None


class Detection(BaseModel):
    id: str
    tool_call_id: str
    detection_type: DetectionType
    label: str
    severity: AuditSeverity
    evidence: str
    created_at: str


class DetectionResult(BaseModel):
    detection_type: DetectionType
    label: str
    severity: AuditSeverity
    evidence: str


class Agent(BaseModel):
    id: str
    name: str
    type: str = "custom"
    description: str = ""
    status: AgentStatus = "active"
    created_at: str
    updated_at: str


class AgentCreate(BaseModel):
    id: str | None = None
    name: str = Field(..., min_length=1)
    type: str = Field(default="custom", min_length=1)
    description: str = ""
    status: AgentStatus = "active"


class Policy(BaseModel):
    id: str
    name: str
    agent_type: str = "*"
    tool_name: str
    action: str
    resource: str
    destination: str = "*"
    sensitivity: str = "*"
    effect: PolicyEffect
    risk_level: RiskLevel
    requires_approval: bool = False
    created_at: str
    updated_at: str


class PolicyCreate(BaseModel):
    name: str = Field(..., min_length=1)
    agent_type: str = Field(default="*", min_length=1)
    tool_name: str = Field(..., min_length=1)
    action: str = Field(..., min_length=1)
    resource: str = Field(..., min_length=1)
    destination: str = Field(default="*", min_length=1)
    sensitivity: str = Field(default="*", min_length=1)
    effect: PolicyEffect
    risk_level: RiskLevel
    requires_approval: bool = False


class PolicyUpdate(PolicyCreate):
    pass


class ToolCallGuardRequest(BaseModel):
    agent_id: str = Field(..., min_length=1)
    agent_type: str = Field(default="custom", min_length=1)
    tool_name: str = Field(..., min_length=1)
    action: str = Field(..., min_length=1)
    resource: str = Field(..., min_length=1)
    destination: str = Field(default="internal", min_length=1)
    input: dict[str, Any] = Field(default_factory=dict)
    requested_scopes: list[str] = Field(default_factory=list)
    requested_by: str = "agent"


class ToolCallGuardResponse(BaseModel):
    decision: Decision
    risk: RiskLevel
    reason: str
    redacted_input: JsonValue = None
    redactions: list[str] = Field(default_factory=list)
    detections: list[DetectionResult] = Field(default_factory=list)
    approval_id: str | None = None
    tool_call_id: str


class ToolCall(BaseModel):
    id: str
    agent_id: str
    agent_type: str
    agent_name: str | None = None
    tool_name: str
    action: str
    resource: str
    destination: str
    input_json: JsonValue
    redacted_input_json: JsonValue
    detected_sensitive_types_json: JsonValue
    detected_injection_patterns_json: JsonValue
    decision: Decision
    execution_status: ExecutionStatus = "not_applicable"
    risk_level: RiskLevel
    reason: str
    created_at: str


class Approval(BaseModel):
    id: str
    tool_call_id: str
    status: ApprovalStatus
    requested_by: str
    approved_by: str | None = None
    reason: str
    created_at: str
    updated_at: str
    tool_call: ToolCall | None = None


class AuditEvent(BaseModel):
    id: str
    agent_id: str | None = None
    tool_call_id: str | None = None
    event_type: str
    severity: AuditSeverity
    message: str
    metadata_json: JsonValue
    created_at: str


class Integration(BaseModel):
    id: str
    name: str
    type: str
    status: IntegrationStatus
    created_at: str
    updated_at: str


class ApprovalDecisionRequest(BaseModel):
    approved_by: str = "dashboard_operator"


class DashboardStats(BaseModel):
    protected_agents: int
    total_interceptions: int
    allowed_actions: int
    redacted_actions: int
    blocked_actions: int
    pending_approvals: int
    critical_events: int
    high_risk_agents: int
    prompt_injection_detections: int


class DemoRunResponse(BaseModel):
    title: str
    results: list[ToolCallGuardResponse]
