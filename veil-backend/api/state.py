from core.database import Database
from core.demo_simulator import DemoSimulator
from core.guard import ToolCallGuard
from core.permissions import PermissionEngine
from core.policy_engine import PolicyEngine
from core.prompt_injection import PromptInjectionDetector
from core.redaction import RedactionEngine
from core.repository import VeilRepository
from core.tool_risk import ToolRiskEngine


database = Database()
database.init()
database.seed()

repository = VeilRepository(database)
redaction_engine = RedactionEngine()
tool_risk_engine = ToolRiskEngine()
policy_engine = PolicyEngine()
prompt_injection_detector = PromptInjectionDetector()
permission_engine = PermissionEngine()
tool_call_guard = ToolCallGuard(
    repository=repository,
    redaction_engine=redaction_engine,
    risk_engine=tool_risk_engine,
    policy_engine=policy_engine,
    prompt_injection_detector=prompt_injection_detector,
    permission_engine=permission_engine,
)
demo_simulator = DemoSimulator(tool_call_guard)
