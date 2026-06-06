from .repository import VeilRepository


class ApprovalService:
    def __init__(self, repository: VeilRepository) -> None:
        self.repository = repository

    def approve(self, approval_id: str, approved_by: str) -> dict | None:
        return self.repository.update_approval(approval_id, "approved", approved_by)

    def reject(self, approval_id: str, rejected_by: str) -> dict | None:
        return self.repository.update_approval(approval_id, "rejected", rejected_by)
