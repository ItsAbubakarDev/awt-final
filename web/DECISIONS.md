# Rendering decisions

Muhammad Abubakar · FA23-BCS-054 · Variant 0 (A = Lab equipment, B = Loan, 409 = not enough units left)

All pages are Server Components by default. Client Components are used only where the browser is needed
(session-aware navbar menu, login form, the dashboard with TanStack Query, the error boundary).

| Page | Strategy | Reason |
|---|---|---|
| `/` | **SSG** (`export const dynamic = "force-static"`) | Fixed marketing text and links with no data and no per-request input. Rendering it once at build time gives the fastest load from the CDN and costs nothing per visit. |
| `/resources` | **SSR**, dynamic, not cached (`dynamic = "force-dynamic"` + `fetch(..., { cache: "no-store" })`) | The output depends on `?q=` and `?page=`, and availability changes after every loan. Rendering per request means search results and unit counts are always current, and the search still works as a plain GET form. |
| `/resources/[id]` | **ISR** (`export const revalidate = 60`, `generateStaticParams` for the first 20 items) | A detail page is read far more often than it changes. Serving static HTML and regenerating it in the background at most every 60 s keeps it fast and cheap, while the available count is never more than a minute old. Unknown ids call `notFound()`, which shows the custom 404 page (`app/resources/[id]/not-found.tsx`). |
| `/dashboard` | **Client Component** (static shell + `Dashboard` client component using TanStack Query) | The data is private to the logged-in student and changes after every action. It needs loading and error states, an optimistic update with rollback, and the 409 message next to the form, all of which happen in the browser. The proxy redirects anonymous users to `/login` before the page loads. |
| `/staff` | **SSR**, dynamic, not cached (`dynamic = "force-dynamic"`) | Staff data is private and per-request. The page verifies the staff role again on the server (defence in depth, not only in the proxy) and reads all loans with the staff member's token. |
| `/login`, `/forbidden` | **SSG** (static shell; login form is a Client Component) | No data. The login form calls `signIn()` in the browser. |

## Other decisions

- **Next.js 16 `proxy.ts`**: Next.js 16 renamed `middleware.ts` to `proxy.ts` (same feature; it always runs on Node.js, which also lets pino log there). It sets the correlation ID and performs the optimistic auth checks for `/dashboard` and `/staff`.
- **Cache Components off**: `cacheComponents` is disabled in `next.config.ts` because the classic `dynamic` / `revalidate` segment configs make each page's strategy explicit, as the brief asks.
- **Backend for frontend**: the browser never calls the booking API directly. Route Handlers (`/api/bookings`, `/api/staff/bookings`) read the API token from the encrypted NextAuth cookie and forward the request. The API base URL (`API_BASE_URL`) and the token never reach the browser; the browser session holds only the name and role.
- **Role checked twice**: `proxy.ts` (optimistic redirect) and again in `app/staff/page.tsx`, `app/api/staff/bookings/route.ts` and the `updateStatus` Server Action.
