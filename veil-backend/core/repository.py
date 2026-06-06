from typing import Any

from api.schemas import AgentCreate, PolicyCreate, PolicyUpdate, utc_now

from .database import Database, create_id, decode_json, encode_json


def _agent(row: Any) -> dict[str, Any]:
    return dict(row)


def _policy(row: Any) -> dict[str, Any]:
    data = dict(row)
    data["requires_approval"] = bool(data["requires_approval"])
    return data


def _tool_call(row: Any) -> dict[str, Any]:
    data = dict(row)
    data["input_json"] = decode_json(data["input_json"])
    data["redacted_input_json"] = decode_json(data["redacted_input_json"])
    data["detected_sensitive_types_json"] = decode_json(data["detected_sensitive_types_json"])
    data["detected_injection_patterns_json"] = decode_json(data["detected_injection_patterns_json"])
    return data


def _audit(row: Any) -> dict[str, Any]:
    data = dict(row)
    data["metadata_json"] = decode_json(data["metadata_json"])
    return data


def _detection(row: Any) -> dict[str, Any]:
    return dict(row)


def _integration(row: Any) -> dict[str, Any]:
    return dict(row)


class VeilRepository:
    def __init__(self, database: Database) -> None:
        self.db = database

    def list_agents(self) -> list[dict[str, Any]]:
        with self.db.lock:
            rows = self.db.connection.execute("SELECT * FROM agents ORDER BY created_at DESC").fetchall()
        return [_agent(row) for row in rows]

    def get_agent(self, agent_id: str) -> dict[str, Any] | None:
        row = self.db.connection.execute("SELECT * FROM agents WHERE id = ?", (agent_id,)).fetchone()
        return _agent(row) if row else None

    def create_agent(self, payload: AgentCreate) -> dict[str, Any]:
        agent_id = payload.id or create_id("agent")
        now = utc_now()
        self.db.connection.execute(
            """
            INSERT INTO agents (id, name, type, description, status, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (agent_id, payload.name, payload.type, payload.description, payload.status, now, now),
        )
        self.db.connection.commit()
        return self.get_agent(agent_id) or {}

    def ensure_agent(self, agent_id: str, agent_type: str = "custom") -> dict[str, Any]:
        agent = self.get_agent(agent_id)
        if agent:
            if agent.get("type") != agent_type and agent_type != "custom":
                self.db.connection.execute("UPDATE agents SET type = ?, updated_at = ? WHERE id = ?", (agent_type, utc_now(), agent_id))
                self.db.connection.commit()
                return self.get_agent(agent_id) or agent
            return agent
        return self.create_agent(
            AgentCreate(
                id=agent_id,
                name=agent_id.replace("_", " ").title(),
                type=agent_type,
                description="Auto-registered protected AI runtime agent.",
            )
        )

    def list_policies(self) -> list[dict[str, Any]]:
        with self.db.lock:
            rows = self.db.connection.execute("SELECT * FROM policies ORDER BY created_at DESC").fetchall()
        return [_policy(row) for row in rows]

    def get_policy(self, policy_id: str) -> dict[str, Any] | None:
        row = self.db.connection.execute("SELECT * FROM policies WHERE id = ?", (policy_id,)).fetchone()
        return _policy(row) if row else None

    def create_policy(self, payload: PolicyCreate) -> dict[str, Any]:
        policy_id = create_id("pol")
        now = utc_now()
        self.db.connection.execute(
            """
            INSERT INTO policies
            (id, name, agent_type, tool_name, action, resource, destination, sensitivity, effect, risk_level,
             requires_approval, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                policy_id,
                payload.name,
                payload.agent_type,
                payload.tool_name,
                payload.action,
                payload.resource,
                payload.destination,
                payload.sensitivity,
                payload.effect,
                payload.risk_level,
                int(payload.requires_approval),
                now,
                now,
            ),
        )
        self.db.connection.commit()
        return self.get_policy(policy_id) or {}

    def update_policy(self, policy_id: str, payload: PolicyUpdate) -> dict[str, Any] | None:
        if self.get_policy(policy_id) is None:
            return None
        now = utc_now()
        self.db.connection.execute(
            """
            UPDATE policies
            SET name = ?, agent_type = ?, tool_name = ?, action = ?, resource = ?, destination = ?,
                sensitivity = ?, effect = ?, risk_level = ?, requires_approval = ?, updated_at = ?
            WHERE id = ?
            """,
            (
                payload.name,
                payload.agent_type,
                payload.tool_name,
                payload.action,
                payload.resource,
                payload.destination,
                payload.sensitivity,
                payload.effect,
                payload.risk_level,
                int(payload.requires_approval),
                now,
                policy_id,
            ),
        )
        self.db.connection.commit()
        return self.get_policy(policy_id)

    def delete_policy(self, policy_id: str) -> bool:
        cursor = self.db.connection.execute("DELETE FROM policies WHERE id = ?", (policy_id,))
        self.db.connection.commit()
        return cursor.rowcount > 0

    def create_tool_call(
        self,
        *,
        agent_id: str,
        agent_type: str,
        tool_name: str,
        action: str,
        resource: str,
        destination: str,
        original_input: Any,
        redacted_input: Any,
        sensitive_types: list[str],
        injection_patterns: list[str],
        decision: str,
        risk_level: str,
        reason: str,
    ) -> dict[str, Any]:
        tool_call_id = create_id("tc")
        now = utc_now()
        self.db.connection.execute(
            """
            INSERT INTO tool_calls
            (id, agent_id, agent_type, tool_name, action, resource, destination, input_json, redacted_input_json,
             detected_sensitive_types_json, detected_injection_patterns_json, decision, execution_status, risk_level, reason, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                tool_call_id,
                agent_id,
                agent_type,
                tool_name,
                action,
                resource,
                destination,
                encode_json(redacted_input),
                encode_json(redacted_input),
                encode_json(sorted(set(sensitive_types))),
                encode_json(sorted(set(injection_patterns))),
                decision,
                self._initial_execution_status(decision),
                risk_level,
                reason,
                now,
            ),
        )
        self.db.connection.commit()
        return self.get_tool_call(tool_call_id) or {}

    @staticmethod
    def _initial_execution_status(decision: str) -> str:
        if decision == "require_approval":
            return "pending_approval"
        if decision == "block":
            return "blocked"
        return "not_applicable"

    def list_tool_calls(self, limit: int = 100) -> list[dict[str, Any]]:
        with self.db.lock:
            rows = self.db.connection.execute(
                """
                SELECT tool_calls.*, agents.name AS agent_name
                FROM tool_calls
                LEFT JOIN agents ON agents.id = tool_calls.agent_id
                ORDER BY tool_calls.created_at DESC
                LIMIT ?
                """,
                (limit,),
            ).fetchall()
        return [_tool_call(row) for row in rows]

    def get_tool_call(self, tool_call_id: str) -> dict[str, Any] | None:
        row = self.db.connection.execute(
            """
            SELECT tool_calls.*, agents.name AS agent_name
            FROM tool_calls
            LEFT JOIN agents ON agents.id = tool_calls.agent_id
            WHERE tool_calls.id = ?
            """,
            (tool_call_id,),
        ).fetchone()
        return _tool_call(row) if row else None

    def create_detection(self, *, tool_call_id: str, detection_type: str, label: str, severity: str, evidence: str) -> dict[str, Any]:
        detection_id = create_id("det")
        now = utc_now()
        self.db.connection.execute(
            """
            INSERT INTO detections (id, tool_call_id, detection_type, label, severity, evidence, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (detection_id, tool_call_id, detection_type, label, severity, evidence[:500], now),
        )
        self.db.connection.commit()
        return self.get_detection(detection_id) or {}

    def create_detections(self, tool_call_id: str, detections: list[Any]) -> list[dict[str, Any]]:
        return [
            self.create_detection(
                tool_call_id=tool_call_id,
                detection_type=detection.detection_type,
                label=detection.label,
                severity=detection.severity,
                evidence=detection.evidence,
            )
            for detection in detections
        ]

    def get_detection(self, detection_id: str) -> dict[str, Any] | None:
        row = self.db.connection.execute("SELECT * FROM detections WHERE id = ?", (detection_id,)).fetchone()
        return _detection(row) if row else None

    def list_detections(self, limit: int = 200) -> list[dict[str, Any]]:
        with self.db.lock:
            rows = self.db.connection.execute("SELECT * FROM detections ORDER BY created_at DESC LIMIT ?", (limit,)).fetchall()
        return [_detection(row) for row in rows]

    def create_approval(self, *, tool_call_id: str, requested_by: str, reason: str) -> dict[str, Any]:
        approval_id = create_id("apr")
        now = utc_now()
        self.db.connection.execute(
            """
            INSERT INTO approvals (id, tool_call_id, status, requested_by, approved_by, reason, created_at, updated_at)
            VALUES (?, ?, 'pending', ?, NULL, ?, ?, ?)
            """,
            (approval_id, tool_call_id, requested_by, reason, now, now),
        )
        self.db.connection.commit()
        return self.get_approval(approval_id) or {}

    def list_approvals(self) -> list[dict[str, Any]]:
        with self.db.lock:
            rows = self.db.connection.execute("SELECT * FROM approvals ORDER BY created_at DESC").fetchall()
            approvals = [dict(row) for row in rows]
            for approval in approvals:
                approval["tool_call"] = self.get_tool_call(approval["tool_call_id"])
        return approvals

    def get_approval(self, approval_id: str) -> dict[str, Any] | None:
        row = self.db.connection.execute("SELECT * FROM approvals WHERE id = ?", (approval_id,)).fetchone()
        if not row:
            return None
        approval = dict(row)
        approval["tool_call"] = self.get_tool_call(approval["tool_call_id"])
        return approval

    def update_approval(self, approval_id: str, status: str, approved_by: str) -> dict[str, Any] | None:
        approval = self.get_approval(approval_id)
        if approval is None:
            return None
        self.db.connection.execute(
            "UPDATE approvals SET status = ?, approved_by = ?, updated_at = ? WHERE id = ?",
            (status, approved_by, utc_now(), approval_id),
        )
        execution_status = "ready" if status == "approved" else "rejected"
        self.update_tool_call_execution_status(approval["tool_call_id"], execution_status)
        self.db.connection.commit()
        return self.get_approval(approval_id)

    def update_tool_call_execution_status(self, tool_call_id: str, execution_status: str) -> dict[str, Any] | None:
        if self.get_tool_call(tool_call_id) is None:
            return None
        self.db.connection.execute(
            "UPDATE tool_calls SET execution_status = ? WHERE id = ?",
            (execution_status, tool_call_id),
        )
        self.db.connection.commit()
        return self.get_tool_call(tool_call_id)

    def create_audit_event(
        self,
        event_type: str,
        severity: str,
        message: str,
        metadata: Any,
        *,
        agent_id: str | None = None,
        tool_call_id: str | None = None,
    ) -> dict[str, Any]:
        audit_id = create_id("audit")
        now = utc_now()
        self.db.connection.execute(
            """
            INSERT INTO audit_events (id, agent_id, tool_call_id, event_type, severity, message, metadata_json, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (audit_id, agent_id, tool_call_id, event_type, severity, message, encode_json(metadata), now),
        )
        self.db.connection.commit()
        return self.get_audit_event(audit_id) or {}

    def get_audit_event(self, audit_id: str) -> dict[str, Any] | None:
        row = self.db.connection.execute("SELECT * FROM audit_events WHERE id = ?", (audit_id,)).fetchone()
        return _audit(row) if row else None

    def list_audit_events(self, limit: int = 200) -> list[dict[str, Any]]:
        with self.db.lock:
            rows = self.db.connection.execute("SELECT * FROM audit_events ORDER BY created_at DESC LIMIT ?", (limit,)).fetchall()
        return [_audit(row) for row in rows]

    def list_integrations(self) -> list[dict[str, Any]]:
        with self.db.lock:
            rows = self.db.connection.execute("SELECT * FROM integrations ORDER BY name ASC").fetchall()
        return [_integration(row) for row in rows]

    def dashboard_stats(self) -> dict[str, int]:
        with self.db.lock:
            protected_agents = self.db.connection.execute("SELECT COUNT(*) FROM agents").fetchone()[0]
            allowed_actions = self.db.connection.execute("SELECT COUNT(*) FROM tool_calls WHERE decision = 'allow'").fetchone()[0]
            redacted_actions = self.db.connection.execute("SELECT COUNT(*) FROM tool_calls WHERE decision = 'redact_and_allow'").fetchone()[0]
            blocked_actions = self.db.connection.execute("SELECT COUNT(*) FROM tool_calls WHERE decision = 'block'").fetchone()[0]
            pending_approvals = self.db.connection.execute("SELECT COUNT(*) FROM approvals WHERE status = 'pending'").fetchone()[0]
            critical_events = self.db.connection.execute("SELECT COUNT(*) FROM audit_events WHERE severity = 'critical'").fetchone()[0]
            total_interceptions = self.db.connection.execute("SELECT COUNT(*) FROM tool_calls").fetchone()[0]
            high_risk_agents = self.db.connection.execute(
                "SELECT COUNT(DISTINCT agent_id) FROM tool_calls WHERE risk_level IN ('high', 'critical')"
            ).fetchone()[0]
            prompt_injection_detections = self.db.connection.execute(
                "SELECT COUNT(*) FROM detections WHERE detection_type = 'prompt_injection'"
            ).fetchone()[0]
        return {
            "protected_agents": protected_agents,
            "total_interceptions": total_interceptions,
            "allowed_actions": allowed_actions,
            "redacted_actions": redacted_actions,
            "blocked_actions": blocked_actions,
            "pending_approvals": pending_approvals,
            "critical_events": critical_events,
            "high_risk_agents": high_risk_agents,
            "prompt_injection_detections": prompt_injection_detections,
        }
