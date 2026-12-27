"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import BookingForm, { type ApiProblem } from "./BookingForm";
import BookingList from "./BookingList";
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

export default function Dashboard() {
  const { data: session, status: sessionStatus } = useSession();
  const preselected = useSearchParams().get("equipment") ?? "";
  const qc = useQueryClient();
  const [apiError, setApiError] = useState<ApiProblem | null>(null);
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
      await qc.cancelQueries({ queryKey: BOOKINGS_KEY });
      const previous = qc.getQueryData<Booking[]>(BOOKINGS_KEY);
      const temp: Booking = {
        id: -Date.now(),
        equipmentId: values.equipmentId,
        equipmentName: resources.data?.find((r) => r.id === values.equipmentId)?.name ?? "Equipment",
        quantity: values.quantity,
        purpose: values.purpose,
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
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: BOOKINGS_KEY });
      qc.invalidateQueries({ queryKey: ["resources"] });
    },
  });

  if (sessionStatus === "loading") return <p className="text-ink/60">Loading your session…</p>;
  if (!isStudent) {
    return (
      <p className="rounded-xl border border-ink/10 bg-white p-6">
        Loans are requested by student accounts. Staff manage all loans on the <a href="/staff" className="text-accent underline">staff page</a>.
      </p>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Your loans</h2>
          {bookings.isFetching && !bookings.isLoading && <span className="text-xs text-ink/50">Refreshing…</span>}
        </div>
        {bookings.isLoading ? (
          <div className="space-y-2" aria-busy="true" aria-label="Loading loans">
            {[0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-ink/5" />)}
          </div>
        ) : bookings.isError ? (
          <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-5 text-sm text-red-800">
            <p className="font-semibold">Could not load your loans.</p>
            <p>{bookings.error.message}</p>
            <button onClick={() => bookings.refetch()} className="mt-2 underline">Try again</button>
          </div>
        ) : (
          <BookingList bookings={bookings.data ?? []} />
        )}
      </section>

      <aside>
        {resources.isError ? (
          <p role="alert" className="text-sm text-red-700">Could not load equipment: {resources.error.message}</p>
        ) : (
          <BookingForm
            key={resources.data ? "ready" : "loading"}
            resources={resources.data ?? []}
            defaultEquipmentId={preselected}
            onSubmit={(v) => createBooking.mutate(v)}
            pending={createBooking.isPending}
            apiError={apiError}
          />
        )}
      </aside>
    </div>
  );
}
