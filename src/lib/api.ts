import type {
  AgentCatalogResponse,
  AgentInfo,
  AuthSessionResponse,
  CommitChangesRequest,
  CommitChangesResponse,
  CommitDocRequest,
  CommitDocResponse,
  GitHubAuthStatus,
  OrchestrateRequest,
  OrchestrateResponse,
  ThreadsListResponse,
} from "./types";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function extractErrorMessage(body: unknown, status: number): string {
  if (body && typeof body === "object" && "detail" in body) {
    const { detail } = body as { detail: unknown };
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      return detail
        .map((item) => (item && typeof item === "object" && "msg" in item ? String(item.msg) : ""))
        .filter(Boolean)
        .join("; ");
    }
  }
  return `Request failed with status ${status}`;
}

async function parseResponse<T>(res: Response): Promise<T> {
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(extractErrorMessage(body, res.status), res.status);
  return body as T;
}

export async function sendChat(
  request: OrchestrateRequest,
  signal?: AbortSignal,
): Promise<OrchestrateResponse> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal,
  });
  return parseResponse<OrchestrateResponse>(res);
}

export async function fetchAgents(signal?: AbortSignal): Promise<AgentInfo[]> {
  const res = await fetch("/api/agents", { cache: "no-store", signal });
  const data = await parseResponse<AgentCatalogResponse>(res);
  return data.agents;
}

export async function fetchAuthSession(signal?: AbortSignal): Promise<AuthSessionResponse> {
  const res = await fetch("/api/auth/session", { cache: "no-store", signal });
  return parseResponse<AuthSessionResponse>(res);
}

export async function logoutSession(): Promise<void> {
  const res = await fetch("/api/auth/logout", { method: "POST" });
  await parseResponse<{ logged_out: boolean }>(res);
}

export async function logoutAllSessions(): Promise<void> {
  const res = await fetch("/api/auth/logout-all", { method: "POST" });
  await parseResponse<{ logged_out_all: boolean }>(res);
}

export async function fetchGitHubAuthStatus(
  userId?: string,
  signal?: AbortSignal,
): Promise<GitHubAuthStatus> {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  const res = await fetch(`/api/auth/github/status${query}`, {
    cache: "no-store",
    signal,
  });
  return parseResponse<GitHubAuthStatus>(res);
}

export async function disconnectGitHub(userId?: string): Promise<void> {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  const res = await fetch(`/api/auth/github/disconnect${query}`, {
    method: "POST",
  });
  await parseResponse<{ disconnected: boolean }>(res);
}

export async function fetchGitLabAuthStatus(
  userId?: string,
  signal?: AbortSignal,
): Promise<GitHubAuthStatus> {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  const res = await fetch(`/api/auth/gitlab/status${query}`, {
    cache: "no-store",
    signal,
  });
  return parseResponse<GitHubAuthStatus>(res);
}

export async function disconnectGitLab(userId?: string): Promise<void> {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  const res = await fetch(`/api/auth/gitlab/disconnect${query}`, {
    method: "POST",
  });
  await parseResponse<{ disconnected: boolean }>(res);
}

export async function commitDocument(request: CommitDocRequest): Promise<CommitDocResponse> {
  const res = await fetch("/api/docs/commit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  return parseResponse<CommitDocResponse>(res);
}

export async function fetchThreads(
  userId?: string,
  signal?: AbortSignal,
): Promise<ThreadsListResponse> {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  const res = await fetch(`/api/threads${query}`, { cache: "no-store", signal });
  return parseResponse<ThreadsListResponse>(res);
}

export async function deleteRemoteThread(threadId: string, userId?: string): Promise<void> {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  const res = await fetch(`/api/threads/${encodeURIComponent(threadId)}${query}`, {
    method: "DELETE",
  });
  await parseResponse<{ deleted: boolean }>(res);
}

export async function commitChanges(
  request: CommitChangesRequest,
): Promise<CommitChangesResponse> {
  const res = await fetch("/api/changes/commit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  return parseResponse<CommitChangesResponse>(res);
}
