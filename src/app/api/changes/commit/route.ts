import { forwardToGateway } from "@/lib/server/gateway";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return Response.json({ detail: "Invalid JSON payload." }, { status: 400 });
  }

  return forwardToGateway(
    "/api/v1/changes/commit",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    60_000,
    request,
  );
}
