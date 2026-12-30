import { NextResponse } from "next/server";
import { forwardToApi } from "@/lib/proxy-api";

export const dynamic = "force-dynamic";

/** PATCH /api/bookings/:id/cancel -> a student cancels their own pending or confirmed loan. */
export async function PATCH(req: Request, ctx: RouteContext<"/api/bookings/[id]/cancel">) {
  const { id } = await ctx.params;
  if (!/^\d+$/.test(id)) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Loan not found" } }, { status: 404 });
  return forwardToApi(req, `/bookings/${id}/status`, { method: "PATCH", body: JSON.stringify({ status: "cancelled" }) });
}
