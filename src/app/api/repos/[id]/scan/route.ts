import { forwardToGateway } from "@/lib/server/gateway";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const params = new URLSearchParams();
  const userId = (searchParams.get("user_id") ?? "").trim();
  const mode = (searchParams.get("mode") ?? "").trim();
  if (userId) params.set("user_id", userId);
  if (mode) params.set("mode", mode);
  const qs = params.toString();
  const query = qs ? `?${qs}` : "";

  return forwardToGateway(
    `/api/v1/repos/${encodeURIComponent(id)}/scan${query}`,
    { method: "POST" },
    240_000,
    request,
  );
}
