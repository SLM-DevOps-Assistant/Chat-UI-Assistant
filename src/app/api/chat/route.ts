import { forwardToGateway } from "@/lib/server/gateway";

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

  return forwardToGateway(
    "/api/v1/chat",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    undefined,
    request,
  );
}
