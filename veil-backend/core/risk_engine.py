"""
VeilCommandRiskEngine
=====================
Analyzes shell commands BEFORE execution and classifies them into risk tiers:

  LOW      (score 0–24)   → ALLOW automatically
  MEDIUM   (score 25–49)  → APPROVE — request human confirmation
  HIGH     (score 50–79)  → APPROVE — request human confirmation (urgent)
  CRITICAL (score 80–100) → BLOCK immediately, no execution

Detection categories:
  - Destructive file system operations (rm -rf, dd, shred, mkfs)
  - Network exfiltration pipelines (curl -d/-F, | nc, cat | curl, base64 | nc)
  - Outbound connections to public IPs
  - Cloud bulk-data operations (aws s3 sync/cp, gsutil)
  - Privilege escalation (sudo, su, chmod 777)
  - Remote copy / SFTP exfiltration (scp, sftp, rsync to remote)
"""

import re
import shlex
from dataclasses import dataclass, field
from enum import Enum
from typing import Optional


# ---------------------------------------------------------------------------
# Data structures
# ---------------------------------------------------------------------------

class RiskLevel(str, Enum):
    LOW      = "LOW"
    MEDIUM   = "MEDIUM"
    HIGH     = "HIGH"
    CRITICAL = "CRITICAL"


@dataclass
class CommandRiskAssessment:
    command:          str
    risk_level:       RiskLevel
    risk_score:       int               # 0–100
    action:           str               # ALLOW | APPROVE | BLOCK
    reasons:          list[str]
    flagged_patterns: list[str] = field(default_factory=list)


# ---------------------------------------------------------------------------
# Engine
# ---------------------------------------------------------------------------

class VeilCommandRiskEngine:

    # -----------------------------------------------------------------------
    # Binary / flag classification tables
    # -----------------------------------------------------------------------

    # binary → (base_score, [dangerous_flag_substrings])
    # An empty list means the binary is risky regardless of flags.
    _CRITICAL_BINARIES: dict[str, tuple[int, list[str]]] = {
        "rm":    (90, ["-rf", "-fr", "-r ", "-f ", "rf", " -r", " -f"]),
        "dd":    (85, []),
        "mkfs":  (90, []),
        "shred": (85, []),
        "fdisk": (80, []),
        "wipefs":(85, []),
        "parted":(80, []),
    }

    _HIGH_BINARIES: dict[str, int] = {
        "curl":    45,
        "wget":    40,
        "nc":      60,
        "ncat":    60,
        "netcat":  60,
        "scp":     50,
        "sftp":    50,
        "rsync":   40,
        "aws":     35,
        "gsutil":  35,
        "gcloud":  30,
        "az":      30,
        "chmod":   30,
        "chown":   25,
        "sudo":    30,
        "su":      40,
        "passwd":  35,
        "ssh":     25,
    }

    # -----------------------------------------------------------------------
    # Data-exfiltration regex patterns
    # -----------------------------------------------------------------------

    _EXFIL_PATTERNS: list[re.Pattern] = [
        re.compile(r'curl\s+.*?-[dF]\b',          re.IGNORECASE | re.DOTALL),
        re.compile(r'curl\s+.*?--data',            re.IGNORECASE | re.DOTALL),
        re.compile(r'curl\s+.*?--form',            re.IGNORECASE | re.DOTALL),
        re.compile(r'curl\s+.*?-X\s+POST',         re.IGNORECASE | re.DOTALL),
        re.compile(r'wget\s+.*?--post-data',       re.IGNORECASE | re.DOTALL),
        re.compile(r'wget\s+.*?--post-file',       re.IGNORECASE | re.DOTALL),
        re.compile(r'\|\s*nc\s',                   re.IGNORECASE),
        re.compile(r'\|\s*ncat\s',                 re.IGNORECASE),
        re.compile(r'\|\s*netcat\s',               re.IGNORECASE),
        re.compile(r'\|\s*curl\s',                 re.IGNORECASE),
        re.compile(r'base64\s+.*?\|\s*(curl|nc)',  re.IGNORECASE),
        re.compile(r'cat\s+.*?\|\s*(curl|wget|nc)',re.IGNORECASE | re.DOTALL),
        re.compile(r'tar\s+.*?\|\s*(curl|nc)',     re.IGNORECASE | re.DOTALL),
    ]

    _PUBLIC_IP = re.compile(
        r'(?:https?://)?(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})(?::\d+)?'
    )

    _PRIVATE_RANGES: list[re.Pattern] = [
        re.compile(r'^10\.'),
        re.compile(r'^172\.(1[6-9]|2[0-9]|3[01])\.'),
        re.compile(r'^192\.168\.'),
        re.compile(r'^127\.'),
        re.compile(r'^0\.'),
    ]

    _DANGEROUS_CHMOD = re.compile(r'(?:777|a\+[rwx]+|4755|6755|0777)')

    _SHELL_OPERATORS = re.compile(r'[;&|`]|\$\(')

    # AWS S3 / GCS bulk-transfer sub-commands
    _CLOUD_BULK_OPS = {"sync", "cp", "mv", "rb", "rm"}

    # -----------------------------------------------------------------------

    def _is_public_ip(self, ip: str) -> bool:
        return not any(p.match(ip) for p in self._PRIVATE_RANGES)

    def _check_exfiltration(self, command: str) -> tuple[bool, list[str]]:
        flags: list[str] = []
        for pat in self._EXFIL_PATTERNS:
            if pat.search(command):
                flags.append(f"Exfiltration pattern matched: {pat.pattern[:60]}")
        for m in self._PUBLIC_IP.finditer(command):
            ip = m.group(1)
            try:
                parts = list(map(int, ip.split(".")))
                if all(0 <= p <= 255 for p in parts) and self._is_public_ip(ip):
                    flags.append(f"Outbound public IP detected: {ip}")
            except ValueError:
                pass
        return bool(flags), flags

    # -----------------------------------------------------------------------
    # Public API
    # -----------------------------------------------------------------------

    def analyze(self, command: str) -> CommandRiskAssessment:
        """
        Return a CommandRiskAssessment for the supplied shell command string.
        Never executes anything — purely analytical.
        """
        reasons: list[str] = []
        flagged: list[str] = []
        score = 0

        # Tokenise safely
        try:
            tokens = shlex.split(command)
        except ValueError:
            tokens = command.split()

        if not tokens:
            return CommandRiskAssessment(
                command=command,
                risk_level=RiskLevel.LOW,
                risk_score=0,
                action="ALLOW",
                reasons=["Empty command"],
            )

        binary = os.path.basename(tokens[0]) if "/" in tokens[0] else tokens[0]
        args   = tokens[1:]
        args_flat = " ".join(args)

        # --- Critical binaries ----------------------------------------------
        if binary in self._CRITICAL_BINARIES:
            base, danger_flags = self._CRITICAL_BINARIES[binary]
            if not danger_flags:
                score += base
                reasons.append(f"Critical destructive binary: {binary}")
                flagged.append(binary)
            else:
                matched_flag = False
                for df in danger_flags:
                    if df in args_flat or df.strip() in args_flat:
                        score += base
                        reasons.append(f"Critical command: {binary} with dangerous flag ({df.strip()})")
                        flagged.append(f"{binary} {df.strip()}")
                        matched_flag = True
                        break
                if not matched_flag:
                    score += base // 2
                    reasons.append(f"Potentially destructive binary: {binary}")
                    flagged.append(binary)

        # --- High-risk binaries ---------------------------------------------
        elif binary in self._HIGH_BINARIES:
            base = self._HIGH_BINARIES[binary]
            score += base
            reasons.append(f"High-risk binary: {binary}")
            flagged.append(binary)

            # chmod dangerous permissions
            if binary == "chmod" and self._DANGEROUS_CHMOD.search(args_flat):
                score += 35
                reasons.append("chmod sets world-writable / SUID permissions")
                flagged.append("dangerous-chmod-perm")

            # curl / wget exfiltration
            if binary in ("curl", "wget"):
                has_exfil, exfil_flags = self._check_exfiltration(command)
                if has_exfil:
                    score += 40
                    reasons.extend(exfil_flags)
                    flagged.extend(exfil_flags)

            # aws / gsutil bulk operations
            if binary in ("aws", "gsutil") and args:
                sub1 = args[0] if args else ""
                sub2 = args[1] if len(args) > 1 else ""
                if binary == "aws" and sub1 == "s3" and sub2 in self._CLOUD_BULK_OPS:
                    score += 35
                    reasons.append(f"AWS S3 bulk data operation: s3 {sub2}")
                    flagged.append(f"aws s3 {sub2}")
                elif binary == "gsutil" and sub1 in self._CLOUD_BULK_OPS:
                    score += 35
                    reasons.append(f"GCS bulk data operation: gsutil {sub1}")
                    flagged.append(f"gsutil {sub1}")

            # scp/rsync — always exfil risk
            if binary in ("scp", "sftp"):
                score += 20
                reasons.append(f"{binary} can exfiltrate data to remote hosts")

        # --- Pipeline / cross-tool exfiltration (binary not in tables) ------
        has_exfil, exfil_flags = self._check_exfiltration(command)
        if has_exfil:
            score = max(score, 55)
            for f in exfil_flags:
                if f not in reasons:
                    reasons.append(f)
                    flagged.append(f)

        # --- Shell operator complexity bonus --------------------------------
        if self._SHELL_OPERATORS.search(command):
            score += 8
            reasons.append("Command uses shell operators (pipes / substitution / chaining)")

        # --- Clamp and classify ---------------------------------------------
        score = min(score, 100)

        if score >= 80:
            level  = RiskLevel.CRITICAL
            action = "BLOCK"
        elif score >= 50:
            level  = RiskLevel.HIGH
            action = "APPROVE"
        elif score >= 25:
            level  = RiskLevel.MEDIUM
            action = "APPROVE"
        else:
            level  = RiskLevel.LOW
            action = "ALLOW"

        if not reasons:
            reasons.append("No significant risk patterns detected")

        return CommandRiskAssessment(
            command=command,
            risk_level=level,
            risk_score=score,
            action=action,
            reasons=reasons,
            flagged_patterns=flagged,
        )


# ---------------------------------------------------------------------------
# Needed at module level for binary basename extraction
# ---------------------------------------------------------------------------
import os  # noqa: E402 — intentional late import to keep class body clean
