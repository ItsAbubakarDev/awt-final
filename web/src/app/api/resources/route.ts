import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";

/** Public proxy for the resource list (used by the booking form's dropdown). */
export async function GET(req: NextRequest) {
  const qs = req.nextUrl.searchParams.toString();
  const res = await fetch(`${process.env.API_BASE_URL}/resources${qs ? `?${qs}` : ""}`, { cache: "no-store" });
  return NextResponse.json(await res.json(), { status: res.status });
}
