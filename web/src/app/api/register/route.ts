import { NextResponse } from "next/server";
import { requestLogger } from "@/lib/logger";

export const dynamic = "force-dynamic";

/** POST /api/register -> forwards a sign-up to the booking API (which always creates a student). */
export async function POST(req: Request) {
  const log = requestLogger(req.headers);
  const body = await req.text();
  const res = await fetch(`${process.env.API_BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-correlation-id": req.headers.get("x-correlation-id") ?? "" },
    body,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  log.info({ apiStatus: res.status }, "sign-up forwarded to booking API");
  // Never pass the API token back to the browser: the client signs in through NextAuth instead.
  if (res.ok) return NextResponse.json({ user: data.user }, { status: 201 });
  return NextResponse.json(data, { status: res.status });
}
