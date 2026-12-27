import { forwardToApi } from "@/lib/proxy-api";

export const dynamic = "force-dynamic";

/** GET /api/bookings -> the logged-in student's bookings. */
export function GET(req: Request) {
  return forwardToApi(req, "/bookings/mine");
}

/** POST /api/bookings -> create a booking (201, 409 not enough units, 422 invalid). */
export async function POST(req: Request) {
  const body = await req.text();
  return forwardToApi(req, "/bookings", { method: "POST", body });
}
