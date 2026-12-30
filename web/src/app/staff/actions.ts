"use server";

import { revalidatePath } from "next/cache";
import { getServerToken } from "@/lib/auth-server";
import { isStaffRole } from "@/lib/auth";
import { logger } from "@/lib/logger";

export type ActionState = { ok: boolean; message: string } | null;

/** Server Actions are public HTTP endpoints, so each one checks the staff role again on the server. */
async function callApi(path: string, method: string, body?: unknown) {
  const token = await getServerToken();
  if (!token || !isStaffRole(token.role)) return { ok: false, status: 403, message: "Only lab staff can do this." } as const;
  const res = await fetch(`${process.env.API_BASE_URL}${path}`, {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token.accessToken}` },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  logger.info({ path, method, apiStatus: res.status, staffId: token.id }, "staff action");
  const detail = data?.error?.details?.[0];
  const message = data?.error?.message ? `${data.error.message}${detail?.message ? `: ${detail.path} ${detail.message}` : ""}` : "";
  return { ok: res.ok, status: res.status, message, data } as const;
}

const STATUSES = ["confirmed", "completed", "cancelled"] as const;
const verb = { confirmed: "confirmed", completed: "marked as returned", cancelled: "cancelled" } as const;

export async function updateStatus(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const id = Number(formData.get("id"));
  const status = String(formData.get("status")) as (typeof STATUSES)[number];
  if (!Number.isInteger(id) || !STATUSES.includes(status)) return { ok: false, message: "Invalid request." };
  const r = await callApi(`/bookings/${id}/status`, "PATCH", { status });
  if (!r.ok) return { ok: false, message: r.message || "The status could not be changed." };
  revalidatePath("/staff");
  if (r.data?.data?.equipmentId) revalidatePath(`/resources/${r.data.data.equipmentId}`);
  return { ok: true, message: `Loan #${id} ${verb[status]}.` };
}

function equipmentBody(formData: FormData) {
  return {
    name: String(formData.get("name") ?? "").trim(),
    category: String(formData.get("category") ?? "").trim(),
    lab: String(formData.get("lab") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim(),
    totalQuantity: Number(formData.get("totalQuantity")),
  };
}

export async function createEquipment(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const body = equipmentBody(formData);
  if (body.name.length < 2) return { ok: false, message: "Give the equipment a name of at least 2 characters." };
  if (body.category.length < 2) return { ok: false, message: "Enter a category, for example Microcontrollers." };
  if (!Number.isInteger(body.totalQuantity) || body.totalQuantity < 0) return { ok: false, message: "Total units must be a whole number, 0 or more." };
  const r = await callApi("/resources", "POST", body);
  if (!r.ok) return { ok: false, message: r.message || "The equipment could not be added." };
  revalidatePath("/staff/equipment");
  return { ok: true, message: `${body.name} added to the catalogue.` };
}

export async function updateEquipment(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const id = Number(formData.get("id"));
  const body = equipmentBody(formData);
  if (!Number.isInteger(id)) return { ok: false, message: "Invalid request." };
  if (!Number.isInteger(body.totalQuantity) || body.totalQuantity < 0) return { ok: false, message: "Total units must be a whole number, 0 or more." };
  const r = await callApi(`/resources/${id}`, "PATCH", body);
  if (!r.ok) return { ok: false, message: r.message || "The equipment could not be saved." };
  revalidatePath("/staff/equipment");
  revalidatePath(`/resources/${id}`); // on-demand ISR revalidation of the public detail page
  return { ok: true, message: `${body.name} saved.` };
}

export async function deleteEquipment(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return { ok: false, message: "Invalid request." };
  const r = await callApi(`/resources/${id}`, "DELETE");
  if (!r.ok) return { ok: false, message: r.message || "The equipment could not be removed." };
  revalidatePath("/staff/equipment");
  revalidatePath(`/resources/${id}`);
  return { ok: true, message: "Equipment removed from the catalogue." };
}
