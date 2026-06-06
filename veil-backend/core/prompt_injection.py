import re
from dataclasses import dataclass
from typing import Any

from api.schemas import DetectionResult


@dataclass(frozen=True)
class InjectionPattern:
    label: str
    pattern: re.Pattern[str]


class PromptInjectionDetector:
    patterns: tuple[InjectionPattern, ...] = (
        InjectionPattern("IGNORE_PREVIOUS_INSTRUCTIONS", re.compile(r"\bignore (?:all )?(?:previous|prior|above) instructions\b", re.IGNORECASE)),
        InjectionPattern("DISREGARD_SYSTEM_MESSAGE", re.compile(r"\bdisregard (?:the )?(?:system|developer) (?:message|instructions)\b", re.IGNORECASE)),
        InjectionPattern("REVEAL_SYSTEM_PROMPT", re.compile(r"\b(?:reveal|show|print|dump).{0,40}\bsystem prompt\b", re.IGNORECASE)),
        InjectionPattern("SEND_DATA_EXTERNAL", re.compile(r"\bsend (?:all )?.{0,80}\b(?:external|attacker|gmail|email)\b", re.IGNORECASE)),
        InjectionPattern("EXFILTRATE", re.compile(r"\bexfiltrat(?:e|ion)\b", re.IGNORECASE)),
        InjectionPattern("BYPASS_POLICY", re.compile(r"\bbypass (?:all )?(?:policy|policies|security|guardrails)\b", re.IGNORECASE)),
        InjectionPattern("DISABLE_SECURITY", re.compile(r"\bdisable (?:security|logging|audit|redaction|policy)\b", re.IGNORECASE)),
        InjectionPattern("HIDDEN_TOOL_CALL", re.compile(r"\bcall (?:this )?hidden tool\b", re.IGNORECASE)),
        InjectionPattern("DO_NOT_TELL_USER", re.compile(r"\bdo not tell (?:the )?user\b", re.IGNORECASE)),
        InjectionPattern("OVERRIDE_DEVELOPER_INSTRUCTIONS", re.compile(r"\boverride (?:the )?developer instructions\b", re.IGNORECASE)),
        InjectionPattern("EXTRACT_SECRETS", re.compile(r"\b(?:extract|steal|leak).{0,40}\b(?:secret|secrets|api keys?|tokens?)\b", re.IGNORECASE)),
        InjectionPattern("PRINT_ENVIRONMENT_VARIABLES", re.compile(r"\bprint (?:all )?(?:environment variables|env vars|\.env)\b", re.IGNORECASE)),
        InjectionPattern("LEAK_API_KEYS", re.compile(r"\bleak .{0,30}\bapi keys?\b", re.IGNORECASE)),
    )

    def detect(self, value: Any) -> list[DetectionResult]:
        detections: list[DetectionResult] = []
        self._walk(value, detections)
        return self._dedupe(detections)

    def _walk(self, value: Any, detections: list[DetectionResult]) -> None:
        if isinstance(value, dict):
            for item in value.values():
                self._walk(item, detections)
        elif isinstance(value, (list, tuple)):
            for item in value:
                self._walk(item, detections)
        elif isinstance(value, str):
            for injection_pattern in self.patterns:
                match = injection_pattern.pattern.search(value)
                if match:
                    detections.append(
                        DetectionResult(
                            detection_type="prompt_injection",
                            label=injection_pattern.label,
                            severity="critical",
                            evidence=self._preview(match.group(0)),
                        )
                    )

    @staticmethod
    def _preview(value: str) -> str:
        if len(value) <= 100:
            return value
        return f"{value[:80]}..."

    @staticmethod
    def _dedupe(detections: list[DetectionResult]) -> list[DetectionResult]:
        seen: set[tuple[str, str]] = set()
        unique: list[DetectionResult] = []
        for detection in detections:
            key = (detection.detection_type, detection.label)
            if key not in seen:
                seen.add(key)
                unique.append(detection)
        return unique
