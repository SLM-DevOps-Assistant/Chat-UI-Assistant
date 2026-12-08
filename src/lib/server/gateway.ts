const DEFAULT_TIMEOUT_MS = 180_000;

function gatewayBaseUrl(): string {
  return (process.env.ORCHESTRATOR_URL ?? "http://localhost:8000").replace(/\/+$/, "");
}

/**
 * Forward a request to the agent gateway and relay its status and body unchanged.
 * Network failures are mapped to 502/504 with a `detail` message the UI can display.
 */
export async function forwardToGateway(
  path: string,
  init: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<Response> {
  try {
    const upstream = await fetch(`${gatewayBaseUrl()}${path}`, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });

    return new Response(await upstream.text(), {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "application/json",
      },
    });
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === "TimeoutError";
    return Response.json(
      {
        detail: timedOut
          ? "The agent gateway took too long to respond."
          : "The agent gateway is unreachable. Make sure agent_orchestrator is running.",
      },
      { status: timedOut ? 504 : 502 },
    );
  }
}
