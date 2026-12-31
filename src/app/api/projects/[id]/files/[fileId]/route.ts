import { forwardToGateway } from "@/lib/server/gateway";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string; fileId: string }>;
}

export async function DELETE(request: Request, context: RouteContext) {
  const { id, fileId } = await context.params;
  const { searchParams } = new URL(request.url);
  const userId = (searchParams.get("user_id") ?? "").trim();
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  return forwardToGateway(
    `/api/v1/projects/${encodeURIComponent(id)}/files/${encodeURIComponent(fileId)}${query}`,
    { method: "DELETE" },
    10_000,
    request,
  );
}
