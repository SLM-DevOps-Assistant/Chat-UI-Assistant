import { forwardToGateway } from "@/lib/server/gateway";

export const dynamic = "force-dynamic";

export async function GET() {
  return forwardToGateway("/api/v1/agents", { method: "GET" }, 10_000);
}
