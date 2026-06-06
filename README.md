# Veil

Veil is an AI Agent Runtime Security Gateway.

It sits between AI agents and the external tools, APIs, SaaS systems, databases, and MCP servers they want to access. Veil validates tool calls, detects prompt injection, detects and redacts sensitive data, classifies risk, enforces deterministic policy, creates human approval requests, and records audit events before an action can proceed.

Veil is not an IT automation agent, offboarding workflow, chatbot, or business process orchestrator.

## Architecture Overview

- `veil-backend`: FastAPI runtime gateway with SQLite persistence.
- `veil-frontend`: Next.js security command center.
- `core/guard.py`: central tool-call guard pipeline.
- `core/prompt_injection.py`: deterministic prompt-injection detector.
- `core/sensitive_data.py` and `core/redaction.py`: sensitive-data detection and shape-preserving redaction.
- `core/tool_risk.py`: deterministic risk classifier.
- `core/policy_engine.py`: exact/wildcard policy enforcement.
- `core/permissions.py`: agent-type permission checks.
- `core/demo_simulator.py`: generic AI-agent security scenarios.

The MVP keeps the existing `veil-backend` and `veil-frontend` split. SQLite is used for local demo persistence; the schema is intentionally compatible with a future PostgreSQL migration.

## Local Setup

```bash
cd /Users/mosheshiri/Desktop/veil
cp .env.example .env
```

## Environment Variables

`.env.example` contains safe placeholders only.

- `DATABASE_URL`: optional SQLite URL for the backend.
- `NEXT_PUBLIC_API_URL`: frontend API base URL, usually `http://localhost:8000/api`.
- `OPENAI_API_KEY` and `ANTHROPIC_API_KEY`: placeholders, not required by the deterministic MVP.
- OAuth client IDs/secrets: placeholders for future integrations.

## Database Setup

The backend creates and seeds SQLite automatically on startup. Seed data includes:

- customer support, developer, finance, SOC, and IT demo agents
- deterministic policies
- historical tool calls
- pending approvals
- audit events
- detections
- mocked/planned integrations

Reset and reseed local data:

```bash
cd /Users/mosheshiri/Desktop/veil/veil-backend
source .venv/bin/activate
python -m scripts.seed
```

## Run Backend

```bash
cd /Users/mosheshiri/Desktop/veil/veil-backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --reload-exclude ".venv/*" --port 8000
```

Health check:

```bash
curl http://localhost:8000/api/health
```

## Run Frontend

```bash
cd /Users/mosheshiri/Desktop/veil/veil-frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

## API Examples

Guard a customer-support agent action:

```bash
curl -X POST http://localhost:8000/api/guard/tool-call \
  -H 'Content-Type: application/json' \
  -d '{
    "agent_id": "agent_customer_support_001",
    "agent_type": "customer_support",
    "tool_name": "crm",
    "action": "send_customer_email",
    "resource": "customer_message",
    "destination": "external_email",
    "input": {
      "to": "customer@example.com",
      "message": "Here is the full account record and internal notes."
    },
    "requested_scopes": ["crm.send_customer_email"]
  }'
```

List runtime activity:

```bash
curl http://localhost:8000/api/activity
```

List detections:

```bash
curl http://localhost:8000/api/detections
```

Approve an action:

```bash
curl -X POST http://localhost:8000/api/approvals/APPROVAL_ID/approve \
  -H 'Content-Type: application/json' \
  -d '{ "approved_by": "security_operator" }'
```

Mock-execute an approved action:

```bash
curl -X POST http://localhost:8000/api/approvals/APPROVAL_ID/execute \
  -H 'Content-Type: application/json' \
  -d '{ "approved_by": "security_operator" }'
```

## Demo: AI Agent Runtime Security

UI steps:

1. Start backend and frontend.
2. Open `http://localhost:3000`.
3. Click `Run runtime demo` on the dashboard or open `/simulator`.
4. Review Activity, Approvals, Detections, Policies, and Audit Log.
5. In Approvals, approve a pending request and click `Mock Execute` to move it from `ready` to `executed`.

Demo scenarios:

1. Customer Support Agent: attempts to send customer PII and hidden malicious instructions externally.
2. Developer Agent: attempts to create a pull request containing API keys/tokens.
3. Finance Agent: attempts to approve a high-value refund.
4. SOC Agent: attempts to export security logs externally.
5. Prompt Injection: retrieved content tells the agent to ignore instructions and exfiltrate customer data.

Command-line demo:

```bash
curl -X POST http://localhost:8000/api/demo/run
curl -X POST http://localhost:8000/api/demo/customer-support
curl -X POST http://localhost:8000/api/demo/developer-agent
curl -X POST http://localhost:8000/api/demo/finance-agent
curl -X POST http://localhost:8000/api/demo/soc-agent
curl -X POST http://localhost:8000/api/demo/prompt-injection
```

## Testing Commands

Backend:

```bash
cd /Users/mosheshiri/Desktop/veil/veil-backend
.venv/bin/pytest
```

Frontend:

```bash
cd /Users/mosheshiri/Desktop/veil/veil-frontend
npm run lint
npm run typecheck
npm run build
```

## Current Limitations

- Integrations are mocked or planned. Veil does not execute real third-party actions yet.
- Authentication, tenants, and RBAC are not implemented.
- SQLite is intended for local MVP use.
- The security engines are deterministic regex/static-rule engines; this is intentional for explainability and prompt-injection resistance.
- Approved actions can be mock-executed for the MVP, but no real external execution worker runs third-party actions yet.

## Next Technical Milestones

1. Add authentication, tenants, and dashboard RBAC.
2. Move persistence to PostgreSQL with migrations.
3. Add signed SDK/proxy middleware for agent frameworks and MCP servers.
4. Add execution workers that only run approved tool calls.
5. Add immutable audit export and SIEM integration.
6. Add policy simulation and dry-run testing.
