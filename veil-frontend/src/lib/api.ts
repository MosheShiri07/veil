export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type Decision = 'allow' | 'block' | 'require_approval' | 'redact_and_allow';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type ExecutionStatus = 'not_applicable' | 'pending_approval' | 'ready' | 'executed' | 'blocked' | 'rejected';
export type PolicyEffect = 'allow' | 'block' | 'require_approval' | 'redact_and_allow';
export type DetectionType = 'sensitive_data' | 'prompt_injection' | 'permission';

export interface DetectionResult {
  detection_type: DetectionType;
  label: string;
  severity: 'info' | 'warning' | 'high' | 'critical';
  evidence: string;
}

export interface Agent {
  id: string;
  name: string;
  type: string;
  description: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface Policy {
  id: string;
  name: string;
  agent_type: string;
  tool_name: string;
  action: string;
  resource: string;
  destination: string;
  sensitivity: string;
  effect: PolicyEffect;
  risk_level: RiskLevel;
  requires_approval: boolean;
  created_at: string;
  updated_at: string;
}

export interface ToolCall {
  id: string;
  agent_id: string;
  agent_type: string;
  agent_name?: string | null;
  tool_name: string;
  action: string;
  resource: string;
  destination: string;
  input_json: unknown;
  redacted_input_json: unknown;
  detected_sensitive_types_json: unknown;
  detected_injection_patterns_json: unknown;
  decision: Decision;
  execution_status: ExecutionStatus;
  risk_level: RiskLevel;
  reason: string;
  created_at: string;
}

export interface Approval {
  id: string;
  tool_call_id: string;
  status: ApprovalStatus;
  requested_by: string;
  approved_by?: string | null;
  reason: string;
  created_at: string;
  updated_at: string;
  tool_call?: ToolCall | null;
}

export interface AuditEvent {
  id: string;
  agent_id?: string | null;
  tool_call_id?: string | null;
  event_type: string;
  severity: 'info' | 'warning' | 'high' | 'critical';
  message: string;
  metadata_json: unknown;
  created_at: string;
}

export interface Detection {
  id: string;
  tool_call_id: string;
  detection_type: DetectionType;
  label: string;
  severity: 'info' | 'warning' | 'high' | 'critical';
  evidence: string;
  created_at: string;
}

export interface Integration {
  id: string;
  name: string;
  type: string;
  status: 'mocked' | 'planned' | 'connected' | 'disabled';
  created_at: string;
  updated_at: string;
}

export interface DashboardStats {
  protected_agents: number;
  total_interceptions: number;
  allowed_actions: number;
  redacted_actions: number;
  blocked_actions: number;
  pending_approvals: number;
  critical_events: number;
  high_risk_agents: number;
  prompt_injection_detections: number;
}

export interface GuardResponse {
  decision: Decision;
  risk: RiskLevel;
  reason: string;
  redacted_input?: unknown;
  redactions: string[];
  detections: DetectionResult[];
  approval_id?: string | null;
  tool_call_id: string;
}

export type PolicyInput = Omit<Policy, 'id' | 'created_at' | 'updated_at'>;
export type AgentInput = Omit<Agent, 'id' | 'created_at' | 'updated_at'> & { id?: string };

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || `Request failed with ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export const api = {
  dashboard: () => request<DashboardStats>('/dashboard'),
  activity: () => request<ToolCall[]>('/activity'),
  approvals: () => request<Approval[]>('/approvals'),
  approve: (id: string) => request<Approval>(`/approvals/${id}/approve`, { method: 'POST', body: JSON.stringify({ approved_by: 'dashboard_operator' }) }),
  reject: (id: string) => request<Approval>(`/approvals/${id}/reject`, { method: 'POST', body: JSON.stringify({ approved_by: 'dashboard_operator' }) }),
  executeApproval: (id: string) => request<Approval>(`/approvals/${id}/execute`, { method: 'POST', body: JSON.stringify({ approved_by: 'dashboard_operator' }) }),
  policies: () => request<Policy[]>('/policies'),
  createPolicy: (policy: PolicyInput) => request<Policy>('/policies', { method: 'POST', body: JSON.stringify(policy) }),
  updatePolicy: (id: string, policy: PolicyInput) => request<Policy>(`/policies/${id}`, { method: 'PUT', body: JSON.stringify(policy) }),
  deletePolicy: (id: string) => request<void>(`/policies/${id}`, { method: 'DELETE' }),
  audit: () => request<AuditEvent[]>('/audit'),
  agents: () => request<Agent[]>('/agents'),
  createAgent: (agent: AgentInput) => request<Agent>('/agents', { method: 'POST', body: JSON.stringify(agent) }),
  detections: () => request<Detection[]>('/detections'),
  integrations: () => request<Integration[]>('/integrations'),
  runDemo: () => request<{ title: string; results: GuardResponse[] }>('/demo/run', { method: 'POST' }),
  runScenario: (scenario: 'customer-support' | 'developer-agent' | 'finance-agent' | 'soc-agent' | 'prompt-injection') =>
    request<GuardResponse>(`/demo/${scenario}`, { method: 'POST' }),
};
