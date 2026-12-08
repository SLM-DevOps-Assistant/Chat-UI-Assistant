import type {
  AgentCatalogResponse,
  AgentInfo,
  OrchestrateRequest,
  OrchestrateResponse,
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
    // FastAPI validation errors: [{ msg, loc, ... }]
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
