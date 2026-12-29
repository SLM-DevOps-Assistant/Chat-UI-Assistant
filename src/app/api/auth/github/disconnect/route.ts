import { forwardToGateway } from "@/lib/server/gateway";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("user_id") ?? "";
  if (!userId.trim()) {
    return Response.json({ detail: "Missing `user_id` query parameter." }, { status: 400 });
  }
  return forwardToGateway(
    `/api/v1/auth/github/disconnect?user_id=${encodeURIComponent(userId)}`,
    { method: "POST" },
    10_000,
  );
}
