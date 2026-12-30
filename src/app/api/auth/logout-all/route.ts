import { forwardToGateway } from "@/lib/server/gateway";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return forwardToGateway("/api/v1/auth/logout-all", { method: "POST" }, 10_000, request);
}

