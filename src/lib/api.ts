import type {
  AgentCatalogResponse,
  AgentInfo,
  AuthSessionResponse,
  CommitChangesRequest,
  CommitChangesResponse,
  CommitDocRequest,
  CommitDocResponse,
  CreateMonitoredRepoRequest,
  CreateProjectRequest,
  GitHubAuthStatus,
  MonitoredRepo,
  MonitoredReposListResponse,
  OrchestrateRequest,
  OrchestrateResponse,
  Project,
  ProjectFile,
  ProjectsListResponse,
  ScanRunDetail,
  ScanRunSummary,
  ThreadsListResponse,
  UpdateProjectRequest,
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

export interface StreamStatusEvent {
  stage: string;
  message: string;
  agent?: string;
  tool?: string;
}

export interface ChatStreamCallbacks {
  onStatus?: (status: StreamStatusEvent) => void;
  onDelta?: (chunk: string) => void;
  onDone?: (response: OrchestrateResponse) => void;
}

export async function sendChatStream(
  request: OrchestrateRequest,
  callbacks: ChatStreamCallbacks,
  signal?: AbortSignal,
): Promise<OrchestrateResponse | null> {
  const res = await fetch("/api/chat/stream", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
    body: JSON.stringify(request),
    signal,
  });

  if (!res.ok) {
    const body: unknown = await res.json().catch(() => null);
    throw new ApiError(extractErrorMessage(body, res.status), res.status);
  }
  if (!res.body) {
    throw new ApiError("Streaming response body was empty.", 502);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalPayload: OrchestrateResponse | null = null;

  const dispatchBlock = (rawBlock: string) => {
    const lines = rawBlock.split("\n");
    let eventName = "message";
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trim());
      }
    }
    if (dataLines.length === 0) return;

    const rawData = dataLines.join("\n");
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawData);
    } catch {
      return;
    }

    if (eventName === "status" && parsed && typeof parsed === "object") {
      callbacks.onStatus?.(parsed as StreamStatusEvent);
    } else if (eventName === "delta" && parsed && typeof parsed === "object") {
      const content = (parsed as { content?: unknown }).content;
      if (typeof content === "string" && content.length > 0) {
        callbacks.onDelta?.(content);
      }
    } else if (eventName === "done" && parsed && typeof parsed === "object") {
      finalPayload = parsed as OrchestrateResponse;
      callbacks.onDone?.(finalPayload);
    } else if (eventName === "error" && parsed && typeof parsed === "object") {
      const detail = String((parsed as { detail?: unknown }).detail ?? "Streaming failed.");
      throw new ApiError(detail, 502);
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");

    let sepIndex = buffer.indexOf("\n\n");
    while (sepIndex !== -1) {
      const block = buffer.slice(0, sepIndex).trim();
      buffer = buffer.slice(sepIndex + 2);
      if (block) dispatchBlock(block);
      sepIndex = buffer.indexOf("\n\n");
    }
  }

  const tail = buffer.trim();
  if (tail) dispatchBlock(tail);

  return finalPayload;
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

export async function fetchProjects(
  userId?: string,
  signal?: AbortSignal,
): Promise<ProjectsListResponse> {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  const res = await fetch(`/api/projects${query}`, { cache: "no-store", signal });
  return parseResponse<ProjectsListResponse>(res);
}

export async function createRemoteProject(
  payload: CreateProjectRequest,
  userId?: string,
): Promise<Project> {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  const res = await fetch(`/api/projects${query}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseResponse<{ project: Project }>(res);
  return data.project;
}

export async function updateRemoteProject(
  projectId: string,
  payload: UpdateProjectRequest,
  userId?: string,
): Promise<Project> {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  const res = await fetch(`/api/projects/${encodeURIComponent(projectId)}${query}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseResponse<{ project: Project }>(res);
  return data.project;
}

export async function deleteRemoteProject(projectId: string, userId?: string): Promise<void> {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  const res = await fetch(`/api/projects/${encodeURIComponent(projectId)}${query}`, {
    method: "DELETE",
  });
  await parseResponse<{ deleted: boolean }>(res);
}

export async function addRemoteProjectFile(
  projectId: string,
  payload: { id?: string; filename: string; content: string },
  userId?: string,
): Promise<ProjectFile> {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  const res = await fetch(`/api/projects/${encodeURIComponent(projectId)}/files${query}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseResponse<{ file: ProjectFile }>(res);
  return data.file;
}

export async function deleteRemoteProjectFile(
  projectId: string,
  fileId: string,
  userId?: string,
): Promise<void> {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  const res = await fetch(
    `/api/projects/${encodeURIComponent(projectId)}/files/${encodeURIComponent(fileId)}${query}`,
    { method: "DELETE" },
  );
  await parseResponse<{ deleted: boolean }>(res);
}

export async function fetchMonitoredRepos(
  userId?: string,
  signal?: AbortSignal,
): Promise<MonitoredReposListResponse> {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  const res = await fetch(`/api/repos${query}`, { cache: "no-store", signal });
  return parseResponse<MonitoredReposListResponse>(res);
}

export async function createMonitoredRepo(
  payload: CreateMonitoredRepoRequest,
  userId?: string,
): Promise<{ repository: MonitoredRepo; queued_scan: ScanRunSummary | null }> {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  const res = await fetch(`/api/repos${query}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseResponse<{ repository: MonitoredRepo; queued_scan: ScanRunSummary | null }>(res);
}

export async function updateMonitoredRepo(
  repoId: string,
  payload: { enabled?: boolean; branch?: string; scan_interval_minutes?: number },
  userId?: string,
): Promise<MonitoredRepo> {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  const res = await fetch(`/api/repos/${encodeURIComponent(repoId)}${query}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseResponse<{ repository: MonitoredRepo }>(res);
  return data.repository;
}

export async function deleteMonitoredRepo(repoId: string, userId?: string): Promise<void> {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  const res = await fetch(`/api/repos/${encodeURIComponent(repoId)}${query}`, {
    method: "DELETE",
  });
  await parseResponse<{ deleted: boolean }>(res);
}

export async function triggerRepoScan(
  repoId: string,
  mode: "queue" | "inline" = "inline",
  userId?: string,
): Promise<ScanRunDetail | ScanRunSummary> {
  const params = new URLSearchParams({ mode });
  if (userId) params.set("user_id", userId);
  const res = await fetch(
    `/api/repos/${encodeURIComponent(repoId)}/scan?${params.toString()}`,
    { method: "POST" },
  );
  const data = await parseResponse<{ scan: ScanRunDetail | ScanRunSummary }>(res);
  return data.scan;
}

export async function fetchRepoScans(
  repoId: string,
  userId?: string,
  signal?: AbortSignal,
): Promise<ScanRunSummary[]> {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  const res = await fetch(`/api/repos/${encodeURIComponent(repoId)}/scans${query}`, {
    cache: "no-store",
    signal,
  });
  const data = await parseResponse<{ scans: ScanRunSummary[] }>(res);
  return data.scans;
}

export async function fetchScanDetail(
  scanId: string,
  userId?: string,
  signal?: AbortSignal,
): Promise<ScanRunDetail> {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  const res = await fetch(`/api/scans/${encodeURIComponent(scanId)}${query}`, {
    cache: "no-store",
    signal,
  });
  const data = await parseResponse<{ scan: ScanRunDetail }>(res);
  return data.scan;
}
