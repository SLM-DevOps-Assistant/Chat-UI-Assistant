export type Role = "user" | "assistant";

export interface ChatMessage {
  id: string;
  role: Role;
  content: string;
  createdAt: number;
  agent?: string;
  routingReason?: string;
  toolCalls?: number;
  authRequired?: boolean;
  status?: "error";
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}

/** Mirrors `OrchestrateRequest` in agent_orchestrator/app/schemas/orchestrator.py */
export interface OrchestrateRequest {
  thread_id: string;
  prompt: string;
  user_id?: string;
  target_agent?: string | null;
  metadata?: Record<string, unknown>;
}

/** Mirrors `OrchestrateResponse` in agent_orchestrator/app/schemas/orchestrator.py */
export interface OrchestrateResponse {
  thread_id: string;
  selected_agent: string;
  routing_reason: string;
  response: string;
  tool_calls_made: number;
  auth_required?: boolean;
  auth_url?: string | null;
}

export interface GitHubAuthStatus {
  oauth_configured: boolean;
  connected: boolean;
  login: string | null;
  avatar_url: string | null;
  login_url: string;
}

export interface AgentInfo {
  name: string;
  display_name: string;
  description: string;
  version: string;
  capabilities: string[];
  allowed_tools: string[];
}

export interface AgentCatalogResponse {
  count: number;
  agents: AgentInfo[];
}

export type GatewayStatus = "loading" | "online" | "offline";
