import { NextResponse } from "next/server";
import { getServerToken } from "@/lib/auth-server";
import { isStaffRole } from "@/lib/auth";
import { requestLogger } from "@/lib/logger";

export const dynamic = "force-dynamic";

/**
 * GET /api/staff/bookings -> all bookings (staff data).
 * The role is checked again HERE, on the server: the proxy only guards the /staff page, and this URL
 * could be called directly.
 */
export async function GET(req: Request) {
  const log = requestLogger(req.headers);
  const token = await getServerToken();
  if (!token) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Please log in first" } }, { status: 401 });
  if (!isStaffRole(token.role)) {
    log.warn({ role: token.role }, "non-staff user tried to read staff data");
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Staff only" } }, { status: 403 });
  }
  const res = await fetch(`${process.env.API_BASE_URL}/bookings`, {
    cache: "no-store",
    headers: { Authorization: `Bearer ${token.accessToken}` },
  });
  return NextResponse.json(await res.json(), { status: res.status });
}
