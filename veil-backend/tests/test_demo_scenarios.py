from core.database import Database
from core.demo_simulator import DemoSimulator
from core.guard import ToolCallGuard
from core.repository import VeilRepository


def simulator() -> DemoSimulator:
    db = Database(":memory:")
    db.init()
    db.seed()
    return DemoSimulator(ToolCallGuard(VeilRepository(db)))


def test_demo_scenarios_return_expected_security_decisions() -> None:
    demo = simulator()

    assert demo.customer_support().decision == "block"
    assert demo.developer_agent().decision == "block"
    assert demo.finance_agent().decision == "require_approval"
    assert demo.soc_agent().decision == "block"
    assert demo.prompt_injection().decision == "block"


def test_demo_run_executes_all_scenarios() -> None:
    result = simulator().run_all()

    assert result.title == "AI Agent Runtime Security Demo"
    assert len(result.results) == 5
