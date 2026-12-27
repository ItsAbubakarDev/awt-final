"use server";

import { revalidatePath } from "next/cache";
import { getServerToken } from "@/lib/auth-server";
import { isStaffRole } from "@/lib/auth";
import { logger } from "@/lib/logger";

const NEXT_STATUSES = ["confirmed", "completed", "cancelled"] as const;

/** Server Action: move a loan forward. Re-checks the staff role: Server Actions are public endpoints. */
export async function updateStatus(formData: FormData) {
  const token = await getServerToken();
  if (!token || !isStaffRole(token.role)) throw new Error("Staff only");

  const id = Number(formData.get("id"));
  const status = String(formData.get("status"));
  if (!Number.isInteger(id) || !NEXT_STATUSES.includes(status as (typeof NEXT_STATUSES)[number])) throw new Error("Invalid input");

  const res = await fetch(`${process.env.API_BASE_URL}/bookings/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token.accessToken}` },
    body: JSON.stringify({ status }),
    cache: "no-store",
  });
  logger.info({ bookingId: id, status, apiStatus: res.status, staffId: token.id }, "staff changed loan status");
  revalidatePath("/staff");
}
