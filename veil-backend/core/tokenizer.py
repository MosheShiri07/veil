"""
VeilTokenizationEngine
======================
Intercepts raw strings, .env files, and config content, detecting secrets and
Israeli PII before they are forwarded to an AI agent. Detected secrets are
replaced with syntactically correct synthetic equivalents that preserve the
original format so downstream code stays parseable.

Supported detection categories:
  - AWS Access Keys & Secret Keys
  - Stripe Live/Test Secret Keys
  - Generic Database passwords (postgres://, mysql://, mongodb://)
  - JWT Bearer Tokens
  - Generic high-entropy API keys / tokens
  - Israeli National ID (Teudat Zehut) — 9-digit Luhn-validated
  - Israeli Mobile & Landline Phone Numbers
"""

import math
import re
from dataclasses import dataclass, field
from typing import Optional


# ---------------------------------------------------------------------------
# Result type
# ---------------------------------------------------------------------------

@dataclass
class Detection:
    detection_type: str
    source: str
    original_preview: str   # first few chars only — never log the full secret
    position: int


@dataclass
class TokenizationResult:
    original: str
    sanitized: str
    detections: list[Detection]
    was_modified: bool


# ---------------------------------------------------------------------------
# Engine
# ---------------------------------------------------------------------------

class VeilTokenizationEngine:
    """
    Thread-safe tokenization engine.  All public methods are side-effect free
    with respect to external state (no disk I/O — callers provide content).
    """

    # -----------------------------------------------------------------------
    # Compiled patterns
    # -----------------------------------------------------------------------

    _AWS_ACCESS_KEY = re.compile(r'\b(AKIA[0-9A-Z]{16})\b')

    # Match common assignment forms:  aws_secret_key = "..."  /  AWS_SECRET="..."
    _AWS_SECRET_KEY = re.compile(
        r'(?i)(?:aws.{0,30}secret.{0,30}(?:key|access).{0,10}|'
        r'secret.{0,10}access.{0,10}key.{0,10})'
        r'[=:\s]+["\']?([A-Za-z0-9/+]{40})["\']?'
    )

    _STRIPE_KEY = re.compile(r'\b(sk_(?:live|test)_[0-9a-zA-Z]{24,})\b')

    # Capture (prefix)(password)(suffix) so we can reconstruct safely
    _POSTGRES_URL = re.compile(
        r'(postgres(?:ql)?://[^:\s]+:)([^@\s]{3,})(@[^/\s]+/\S+)'
    )
    _MYSQL_URL = re.compile(
        r'(mysql(?:\+\w+)?://[^:\s]+:)([^@\s]{3,})(@[^/\s]+/\S+)'
    )
    _MONGO_URL = re.compile(
        r'(mongodb(?:\+srv)?://[^:\s]+:)([^@\s]{3,})(@[^\s]+)'
    )

    _JWT = re.compile(
        r'\b(eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})\b'
    )

    # Generic token/key assignments  e.g.  API_KEY="xyzabc..."
    _GENERIC_TOKEN = re.compile(
        r'(?i)(?:api[_-]?key|apikey|auth[_-]?token|access[_-]?token|secret[_-]?key|'
        r'private[_-]?key|bearer[_-]?token|service[_-]?key)'
        r'\s*[=:]\s*["\']?([A-Za-z0-9_\-]{32,})["\']?'
    )

    # Israeli phone: +972-5x-xxxxxxx  /  05x-xxxxxxx  /  05xxxxxxxx
    _IL_PHONE = re.compile(
        r'(?<!\d)'
        r'(?:\+972|972|0)'
        r'[-\s]?'
        r'(?:5[024578]|[23489])'
        r'[-\s]?\d{3}[-\s]?\d{4}'
        r'(?!\d)'
    )

    # Israeli ID: exactly 9 digits, validated separately
    _IL_TZ_CANDIDATE = re.compile(r'(?<!\d)(\d{9})(?!\d)')

    # ---------------------------------------------------------------------------
    # Synthetic replacements — structurally valid but clearly fake
    # ---------------------------------------------------------------------------

    _SYNTH_AWS_ACCESS  = "AKIASHADOWVEIL0SYNTH"          # 20 chars, AKIA prefix
    _SYNTH_AWS_SECRET  = "ShadowVeilSynth0000000000000000000000000A"  # 40 chars
    _SYNTH_POSTGRES_PW = "shadow_pass_synthetic"
    _SYNTH_JWT         = (
        "eyJhbGciOiJIUzI1NiJ9"
        ".eyJzdWIiOiJzaGFkb3dfdmVpbCIsImlhdCI6MH0"
        ".ShadowVeilSyntheticSignatureXXXXXXXXX"
    )
    _SYNTH_GENERIC_TOK = "ShadowVeilSyntheticToken00000000XXXX"
    _SYNTH_IL_PHONE    = "+972-50-000-0000"
    _SYNTH_IL_TZ       = "000000000"

    # ---------------------------------------------------------------------------

    def __init__(self) -> None:
        self._total_detections: int = 0

    # -----------------------------------------------------------------------
    # Shannon entropy helper
    # -----------------------------------------------------------------------

    @staticmethod
    def _shannon_entropy(data: str) -> float:
        if not data:
            return 0.0
        length = len(data)
        freq: dict[str, int] = {}
        for ch in data:
            freq[ch] = freq.get(ch, 0) + 1
        return -sum((c / length) * math.log2(c / length) for c in freq.values())

    def _is_high_entropy(self, s: str, threshold: float = 4.2) -> bool:
        return len(s) >= 20 and self._shannon_entropy(s) >= threshold

    # -----------------------------------------------------------------------
    # Israeli ID (Teudat Zehut) Luhn-like validation
    # -----------------------------------------------------------------------

    @staticmethod
    def _valid_israeli_id(tz: str) -> bool:
        if len(tz) != 9 or not tz.isdigit():
            return False
        total = 0
        for i, ch in enumerate(tz):
            n = int(ch) * (1 if i % 2 == 0 else 2)
            if n > 9:
                n -= 9
            total += n
        return total % 10 == 0

    # -----------------------------------------------------------------------
    # Synthetic key generators
    # -----------------------------------------------------------------------

    @staticmethod
    def _synth_stripe(original: str) -> str:
        env = "live" if "live" in original else "test"
        return f"sk_{env}_ShadowVeilSyntheticStripeKey000000"

    # -----------------------------------------------------------------------
    # Core sanitization logic
    # -----------------------------------------------------------------------

    def sanitize(self, text: str, source: str = "inline") -> TokenizationResult:
        """
        Scan *text* for secrets/PII and return a TokenizationResult whose
        `.sanitized` field has all secrets replaced with safe synthetic values.

        The `.original` field is kept for diff display in the dashboard;
        callers must ensure it is not logged verbatim.
        """
        result = text
        detections: list[Detection] = []

        def _record(dtype: str, match_start: int, preview: str) -> None:
            detections.append(Detection(
                detection_type=dtype,
                source=source,
                original_preview=preview,
                position=match_start,
            ))

        # -- AWS Access Key --------------------------------------------------
        for m in self._AWS_ACCESS_KEY.finditer(text):
            _record("AWS_ACCESS_KEY", m.start(), m.group(1)[:8] + "…")
            result = result.replace(m.group(1), self._SYNTH_AWS_ACCESS)

        # -- AWS Secret Key --------------------------------------------------
        for m in self._AWS_SECRET_KEY.finditer(text):
            secret = m.group(1)
            _record("AWS_SECRET_KEY", m.start(), secret[:5] + "…")
            result = result.replace(secret, self._SYNTH_AWS_SECRET)

        # -- Stripe Keys -----------------------------------------------------
        for m in self._STRIPE_KEY.finditer(text):
            _record("STRIPE_SECRET_KEY", m.start(), m.group(1)[:12] + "…")
            result = result.replace(m.group(1), self._synth_stripe(m.group(1)))

        # -- Database URLs ---------------------------------------------------
        for pattern, label in (
            (self._POSTGRES_URL, "POSTGRES_PASSWORD"),
            (self._MYSQL_URL,    "MYSQL_PASSWORD"),
            (self._MONGO_URL,    "MONGODB_PASSWORD"),
        ):
            for m in pattern.finditer(text):
                pw = m.group(2)
                _record(label, m.start(), pw[:3] + "…")
                safe = f"{m.group(1)}{self._SYNTH_POSTGRES_PW}{m.group(3)}"
                result = result.replace(m.group(0), safe)

        # -- JWT Tokens ------------------------------------------------------
        for m in self._JWT.finditer(text):
            _record("JWT_TOKEN", m.start(), m.group(1)[:20] + "…")
            result = result.replace(m.group(1), self._SYNTH_JWT)

        # -- Generic high-entropy tokens -------------------------------------
        for m in self._GENERIC_TOKEN.finditer(text):
            token = m.group(1)
            if self._is_high_entropy(token):
                _record("GENERIC_API_TOKEN", m.start(), token[:6] + "…")
                result = result.replace(token, self._SYNTH_GENERIC_TOK)

        # -- Israeli Phone Numbers -------------------------------------------
        for m in self._IL_PHONE.finditer(text):
            _record("ISRAELI_PHONE_PII", m.start(), m.group(0)[:6] + "…")
            result = result.replace(m.group(0), self._SYNTH_IL_PHONE)

        # -- Israeli National ID (Teudat Zehut) ------------------------------
        for m in self._IL_TZ_CANDIDATE.finditer(text):
            if self._valid_israeli_id(m.group(1)):
                _record("ISRAELI_TZ_PII", m.start(), m.group(1)[:3] + "…")
                result = result.replace(m.group(1), self._SYNTH_IL_TZ)

        self._total_detections += len(detections)

        return TokenizationResult(
            original=text,
            sanitized=result,
            detections=detections,
            was_modified=bool(detections),
        )

    def sanitize_file(self, file_path: str, content: str) -> TokenizationResult:
        """Convenience wrapper that tags detections with the originating file path."""
        return self.sanitize(content, source=f"file:{file_path}")

    @property
    def total_detections(self) -> int:
        return self._total_detections
