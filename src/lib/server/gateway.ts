const DEFAULT_TIMEOUT_MS = 180_000;

export function gatewayBaseUrl(): string {
  return (process.env.ORCHESTRATOR_URL ?? "http://localhost:8000").replace(/\/+$/, "");
}

function copySetCookieHeaders(from: Headers, to: Headers): void {
  const withGetSetCookie = from as Headers & { getSetCookie?: () => string[] };
  if (typeof withGetSetCookie.getSetCookie === "function") {
    for (const cookie of withGetSetCookie.getSetCookie()) {
      to.append("set-cookie", cookie);
    }
    return;
  }
  const single = from.get("set-cookie");
  if (single) to.set("set-cookie", single);
}

/**
 * Forward a request to the agent gateway and relay its status, body, and session cookies.
 * Network failures are mapped to 502/504 with a `detail` message the UI can display.
 */
export async function forwardToGateway(
  path: string,
  init: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
  incomingRequest?: Request,
): Promise<Response> {
  const headers = new Headers(init.headers);
  const cookieHeader = incomingRequest?.headers.get("cookie");
  if (cookieHeader && !headers.has("cookie")) {
    headers.set("cookie", cookieHeader);
  }

  try {
    const upstream = await fetch(`${gatewayBaseUrl()}${path}`, {
      ...init,
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });

    const responseHeaders = new Headers({
      "Content-Type": upstream.headers.get("content-type") ?? "application/json",
    });
    copySetCookieHeaders(upstream.headers, responseHeaders);

    return new Response(await upstream.text(), {
      status: upstream.status,
      headers: responseHeaders,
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

/**
 * Shared OAuth login redirect handler forwarding session cookies and optional `user_id`
 * to the gateway's `/api/v1/auth/{provider}/login` endpoint.
 */
export async function proxyOAuthLogin(
  request: Request,
  provider: "github" | "gitlab",
): Promise<Response> {
  const url = new URL(request.url);
  const userId = (url.searchParams.get("user_id") ?? "").trim();
  const origin = url.origin;
  const noticeParam = provider === "github" ? "github_auth" : "gitlab_auth";

  const params = new URLSearchParams({ redirect_to: origin });
  if (userId) {
    params.set("user_id", userId);
  }

  const headers = new Headers();
  const cookieHeader = request.headers.get("cookie");
  if (cookieHeader) {
    headers.set("cookie", cookieHeader);
  }

  try {
    const upstream = await fetch(
      `${gatewayBaseUrl()}/api/v1/auth/${provider}/login?${params.toString()}`,
      {
        method: "GET",
        headers,
        redirect: "manual",
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      },
    );

    const location = upstream.headers.get("location");
    if (location && upstream.status >= 300 && upstream.status < 400) {
      return Response.redirect(location, 302);
    }

    const body = (await upstream.json().catch(() => null)) as { detail?: string } | null;
    const reason = body?.detail ?? "oauth_unavailable";
    return Response.redirect(
      `${origin}/?${noticeParam}=error&reason=${encodeURIComponent(reason)}`,
      302,
    );
  } catch {
    return Response.redirect(
      `${origin}/?${noticeParam}=error&reason=${encodeURIComponent("Agent gateway unreachable")}`,
      302,
    );
  }
}
