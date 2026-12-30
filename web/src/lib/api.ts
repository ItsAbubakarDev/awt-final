import "server-only";
import type { Category, Paginated, Resource } from "./types";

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

export const RESOURCE_PAGE_SIZE = 9;

export interface ResourceQuery {
  q?: string;
  page?: number;
  category?: string;
  available?: boolean;
}

/** SSR use: never cached. */
export function listResources({ q, page = 1, category, available }: ResourceQuery) {
  const params = new URLSearchParams({ page: String(page), limit: String(RESOURCE_PAGE_SIZE) });
  if (q) params.set("q", q);
  if (category) params.set("category", category);
  if (available) params.set("available", "true");
  return apiFetch<Paginated<Resource>>(`/resources?${params}`, { cache: "no-store" });
}

export function listCategories(init: FetchOptions = { cache: "no-store" }) {
  return apiFetch<{ data: Category[] }>("/resources/categories", init).then((r) => r.data);
}

/** The whole catalogue (it is small). Used at build time (SSG/ISR pages) and by the sitemap. */
export function listAllResources(init: FetchOptions) {
  return apiFetch<Paginated<Resource>>("/resources?limit=100", init).then((r) => r.data);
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

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
