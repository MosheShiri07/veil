from .repository import VeilRepository


class AuditLogger:
    def __init__(self, repository: VeilRepository) -> None:
        self.repository = repository

    def record(self, event_type: str, severity: str, message: str, metadata: dict, agent_id: str | None = None, tool_call_id: str | None = None) -> dict:
        return self.repository.create_audit_event(
            event_type,
            severity,
            message,
            metadata,
            agent_id=agent_id,
            tool_call_id=tool_call_id,
        )
