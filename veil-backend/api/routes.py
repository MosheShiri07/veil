from fastapi import APIRouter, HTTPException, Query, status

from . import state
from .schemas import (
    Agent,
    AgentCreate,
    Approval,
    ApprovalDecisionRequest,
    AuditEvent,
    DashboardStats,
    DemoRunResponse,
    Detection,
    Integration,
    Policy,
    PolicyCreate,
    PolicyUpdate,
    ToolCall,
    ToolCallGuardRequest,
    ToolCallGuardResponse,
)


router = APIRouter(prefix="/api")
legacy_router = APIRouter(prefix="/api/v1")


@router.get("/health")
@legacy_router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "database": state.database.path}


@router.post("/guard/tool-call", response_model=ToolCallGuardResponse)
def guard_tool_call(payload: ToolCallGuardRequest) -> ToolCallGuardResponse:
    return state.tool_call_guard.evaluate(payload)


@router.get("/activity", response_model=list[ToolCall])
def activity(limit: int = Query(default=100, ge=1, le=500)) -> list[dict]:
    return state.repository.list_tool_calls(limit=limit)


@router.get("/approvals", response_model=list[Approval])
def list_approvals() -> list[dict]:
    return state.repository.list_approvals()


@router.post("/approvals/{approval_id}/approve", response_model=Approval)
def approve(approval_id: str, payload: ApprovalDecisionRequest | None = None) -> dict:
    approval = state.repository.get_approval(approval_id)
    if approval is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Approval not found")
    if approval["status"] != "pending":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Approval has already been decided")
    approver = payload.approved_by if payload else "dashboard_operator"
    updated = state.repository.update_approval(approval_id, "approved", approver)
    tool_call = approval["tool_call"] or {}
    state.repository.create_audit_event(
        "approval.approved",
        "info",
        f"Approved action {tool_call.get('tool_name', 'unknown')} {tool_call.get('action', 'unknown')}.",
        {"approval_id": approval_id, "tool_call_id": approval["tool_call_id"], "approved_by": approver},
        agent_id=tool_call.get("agent_id"),
        tool_call_id=approval["tool_call_id"],
    )
    return updated or {}


@router.post("/approvals/{approval_id}/reject", response_model=Approval)
def reject(approval_id: str, payload: ApprovalDecisionRequest | None = None) -> dict:
    approval = state.repository.get_approval(approval_id)
    if approval is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Approval not found")
    if approval["status"] != "pending":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Approval has already been decided")
    approver = payload.approved_by if payload else "dashboard_operator"
    updated = state.repository.update_approval(approval_id, "rejected", approver)
    tool_call = approval["tool_call"] or {}
    state.repository.create_audit_event(
        "approval.rejected",
        "warning",
        f"Rejected action {tool_call.get('tool_name', 'unknown')} {tool_call.get('action', 'unknown')}.",
        {"approval_id": approval_id, "tool_call_id": approval["tool_call_id"], "rejected_by": approver},
        agent_id=tool_call.get("agent_id"),
        tool_call_id=approval["tool_call_id"],
    )
    return updated or {}


@router.post("/approvals/{approval_id}/execute", response_model=Approval)
def execute_approved_action(approval_id: str, payload: ApprovalDecisionRequest | None = None) -> dict:
    approval = state.repository.get_approval(approval_id)
    if approval is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Approval not found")
    if approval["status"] != "approved":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Only approved actions can be executed")

    tool_call = approval["tool_call"] or {}
    if tool_call.get("execution_status") == "executed":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Action has already been executed")

    operator = payload.approved_by if payload else "dashboard_operator"
    state.repository.update_tool_call_execution_status(approval["tool_call_id"], "executed")
    state.repository.create_audit_event(
        "tool_call.executed",
        "info",
        f"Mock-executed approved action {tool_call.get('tool_name', 'unknown')} {tool_call.get('action', 'unknown')}.",
        {"approval_id": approval_id, "tool_call_id": approval["tool_call_id"], "executed_by": operator, "mode": "mock"},
        agent_id=tool_call.get("agent_id"),
        tool_call_id=approval["tool_call_id"],
    )
    return state.repository.get_approval(approval_id) or {}


@router.get("/policies", response_model=list[Policy])
def list_policies() -> list[dict]:
    return state.repository.list_policies()


@router.post("/policies", response_model=Policy, status_code=status.HTTP_201_CREATED)
def create_policy(payload: PolicyCreate) -> dict:
    return state.repository.create_policy(payload)


@router.put("/policies/{policy_id}", response_model=Policy)
def update_policy(policy_id: str, payload: PolicyUpdate) -> dict:
    policy = state.repository.update_policy(policy_id, payload)
    if policy is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Policy not found")
    return policy


@router.delete("/policies/{policy_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_policy(policy_id: str) -> None:
    if not state.repository.delete_policy(policy_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Policy not found")


@router.get("/audit", response_model=list[AuditEvent])
def audit(limit: int = Query(default=200, ge=1, le=1000)) -> list[dict]:
    return state.repository.list_audit_events(limit=limit)


@router.get("/agents", response_model=list[Agent])
def list_agents() -> list[dict]:
    return state.repository.list_agents()


@router.post("/agents", response_model=Agent, status_code=status.HTTP_201_CREATED)
def create_agent(payload: AgentCreate) -> dict:
    return state.repository.create_agent(payload)


@router.get("/detections", response_model=list[Detection])
def detections(limit: int = Query(default=200, ge=1, le=1000)) -> list[dict]:
    return state.repository.list_detections(limit=limit)


@router.get("/integrations", response_model=list[Integration])
def integrations() -> list[dict]:
    return state.repository.list_integrations()


@router.get("/dashboard", response_model=DashboardStats)
def dashboard() -> dict[str, int]:
    return state.repository.dashboard_stats()


@router.post("/demo/run", response_model=DemoRunResponse)
def run_demo() -> DemoRunResponse:
    return state.demo_simulator.run_all()


@router.post("/demo/customer-support", response_model=ToolCallGuardResponse)
def run_customer_support_demo() -> ToolCallGuardResponse:
    return state.demo_simulator.customer_support()


@router.post("/demo/developer-agent", response_model=ToolCallGuardResponse)
def run_developer_agent_demo() -> ToolCallGuardResponse:
    return state.demo_simulator.developer_agent()


@router.post("/demo/finance-agent", response_model=ToolCallGuardResponse)
def run_finance_agent_demo() -> ToolCallGuardResponse:
    return state.demo_simulator.finance_agent()


@router.post("/demo/soc-agent", response_model=ToolCallGuardResponse)
def run_soc_agent_demo() -> ToolCallGuardResponse:
    return state.demo_simulator.soc_agent()


@router.post("/demo/prompt-injection", response_model=ToolCallGuardResponse)
def run_prompt_injection_demo() -> ToolCallGuardResponse:
    return state.demo_simulator.prompt_injection()
