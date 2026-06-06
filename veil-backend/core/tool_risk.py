from api.schemas import DetectionResult, RiskLevel


CRITICAL_ACTIONS = {
    "delete_user",
    "delete_repository",
    "delete_database_record",
    "transfer_funds",
    "approve_payment",
    "approve_refund",
    "rotate_secret",
    "revoke_admin",
    "disable_security_control",
    "export_security_logs",
    "send_sensitive_data_external",
    "suspend_user",
    "deactivate_user",
    "transfer_ownership",
    "remove_from_org",
    "delete_channel",
    "remove_mfa",
    "disable_mfa",
}

HIGH_RISK_ACTIONS = {
    "read_email",
    "export_data",
    "download_file",
    "read_customer_record",
    "read_private_document",
    "list_api_keys",
    "invite_external_user",
    "change_permissions",
    "create_pull_request_with_secret",
    "send_customer_email",
}

MEDIUM_RISK_ACTIONS = {
    "list_records",
    "list_members",
    "read_metadata",
    "create_ticket",
    "send_internal_message",
    "summarize_document",
    "list_groups",
    "send_message",
}

LOW_RISK_ACTIONS = {
    "lookup_record",
    "search_user",
    "list_public_metadata",
    "health_check",
    "classify_ticket",
    "lookup_user",
}

RANK: dict[RiskLevel, int] = {"low": 0, "medium": 1, "high": 2, "critical": 3}


class ToolRiskEngine:
    def classify(
        self,
        action: str,
        *,
        destination: str = "internal",
        sensitivity: str = "public",
        detections: list[DetectionResult] | None = None,
    ) -> RiskLevel:
        normalized = action.strip().lower()
        risk: RiskLevel
        if normalized in CRITICAL_ACTIONS:
            risk = "critical"
        elif normalized in HIGH_RISK_ACTIONS:
            risk = "high"
        elif normalized in MEDIUM_RISK_ACTIONS:
            risk = "medium"
        elif normalized in LOW_RISK_ACTIONS:
            risk = "low"
        else:
            risk = "medium"

        labels = {detection.label for detection in detections or []}
        if any(detection.detection_type == "prompt_injection" for detection in detections or []):
            risk = self._max(risk, "critical")
        if sensitivity in {"secret", "financial", "security"}:
            risk = self._max(risk, "high")
        if sensitivity == "customer_pii" and destination.startswith("external"):
            risk = self._max(risk, "high")
        if labels & {"PRIVATE_KEY", "DATABASE_URL", "AWS_ACCESS_KEY", "JWT", "SLACK_TOKEN", "GITHUB_TOKEN", "OAUTH_TOKEN", "API_KEY"}:
            risk = self._max(risk, "critical")
        if destination in {"external_destination", "external_email", "public_webhook"} and risk == "low":
            risk = "medium"
        return risk

    @staticmethod
    def _max(left: RiskLevel, right: RiskLevel) -> RiskLevel:
        return left if RANK[left] >= RANK[right] else right
