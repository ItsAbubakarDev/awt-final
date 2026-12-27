import { NextResponse, type NextRequest } from "next/server";
import { requestLogger } from "@/lib/logger";

export const dynamic = "force-dynamic";

/** GET /api/health -> 200 when the booking API is reachable, 503 when it is down. */
export async function GET(req: NextRequest) {
  const log = requestLogger(req.headers);
  log.info("health check started");

  const base = process.env.API_BASE_URL;
  const started = Date.now();
  let api: { status: "up" | "down"; latencyMs?: number; error?: string };
  try {
    if (!base) throw new Error("API_BASE_URL is not set");
    const res = await fetch(`${base}/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
      headers: { "x-correlation-id": req.headers.get("x-correlation-id") ?? "" },
    });
    api = res.ok ? { status: "up", latencyMs: Date.now() - started } : { status: "down", error: `HTTP ${res.status}` };
  } catch (e) {
    api = { status: "down", error: e instanceof Error ? e.message : String(e) };
  }

  const healthy = api.status === "up";
  log[healthy ? "info" : "error"]({ dependency: "booking-api", ...api }, "dependency check finished");

  const body = {
    status: healthy ? "ok" : "degraded",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    dependencies: { api },
  };
  log.info({ httpStatus: healthy ? 200 : 503 }, "health check completed");
  return NextResponse.json(body, { status: healthy ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
