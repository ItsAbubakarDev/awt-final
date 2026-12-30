"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import BookingForm, { type ApiProblem } from "./BookingForm";
import BookingList from "./BookingList";
import { useToast } from "@/components/Toaster";
import type { Booking, NewBooking, Paginated, Resource } from "@/lib/types";

class RequestError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json" } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new RequestError(res.status, body?.error?.message ?? `Request failed with ${res.status}`);
  return body as T;
}

const BOOKINGS_KEY = ["bookings", "mine"] as const;
const TABS = [
  { id: "active", label: "Active", match: (b: Booking) => b.status === "pending" || b.status === "confirmed" },
  { id: "history", label: "History", match: (b: Booking) => b.status === "completed" || b.status === "cancelled" },
  { id: "all", label: "All", match: () => true },
] as const;

export default function Dashboard() {
  const { data: session, status: sessionStatus } = useSession();
  const preselected = useSearchParams().get("equipment") ?? "";
  const qc = useQueryClient();
  const toast = useToast();
  const [apiError, setApiError] = useState<ApiProblem | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("active");
  const isStudent = session?.user.role === "student";

  const bookings = useQuery({
    queryKey: BOOKINGS_KEY,
    queryFn: () => request<{ data: Booking[] }>("/api/bookings").then((r) => r.data),
    enabled: isStudent,
  });

  const resources = useQuery({
    queryKey: ["resources", "all"],
    queryFn: () => request<Paginated<Resource>>("/api/resources?limit=100").then((r) => r.data),
    enabled: isStudent,
  });

  const createBooking = useMutation({
    mutationFn: (values: NewBooking) =>
      request<{ data: Booking }>("/api/bookings", { method: "POST", body: JSON.stringify(values) }).then((r) => r.data),

    // Optimistic update: show the new loan immediately...
    onMutate: async (values) => {
      setApiError(null);
      setTab("active");
      await qc.cancelQueries({ queryKey: BOOKINGS_KEY });
      const previous = qc.getQueryData<Booking[]>(BOOKINGS_KEY);
      const temp: Booking = {
        id: -Date.now(),
        equipmentId: values.equipmentId,
        equipmentName: resources.data?.find((r) => r.id === values.equipmentId)?.name ?? "Equipment",
        quantity: values.quantity,
        purpose: values.purpose,
        dueDate: values.dueDate ?? null,
        status: "pending",
        createdAt: new Date().toISOString(),
        optimistic: true,
      };
      qc.setQueryData<Booking[]>(BOOKINGS_KEY, (old = []) => [temp, ...old]);
      return { previous, tempId: temp.id };
    },
    // ...roll it back if the API says no (409 not enough units, 422 invalid, ...)
    onError: (err, _values, ctx) => {
      qc.setQueryData(BOOKINGS_KEY, ctx?.previous);
      setApiError(err instanceof RequestError ? { status: err.status, message: err.message } : { status: 0, message: String(err) });
    },
    onSuccess: (saved, _values, ctx) => {
      qc.setQueryData<Booking[]>(BOOKINGS_KEY, (old = []) => old.map((b) => (b.id === ctx?.tempId ? saved : b)));
      setFormKey((k) => k + 1);
      toast(`Loan requested: ${saved.quantity} × ${saved.equipmentName}`);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: BOOKINGS_KEY });
      qc.invalidateQueries({ queryKey: ["resources"] });
    },
  });

  const cancelBooking = useMutation({
    mutationFn: (b: Booking) => request<{ data: Booking }>(`/api/bookings/${b.id}/cancel`, { method: "PATCH" }).then((r) => r.data),
    onMutate: async (b) => {
      await qc.cancelQueries({ queryKey: BOOKINGS_KEY });
      const previous = qc.getQueryData<Booking[]>(BOOKINGS_KEY);
      qc.setQueryData<Booking[]>(BOOKINGS_KEY, (old = []) => old.map((x) => (x.id === b.id ? { ...x, status: "cancelled" } : x)));
      return { previous };
    },
    onError: (err, _b, ctx) => {
      qc.setQueryData(BOOKINGS_KEY, ctx?.previous);
      toast(err instanceof Error ? err.message : "The loan could not be cancelled", "error");
    },
    onSuccess: (saved) => toast(`Loan #${saved.id} cancelled. The units are back on the shelf.`),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: BOOKINGS_KEY });
      qc.invalidateQueries({ queryKey: ["resources"] });
    },
  });

  if (sessionStatus === "loading") return <p className="text-muted">Loading your account…</p>;
  if (!isStudent) {
    return (
      <div className="rounded-lg border border-line bg-surface p-6">
        <p className="font-medium">Loans are requested from student accounts.</p>
        <p className="mt-1 text-muted">As lab staff, you confirm and close loans on the loan requests page.</p>
        <Link href="/staff" className="mt-4 inline-block rounded bg-ink px-4 py-2 font-medium text-white">Open loan requests</Link>
      </div>
    );
  }

  const all = bookings.data ?? [];
  const active = all.filter(TABS[0].match);
  const unitsOut = active.reduce((n, b) => n + b.quantity, 0);
  const returned = all.filter((b) => b.status === "completed").length;
  const shown = all.filter(TABS.find((t) => t.id === tab)!.match);
  const handleCancel = (b: Booking) => {
    if (window.confirm(`Cancel loan #${b.id} (${b.quantity} × ${b.equipmentName})?`)) cancelBooking.mutate(b);
  };

  return (
    <div className="space-y-8">
      <dl className="grid grid-cols-3 divide-x divide-line rounded-lg border border-line bg-surface" aria-label="Loan summary">
        {[
          ["Active loans", active.length],
          ["Units with you", unitsOut],
          ["Returned", returned],
        ].map(([label, value]) => (
          <div key={label} className="px-5 py-4">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="mt-1 font-mono text-2xl font-medium">{bookings.isLoading ? "–" : value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <section aria-labelledby="loans-title" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="loans-title" className="text-lg font-semibold">Your loans</h2>
            <div role="tablist" aria-label="Filter loans" className="flex rounded border border-line bg-surface p-0.5 text-sm">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`rounded-sm px-3 py-1.5 font-medium ${tab === t.id ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
                >
                  {t.label} <span className="font-mono">{all.filter(t.match).length}</span>
                </button>
              ))}
            </div>
          </div>
          {bookings.isLoading ? (
            <div className="space-y-2" aria-busy="true" aria-label="Loading loans">
              {[0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-lg bg-line/60" />)}
            </div>
          ) : bookings.isError ? (
            <div role="alert" className="rounded-lg border border-danger/40 bg-danger-soft p-5 text-sm text-danger">
              <p className="font-semibold">Your loans could not be loaded.</p>
              <p className="mt-0.5">{bookings.error.message}</p>
              <button onClick={() => bookings.refetch()} className="mt-3 rounded border border-danger px-3 py-1.5 font-medium">Try again</button>
            </div>
          ) : (
            <BookingList
              bookings={shown}
              onCancel={handleCancel}
              cancellingId={cancelBooking.isPending ? cancelBooking.variables?.id : null}
              emptyText={tab === "active" ? "No active loans. Request equipment with the form." : "Nothing here yet."}
            />
          )}
        </section>

        <aside>
          {resources.isError ? (
            <p role="alert" className="rounded-lg border border-danger/40 bg-danger-soft p-5 text-sm text-danger">
              The equipment list could not be loaded: {resources.error.message}
            </p>
          ) : (
            <BookingForm
              key={`${resources.data ? "ready" : "loading"}-${formKey}`}
              resources={resources.data ?? []}
              defaultEquipmentId={formKey === 0 ? preselected : ""}
              onSubmit={(v) => createBooking.mutate(v)}
              pending={createBooking.isPending}
              apiError={apiError}
            />
          )}
        </aside>
      </div>
    </div>
  );
}
