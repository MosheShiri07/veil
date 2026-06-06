from typing import Any

from api.schemas import DetectionResult

from .sensitive_data import SensitiveDataDetector


class RedactionEngine:
    def __init__(self, detector: SensitiveDataDetector | None = None) -> None:
        self.detector = detector or SensitiveDataDetector()

    def detect(self, value: Any) -> list[DetectionResult]:
        return self.detector.detect(value)

    def redact(self, value: Any) -> Any:
        return self.detector.redact(value)

    def sensitivity(self, detections: list[DetectionResult]) -> str:
        return self.detector.sensitivity(detections)
