import { forwardToGateway } from "@/lib/server/gateway";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const userId = (searchParams.get("user_id") ?? "").trim();
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  const body = await request.text();
  return forwardToGateway(
    `/api/v1/projects/${encodeURIComponent(id)}/files${query}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    },
    10_000,
    request,
  );
}
