from typing import Any


class MockConnector:
    def __init__(self, name: str) -> None:
        self.name = name

    def execute(self, action: str, payload: dict[str, Any]) -> dict[str, Any]:
        return {"connector": self.name, "action": action, "payload": payload, "status": "mocked"}
