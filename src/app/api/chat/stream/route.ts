import { gatewayBaseUrl } from "@/lib/server/gateway";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);

  if (
    !body ||
    typeof body !== "object" ||
    typeof (body as { prompt?: unknown }).prompt !== "string" ||
    typeof (body as { thread_id?: unknown }).thread_id !== "string"
  ) {
    return Response.json(
      { detail: "Request body must include string fields `thread_id` and `prompt`." },
      { status: 400 },
    );
  }

  const headers = new Headers({
    "Content-Type": "application/json",
    Accept: "text/event-stream",
  });
  const cookieHeader = request.headers.get("cookie");
  if (cookieHeader) {
    headers.set("cookie", cookieHeader);
  }

  try {
    const upstream = await fetch(`${gatewayBaseUrl()}/api/v1/chat/stream`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      cache: "no-store",
      signal: request.signal,
    });

    if (!upstream.ok || !upstream.body) {
      const errText = await upstream.text().catch(() => "");
      return new Response(
        errText || JSON.stringify({ detail: `Gateway error (${upstream.status})` }),
        {
          status: upstream.status || 502,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return new Response(null, { status: 499 });
    }
    return Response.json(
      { detail: "The agent gateway is unreachable. Make sure agent_orchestrator is running." },
      { status: 502 },
    );
  }
}
