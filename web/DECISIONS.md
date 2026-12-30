# Rendering decisions

Muhammad Abubakar, FA23-BCS-054. Variant 0: A = lab equipment, B = loan, 409 = not enough units left.

All pages are Server Components by default. Client Components are used only where the browser is needed:
the session-aware header, the log-in and sign-up forms, the student dashboard (TanStack Query), the staff
action buttons and inventory forms (`useActionState`), toasts and the error boundary.

| Page | Strategy | Reason |
|---|---|---|
| `/` | **SSG** (`dynamic = "force-static"`, catalogue fetched once with `cache: "force-cache"`) | The landing page is the same for everyone. It is built once and served from the CDN. The stock board and lab list are a build-time snapshot, which is fine for a landing page; the live numbers are one click away. If the API is down during the build, the page still builds without the board. |
| `/resources` | **SSR**, dynamic and not cached (`dynamic = "force-dynamic"` + `cache: "no-store"`) | The result depends on `?q=`, `?category=`, `?available=` and `?page=`, and availability changes with every loan. Rendering per request keeps search results and unit counts current, and the search and filters work as plain links and GET forms without client JavaScript. |
| `/resources/[id]` | **ISR** (`revalidate = 60`, `generateStaticParams` pre-renders the whole catalogue) | A detail page is read far more often than it changes. Static HTML regenerated in the background at most every 60 s is fast and cheap, and the stock is never more than a minute old. When staff edit an item, the Server Action also calls `revalidatePath("/resources/<id>")` (on-demand ISR), so the change shows at once. Unknown ids call `notFound()`, which renders the custom 404 page. |
| `/dashboard` | **Client Component** (static shell + `Dashboard` using TanStack Query) | The data is private to the logged-in student and changes after every action. Loading and error states, optimistic create and cancel with rollback, and the 409 message next to the form all happen in the browser. The proxy redirects anonymous users to `/login` first. |
| `/staff` | **SSR**, dynamic and not cached | Staff data is private and per-request. The page checks the staff role again on the server (not only in the proxy) and reads all loans with the staff member's API token. |
| `/staff/equipment` | **SSR**, dynamic and not cached | Inventory management must show live stock. Same server-side role check. Add, edit and remove are Server Actions that re-check the role. |
| `/login`, `/register` | **SSG** (static shell + Client Component form) | No data. The forms post to NextAuth and to the `/api/register` Route Handler from the browser. |
| `/sitemap.xml` | **ISR** (`revalidate = 3600`) | Lists every equipment page for search engines; regenerated hourly. |

## Other decisions

- **Next.js 16 `proxy.ts`**: Next.js 16 renamed `middleware.ts` to `proxy.ts` (same feature; it always runs on Node.js, so pino can log there). It sets the correlation ID and performs the optimistic auth checks for `/dashboard` and `/staff/*`.
- **Cache Components off**: `cacheComponents` is disabled in `next.config.ts` because the classic `dynamic` / `revalidate` segment configs make each page's strategy explicit, as the brief asks.
- **Backend for frontend**: the browser never calls the booking API directly. Route Handlers (`/api/bookings`, `/api/bookings/[id]/cancel`, `/api/register`, `/api/staff/bookings`) and Server Actions read the API token from the encrypted NextAuth cookie and forward the request. The API base URL (`API_BASE_URL`) and the token never reach the browser; the browser session holds only the name and role. `/api/register` returns the new user without the API token; the browser then signs in through NextAuth.
- **Role checked twice**: `proxy.ts` (optimistic redirect), then again in `app/staff/page.tsx`, `app/staff/equipment/page.tsx`, `app/api/staff/bookings/route.ts` and every Server Action in `app/staff/actions.ts`.
- **Function region**: `vercel.json` runs the functions in Singapore (`sin1`), next to the API on AWS EC2 (`ap-southeast-1`). That cuts each API call from about 450 ms to a few milliseconds.
- **No streaming skeleton on `/resources`**: the page renders in about 50 ms, and a `loading.tsx` boundary made the content count as a late paint (LCP 2.7 s instead of 0.7 s on Lighthouse mobile), so it was removed.
- **Security headers** (`next.config.ts`): HSTS, `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, and no `X-Powered-By`. Test credentials are not shown anywhere in the UI.
