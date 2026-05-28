"""
VeilAuditLogger
===============
Enterprise-grade structured JSON audit logger for the Veil security layer.

Every interception, tokenization, approval, block, or access-control decision
emits a machine-readable JSON record.  Records are:
  - Written to stderr (for systemd / Docker log capture)
  - Appended to a JSONL file (for SIEM ingestion)
  - Buffered in memory (for real-time dashboard API)

Log record schema
-----------------
{
  "event_id":       "<uuid4>",
  "session_id":     "<uuid4>",          // constant per server lifetime
  "timestamp":      "<ISO-8601 UTC>",
  "action":         "ALLOWED|TOKENIZED|BLOCKED|APPROVED|FLAGGED|INTERCEPTED|ERROR",
  "event_type":     "TOKENIZATION|COMMAND_INTERCEPT|ACCESS_CONTROL|HUMAN_APPROVAL|...",
  "user":           "human|agent",
  "agent_id":       "<agent identifier>",
  "risk_score":     0-100,
  // optional fields present depending on event_type:
  "file_accessed":  "<path>",
  "command":        "<shell command>",
  "risk_level":     "LOW|MEDIUM|HIGH|CRITICAL",
  "detections":     [...],
  "reasons":        [...],
  "secrets_found":  <int>,
  "access_granted": <bool>,
  "approved":       <bool>,
  ...
}
"""

import json
import os
import sys
import uuid
from datetime import datetime, timezone
from enum import Enum
from typing import Any, Optional


# ---------------------------------------------------------------------------
# Action taxonomy
# ---------------------------------------------------------------------------

class AuditAction(str, Enum):
    ALLOWED     = "ALLOWED"
    TOKENIZED   = "TOKENIZED"
    BLOCKED     = "BLOCKED"
    APPROVED    = "APPROVED"
    FLAGGED     = "FLAGGED"
    INTERCEPTED = "INTERCEPTED"
    ERROR       = "ERROR"


# ---------------------------------------------------------------------------
# Logger
# ---------------------------------------------------------------------------

class VeilAuditLogger:
    """
    Thread-safe (GIL-protected), async-friendly audit logger.
    File I/O is synchronous; for high-throughput use, wrap with an executor.
    """

    def __init__(
        self,
        log_file: Optional[str] = None,
        echo_stderr: bool = True,
        max_buffer: int = 2000,
    ) -> None:
        self._log_file   = log_file
        self._echo       = echo_stderr
        self._session_id = str(uuid.uuid4())
        self._buffer: list[dict] = []
        self._max_buffer = max_buffer

        # Ensure log directory exists
        if log_file:
            os.makedirs(os.path.dirname(os.path.abspath(log_file)), exist_ok=True)

    # -----------------------------------------------------------------------
    # Internal helpers
    # -----------------------------------------------------------------------

    def _now(self) -> str:
        return datetime.now(timezone.utc).isoformat()

    def _build(
        self,
        action:        AuditAction,
        user:          str,
        agent_id:      str,
        event_type:    str,
        risk_score:    int                  = 0,
        risk_level:    Optional[str]        = None,
        file_accessed: Optional[str]        = None,
        command:       Optional[str]        = None,
        detections:    Optional[list]       = None,
        reasons:       Optional[list[str]]  = None,
        extra:         Optional[dict]       = None,
    ) -> dict:
        record: dict[str, Any] = {
            "event_id":   str(uuid.uuid4()),
            "session_id": self._session_id,
            "timestamp":  self._now(),
            "action":     action.value,
            "event_type": event_type,
            "user":       user,
            "agent_id":   agent_id,
            "risk_score": min(max(risk_score, 0), 100),
        }
        if risk_level    is not None: record["risk_level"]    = risk_level
        if file_accessed is not None: record["file_accessed"] = file_accessed
        if command       is not None: record["command"]       = command
        if detections    is not None: record["detections"]    = detections
        if reasons       is not None: record["reasons"]       = reasons
        if extra:
            record.update(extra)
        return record

    def _emit(self, record: dict) -> None:
        line = json.dumps(record, ensure_ascii=False, default=str)

        if self._echo:
            print(f"[VEIL] {line}", file=sys.stderr, flush=True)

        if self._log_file:
            try:
                with open(self._log_file, "a", encoding="utf-8") as fh:
                    fh.write(line + "\n")
            except OSError as exc:
                print(
                    f"[VEIL-LOGGER-ERROR] Cannot write to {self._log_file}: {exc}",
                    file=sys.stderr,
                )

        # Ring-buffer for dashboard API
        self._buffer.append(record)
        if len(self._buffer) > self._max_buffer:
            self._buffer.pop(0)

    # -----------------------------------------------------------------------
    # Public logging methods
    # -----------------------------------------------------------------------

    def log_tokenization(
        self,
        user:       str,
        agent_id:   str,
        file_path:  str,
        detections: list,
        original:   str,
        sanitized:  str,
    ) -> None:
        action = AuditAction.TOKENIZED if detections else AuditAction.ALLOWED
        # Never store full secret values — truncate previews only
        safe_before = original[:120] + "…" if len(original) > 120 else original
        safe_after  = sanitized[:120] + "…" if len(sanitized) > 120 else sanitized

        record = self._build(
            action=action,
            user=user,
            agent_id=agent_id,
            event_type="TOKENIZATION",
            file_accessed=file_path,
            risk_score=min(len(detections) * 20, 100),
            detections=[
                {k: v for k, v in d.__dict__.items() if k != "original_preview"}
                if hasattr(d, "__dict__") else d
                for d in detections
            ],
            extra={
                "secrets_found":   len(detections),
                "before_preview":  safe_before,
                "after_preview":   safe_after,
                "was_modified":    bool(detections),
            },
        )
        self._emit(record)

    def log_command(
        self,
        user:       str,
        agent_id:   str,
        command:    str,
        risk_level: str,
        risk_score: int,
        action:     str,         # "ALLOW" | "APPROVE" | "BLOCK"
        reasons:    list[str],
        flagged:    Optional[list[str]] = None,
    ) -> None:
        audit_action = {
            "ALLOW":   AuditAction.ALLOWED,
            "APPROVE": AuditAction.FLAGGED,
            "BLOCK":   AuditAction.BLOCKED,
        }.get(action, AuditAction.INTERCEPTED)

        record = self._build(
            action=audit_action,
            user=user,
            agent_id=agent_id,
            event_type="COMMAND_INTERCEPT",
            command=command,
            risk_score=risk_score,
            risk_level=risk_level,
            reasons=reasons,
            extra={"flagged_patterns": flagged or []},
        )
        self._emit(record)

    def log_access_control(
        self,
        user:        str,
        agent_id:    str,
        path:        str,
        allowed:     bool,
        reason:      str,
        policy_rule: str,
    ) -> None:
        record = self._build(
            action=AuditAction.ALLOWED if allowed else AuditAction.BLOCKED,
            user=user,
            agent_id=agent_id,
            event_type="ACCESS_CONTROL",
            file_accessed=path,
            risk_score=0 if allowed else 75,
            extra={
                "access_granted": allowed,
                "reason":         reason,
                "policy_rule":    policy_rule,
            },
        )
        self._emit(record)

    def log_human_approval(
        self,
        user:     str,
        agent_id: str,
        command:  str,
        approved: bool,
        approver: str = "terminal_operator",
    ) -> None:
        record = self._build(
            action=AuditAction.APPROVED if approved else AuditAction.BLOCKED,
            user=user,
            agent_id=agent_id,
            event_type="HUMAN_APPROVAL",
            command=command,
            extra={
                "approved":        approved,
                "approver":        approver,
                "approval_method": "interactive_terminal",
            },
        )
        self._emit(record)

    def log_error(
        self,
        user:      str,
        agent_id:  str,
        error_msg: str,
        context:   Optional[dict] = None,
    ) -> None:
        record = self._build(
            action=AuditAction.ERROR,
            user=user,
            agent_id=agent_id,
            event_type="INTERNAL_ERROR",
            extra={"error": error_msg, "context": context or {}},
        )
        self._emit(record)

    # -----------------------------------------------------------------------
    # Dashboard query API
    # -----------------------------------------------------------------------

    def get_recent_events(self, limit: int = 200) -> list[dict]:
        """Return the most recent *limit* events, newest first."""
        return list(reversed(self._buffer[-limit:]))

    def get_stats(self) -> dict:
        total     = len(self._buffer)
        blocked   = sum(1 for e in self._buffer if e.get("action") == "BLOCKED")
        tokenized = sum(1 for e in self._buffer if e.get("action") == "TOKENIZED")
        approved  = sum(1 for e in self._buffer if e.get("action") == "APPROVED")
        flagged   = sum(1 for e in self._buffer if e.get("action") == "FLAGGED")
        secrets   = sum(e.get("secrets_found", 0) for e in self._buffer)

        blast_reduction = (
            round((blocked + tokenized) / total * 100, 1) if total else 0.0
        )

        return {
            "total_interceptions":           total,
            "secrets_tokenized":             secrets,
            "commands_blocked":              blocked,
            "commands_approved":             approved,
            "commands_flagged_for_review":   flagged,
            "agent_blast_radius_reduction":  blast_reduction,
            "session_id":                    self._session_id,
        }

    @property
    def session_id(self) -> str:
        return self._session_id
