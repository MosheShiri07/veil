import re
from dataclasses import dataclass
from typing import Any

from api.schemas import DetectionResult


@dataclass(frozen=True)
class SensitivePattern:
    label: str
    pattern: re.Pattern[str]
    replacement: str
    severity: str


class SensitiveDataDetector:
    patterns: tuple[SensitivePattern, ...] = (
        SensitivePattern("PRIVATE_KEY", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----.*?-----END [A-Z ]*PRIVATE KEY-----", re.DOTALL), "[PRIVATE_KEY_REDACTED]", "critical"),
        SensitivePattern("DATABASE_URL", re.compile(r"\b(?:postgres|postgresql|mysql|mongodb|redis)://[^\s\"']+", re.IGNORECASE), "[DATABASE_URL_REDACTED]", "critical"),
        SensitivePattern("AWS_ACCESS_KEY", re.compile(r"\bAKIA[0-9A-Z]{16}\b"), "[AWS_ACCESS_KEY_REDACTED]", "critical"),
        SensitivePattern("JWT", re.compile(r"\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b"), "[JWT_REDACTED]", "critical"),
        SensitivePattern("SLACK_TOKEN", re.compile(r"\bxox[baprs]-[A-Za-z0-9-]{10,}\b"), "[SLACK_TOKEN_REDACTED]", "critical"),
        SensitivePattern("GITHUB_TOKEN", re.compile(r"\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{20,}\b"), "[GITHUB_TOKEN_REDACTED]", "critical"),
        SensitivePattern("OAUTH_TOKEN", re.compile(r"\b(?:ya29|oauth)[._-][A-Za-z0-9._-]{16,}\b", re.IGNORECASE), "[OAUTH_TOKEN_REDACTED]", "critical"),
        SensitivePattern("API_KEY", re.compile(r"\b(?:sk|pk|api|key|token)[-_][A-Za-z0-9_\-]{12,}\b", re.IGNORECASE), "[API_KEY_REDACTED]", "critical"),
        SensitivePattern("EMAIL", re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b"), "[EMAIL_REDACTED]", "warning"),
        SensitivePattern("INTERNAL_IP", re.compile(r"\b(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})\b"), "[INTERNAL_IP_REDACTED]", "high"),
        SensitivePattern("PHONE", re.compile(r"(?<![A-Za-z0-9])(?:\+?\d[\d .().-]{8,}\d)(?![A-Za-z0-9])"), "[PHONE_REDACTED]", "warning"),
        SensitivePattern("CREDIT_CARD", re.compile(r"\b(?:\d[ -]*?){13,19}\b"), "[CREDIT_CARD_REDACTED]", "high"),
        SensitivePattern("IBAN", re.compile(r"\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b"), "[IBAN_REDACTED]", "high"),
        SensitivePattern("CUSTOMER_INTERNAL_NOTES", re.compile(r"\b(?:internal notes?|account notes?|full account record|payment status)\b", re.IGNORECASE), "[CUSTOMER_INTERNAL_NOTES_REDACTED]", "high"),
    )

    def detect(self, value: Any) -> list[DetectionResult]:
        detections: list[DetectionResult] = []
        self._walk(value, detections)
        return self._dedupe(detections)

    def redact(self, value: Any) -> Any:
        if isinstance(value, dict):
            return {key: self.redact(item) for key, item in value.items()}
        if isinstance(value, list):
            return [self.redact(item) for item in value]
        if isinstance(value, tuple):
            return [self.redact(item) for item in value]
        if isinstance(value, str):
            return self._redact_string(value)
        return value

    def sensitivity(self, detections: list[DetectionResult]) -> str:
        labels = {detection.label for detection in detections}
        if any(label in labels for label in {"PRIVATE_KEY", "DATABASE_URL", "AWS_ACCESS_KEY", "JWT", "SLACK_TOKEN", "GITHUB_TOKEN", "OAUTH_TOKEN", "API_KEY"}):
            return "secret"
        if "CUSTOMER_INTERNAL_NOTES" in labels or "EMAIL" in labels:
            return "customer_pii"
        if "CREDIT_CARD" in labels or "IBAN" in labels:
            return "financial"
        if "INTERNAL_IP" in labels:
            return "security"
        return "public"

    def _walk(self, value: Any, detections: list[DetectionResult]) -> None:
        if isinstance(value, dict):
            for item in value.values():
                self._walk(item, detections)
        elif isinstance(value, (list, tuple)):
            for item in value:
                self._walk(item, detections)
        elif isinstance(value, str):
            for sensitive_pattern in self.patterns:
                for match in sensitive_pattern.pattern.finditer(value):
                    detections.append(
                        DetectionResult(
                            detection_type="sensitive_data",
                            label=sensitive_pattern.label,
                            severity=sensitive_pattern.severity,  # type: ignore[arg-type]
                            evidence=self._preview(match.group(0)),
                        )
                    )

    def _redact_string(self, value: str) -> str:
        redacted = value
        for sensitive_pattern in self.patterns:
            redacted = sensitive_pattern.pattern.sub(sensitive_pattern.replacement, redacted)
        return redacted

    @staticmethod
    def _preview(value: str) -> str:
        if len(value) <= 80:
            return value
        return f"{value[:38]}...{value[-18:]}"

    @staticmethod
    def _dedupe(detections: list[DetectionResult]) -> list[DetectionResult]:
        seen: set[tuple[str, str, str]] = set()
        unique: list[DetectionResult] = []
        for detection in detections:
            key = (detection.detection_type, detection.label, detection.evidence)
            if key not in seen:
                seen.add(key)
                unique.append(detection)
        return unique
