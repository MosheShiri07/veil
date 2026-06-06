from typing import Any, Protocol


class ToolConnector(Protocol):
    name: str

    def execute(self, action: str, payload: dict[str, Any]) -> dict[str, Any]:
        ...
