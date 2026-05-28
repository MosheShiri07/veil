export type RiskLevel = 'critical' | 'high' | 'medium' | 'low';
export type AgentStatus = 'active' | 'idle' | 'suspended' | 'error';
export type Environment = 'production' | 'staging' | 'development';
export type ActionStatus = 'pending_approval' | 'approved' | 'rejected' | 'blocked' | 'executed';
export type ThreatStatus = 'active' | 'mitigated' | 'investigating' | 'resolved';
export type SessionStatus = 'running' | 'completed' | 'failed' | 'awaiting_approval';
export type PolicyAction = 'BLOCK' | 'REQUIRE_APPROVAL' | 'MASK' | 'LOG_ONLY' | 'ALLOW' | 'SIMULATE';
export type ToolCategory = 'SaaS' | 'API' | 'Database' | 'Browser' | 'MCP' | 'CLI';

export interface Agent {
  id: string;
  name: string;
  type: string;
  owner: string;
  environment: Environment;
  status: AgentStatus;
  riskScore: number; // 0-100
  allowedSystems: string[];
  allowedTools: string[];
  lastActivity: string;
  totalActions: number;
  blockedActions: number;
  pendingApprovals: number;
  identityProvider: string;
  createdAt: string;
  description: string;
}

export interface RuntimeSession {
  id: string;
  agentId: string;
  agentName: string;
  startedAt: string;
  status: SessionStatus;
  source: string;
  currentTask: string;
  riskScore: number;
  toolsUsed: string[];
  actionsAttempted: number;
  actionsBlocked: number;
  approvalsRequired: number;
  dataSourcesTouched: string[];
  threatSignals: number;
  timeline: SessionTimelineEvent[];
}

export interface SessionTimelineEvent {
  id: string;
  timestamp: string;
  step: string;
  description: string;
  status: 'completed' | 'in_progress' | 'blocked' | 'warning';
  details?: string;
}

export interface Action {
  id: string;
  agentId: string;
  agentName: string;
  actionType: string;
  targetSystem: string;
  targetResource: string;
  requestedBy: string;
  sourceInstruction: string;
  riskLevel: RiskLevel;
  status: ActionStatus;
  policyDecision: string;
  requiresApproval: boolean;
  createdAt: string;
  explanation: string;
  matchedPolicies: string[];
  potentialImpact: string;
  suggestedDecision: string;
}

export interface Policy {
  id: string;
  name: string;
  description: string;
  scope: string;
  severity: RiskLevel;
  condition: string;
  action: PolicyAction;
  enabled: boolean;
  lastTriggered: string;
  triggerCount: number;
}

export interface Threat {
  id: string;
  type: string;
  source: string;
  detectedIn: string;
  severity: RiskLevel;
  status: ThreatStatus;
  agentInvolved: string;
  description: string;
  payload?: string;
  recommendedAction: string;
  createdAt: string;
  actionTaken: string;
}

export interface ToolIntegration {
  id: string;
  name: string;
  category: ToolCategory;
  connected: boolean;
  riskLevel: RiskLevel;
  permissions: string[];
  agentsUsing: string[];
  lastUsed: string;
  status: 'connected' | 'disconnected' | 'error' | 'pending';
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  actorType: 'agent' | 'human' | 'system';
  actorName: string;
  agentName: string;
  action: string;
  targetSystem: string;
  targetResource: string;
  decision: 'allowed' | 'blocked' | 'approved' | 'rejected' | 'masked';
  riskLevel: RiskLevel;
  approvedBy?: string;
  policyMatched?: string;
  details: string;
  sourceInstruction?: string;
}

export interface SecretDetection {
  id: string;
  type: string;
  originalPreview: string;
  maskedValue: string;
  detectedIn: string;
  agentName: string;
  action: 'masked' | 'blocked' | 'redacted';
  timestamp: string;
  context: string;
}

export interface LiveEvent {
  id: string;
  timestamp: string;
  message: string;
  type: 'info' | 'warning' | 'critical' | 'success';
  agentName?: string;
}

export interface AgentPermission {
  system: string;
  actions: { name: string; status: 'allowed' | 'approval_required' | 'blocked' }[];
}
