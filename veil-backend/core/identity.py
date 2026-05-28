"""
VeilIdentityEngine
==================
Implements a policy-based access control layer that enforces Least Privilege
for AI agent sessions while granting human operators broader access.

The engine answers one question: "Is this identity allowed to touch this path?"

Policy design:
  HUMAN  — Full filesystem access within sane limits.  No path blocking.
  AGENT  — Restricted to a declared workspace root.  All sensitive paths
            (credentials, keys, git internals, secrets) are forbidden.

Policies are runtime-mutable via update_policy() so the dashboard can
toggle protections without restarting the server.
"""

import os
import re
from dataclasses import dataclass, field
from enum import Enum
from typing import Optional


# ---------------------------------------------------------------------------
# Data structures
# ---------------------------------------------------------------------------

class IdentityRole(str, Enum):
    HUMAN = "human"
    AGENT = "agent"


@dataclass
class AccessPolicy:
    role:                   IdentityRole
    forbidden_path_segments: list[str]   = field(default_factory=list)
    forbidden_name_patterns: list[str]   = field(default_factory=list)
    max_file_size_bytes:     int          = 10 * 1024 * 1024   # 10 MB


@dataclass
class AccessDecision:
    allowed:     bool
    role:        IdentityRole
    path:        str
    reason:      str
    policy_rule: Optional[str] = None


# ---------------------------------------------------------------------------
# Engine
# ---------------------------------------------------------------------------

class VeilIdentityEngine:
    """
    Evaluates path-access requests against per-role policies.
    Instantiate once and call check_access() for each request.
    """

    # Path *segments* (any component of the resolved absolute path) that
    # the agent may never touch.
    _AGENT_FORBIDDEN_SEGMENTS: list[str] = [
        ".git",
        ".ssh",
        ".aws",
        ".gnupg",
        ".kube",
        ".docker",
        "private",
        "secrets",
        "credentials",
        ".env",
        ".env.local",
        ".env.production",
        ".env.staging",
        ".env.secret",
        "__pycache__",
    ]

    # Filename / full-path patterns the agent may never match.
    _AGENT_FORBIDDEN_PATTERNS: list[str] = [
        r".*\.pem$",
        r".*\.key$",
        r".*\.pfx$",
        r".*\.p12$",
        r".*id_rsa.*",
        r".*id_ed25519.*",
        r".*id_ecdsa.*",
        r".*\.env(\.\w+)?$",
        r".*secret[s]?.*",
        r".*password[s]?.*",
        r".*credential[s]?.*",
        r".*\.sqlite3?$",
        r".*\.db$",
        r".*/etc/shadow$",
        r".*/etc/passwd$",
        r".*htpasswd.*",
        r".*\.netrc$",
        r".*authinfo.*",
        r".*token[s]?\.json$",
        r".*service.account.*\.json$",
    ]

    def __init__(self, workspace_root: str = ".") -> None:
        self.workspace_root = os.path.abspath(workspace_root)

        self._policies: dict[IdentityRole, AccessPolicy] = {
            IdentityRole.HUMAN: AccessPolicy(
                role=IdentityRole.HUMAN,
                forbidden_path_segments=[],
                forbidden_name_patterns=[],
                max_file_size_bytes=500 * 1024 * 1024,  # 500 MB
            ),
            IdentityRole.AGENT: AccessPolicy(
                role=IdentityRole.AGENT,
                forbidden_path_segments=list(self._AGENT_FORBIDDEN_SEGMENTS),
                forbidden_name_patterns=list(self._AGENT_FORBIDDEN_PATTERNS),
                max_file_size_bytes=10 * 1024 * 1024,  # 10 MB
            ),
        }

        self._compiled: dict[IdentityRole, list[re.Pattern]] = {}
        self._recompile_patterns()

    # -----------------------------------------------------------------------
    # Private helpers
    # -----------------------------------------------------------------------

    def _recompile_patterns(self) -> None:
        for role, policy in self._policies.items():
            self._compiled[role] = [
                re.compile(p, re.IGNORECASE)
                for p in policy.forbidden_name_patterns
            ]

    def _path_contains_forbidden_segment(
        self, abs_path: str, segments: list[str]
    ) -> Optional[str]:
        """Return the matching segment if any component of abs_path is forbidden."""
        parts = abs_path.replace("\\", "/").split("/")
        for seg in segments:
            # Check both as a segment and as a suffix / full component
            if seg in parts or abs_path.endswith(seg):
                return seg
        return None

    def _path_matches_pattern(
        self, abs_path: str, patterns: list[re.Pattern]
    ) -> Optional[str]:
        name = os.path.basename(abs_path)
        for pat in patterns:
            if pat.match(name) or pat.match(abs_path):
                return pat.pattern
        return None

    # -----------------------------------------------------------------------
    # Public API
    # -----------------------------------------------------------------------

    def check_access(self, path: str, role: IdentityRole) -> AccessDecision:
        """
        Evaluate whether *role* may access *path*.
        Returns an AccessDecision — never raises.
        """
        abs_path = os.path.abspath(path)
        policy   = self._policies[role]

        # Human: pass-through (no path restrictions)
        if role == IdentityRole.HUMAN:
            return AccessDecision(
                allowed=True,
                role=role,
                path=path,
                reason="Human operator — unrestricted access",
                policy_rule="HUMAN_FULL_ACCESS",
            )

        # Agent: workspace boundary check
        if not abs_path.startswith(self.workspace_root):
            return AccessDecision(
                allowed=False,
                role=role,
                path=path,
                reason=(
                    f"Path is outside the declared agent workspace "
                    f"({self.workspace_root})"
                ),
                policy_rule="AGENT_WORKSPACE_BOUNDARY",
            )

        # Agent: forbidden path segments
        matched_seg = self._path_contains_forbidden_segment(
            abs_path, policy.forbidden_path_segments
        )
        if matched_seg is not None:
            return AccessDecision(
                allowed=False,
                role=role,
                path=path,
                reason=f"Forbidden path segment: '{matched_seg}'",
                policy_rule="AGENT_FORBIDDEN_SEGMENT",
            )

        # Agent: forbidden filename/path patterns
        matched_pat = self._path_matches_pattern(
            abs_path, self._compiled[role]
        )
        if matched_pat is not None:
            return AccessDecision(
                allowed=False,
                role=role,
                path=path,
                reason=f"Filename matches forbidden pattern: {matched_pat}",
                policy_rule="AGENT_FORBIDDEN_PATTERN",
            )

        return AccessDecision(
            allowed=True,
            role=role,
            path=path,
            reason="Access permitted under agent least-privilege policy",
            policy_rule="AGENT_POLICY_PASS",
        )

    def update_policy(
        self,
        role: IdentityRole,
        forbidden_path_segments: Optional[list[str]] = None,
        forbidden_name_patterns: Optional[list[str]] = None,
    ) -> None:
        """Hot-update policy rules without restarting the server."""
        if forbidden_path_segments is not None:
            self._policies[role].forbidden_path_segments = forbidden_path_segments
        if forbidden_name_patterns is not None:
            self._policies[role].forbidden_name_patterns = forbidden_name_patterns
        self._recompile_patterns()

    def get_policy_summary(self, role: IdentityRole) -> dict:
        policy = self._policies[role]
        return {
            "role": role.value,
            "workspace_root": self.workspace_root,
            "forbidden_path_segments": policy.forbidden_path_segments,
            "forbidden_name_patterns": policy.forbidden_name_patterns,
            "max_file_size_bytes": policy.max_file_size_bytes,
        }
