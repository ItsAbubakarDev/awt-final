import "server-only";
import type { Paginated, Resource } from "./types";

/** Server-only: the API base URL comes from an environment variable (set in Vercel, never committed). */
export function apiBase(): string {
  const url = process.env.API_BASE_URL;
  if (!url) throw new Error("API_BASE_URL is not set");
  return url.replace(/\/$/, "");
}

export class ApiError extends Error {
  constructor(public status: number, message: string, public body?: unknown) {
    super(message);
  }
}

type FetchOptions = RequestInit & { next?: { revalidate?: number | false; tags?: string[] } };

/** fetch() against the booking API. Throws ApiError with the API's own message on non-2xx. */
export async function apiFetch<T>(path: string, init: FetchOptions = {}): Promise<T> {
  const res = await fetch(`${apiBase()}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, body?.error?.message ?? `API responded ${res.status}`, body);
  return body as T;
}

export const RESOURCE_PAGE_SIZE = 6;

/** SSR use: never cached. */
export function listResources(q: string, page: number) {
  const params = new URLSearchParams({ page: String(page), limit: String(RESOURCE_PAGE_SIZE) });
  if (q) params.set("q", q);
  return apiFetch<Paginated<Resource>>(`/resources?${params}`, { cache: "no-store" });
}

/** ISR use: cached and revalidated in the background every 60 s. Returns null on 404. */
export async function getResource(id: string): Promise<Resource | null> {
  if (!/^\d+$/.test(id)) return null;
  try {
    const { data } = await apiFetch<{ data: Resource }>(`/resources/${id}`, { next: { revalidate: 60 } });
    return data;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}
