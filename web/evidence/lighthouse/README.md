# Lighthouse reports (live site)

Lighthouse 13.9 run against https://awt-final-xi.vercel.app on 31 Dec 2026, in Lighthouse's default mobile
mode (simulated Moto G Power, slow 4G) and desktop mode. Open any `.report.html` file in a browser for the full report.

| Page | Mode | Performance | Accessibility | Best practices | SEO | Agentic browsing |
|---|---|---|---|---|---|---|
| `/` | mobile | 100 | 100 | 100 | 100 | 2/2 |
| `/` | desktop | 100 | 100 | 100 | 100 | 2/2 |
| `/resources` | mobile | 100 | 100 | 100 | 100 | 2/2 |
| `/resources` | desktop | 100 | 100 | 100 | 100 | 2/2 |
| `/resources/1` | mobile | 100 | 100 | 100 | 100 | 2/2 |
| `/resources/1` | desktop | 100 | 100 | 100 | 100 | 2/2 |
| `/login` | mobile | 100 | 100 | 100 | 100 | 2/2 |
| `/login` | desktop | 100 | 100 | 100 | 100 | 2/2 |
| `/register` | mobile | 100 | 100 | 100 | 100 | 2/2 |
| `/register` | desktop | 100 | 100 | 100 | 100 | 2/2 |

What got the scores there:

- **Performance**: static or ISR HTML for most pages, IBM Plex loaded through `next/font` (self-hosted, no layout
  shift), almost no client JavaScript on public pages, Vercel functions in Singapore next to the API, and no
  streaming skeleton on `/resources` (it made the content a late paint).
- **Accessibility**: AA colour contrast on every text colour, labelled form fields with linked error messages,
  skip link, visible focus ring, `aria-current` on navigation, unit grids described for screen readers.
- **Best practices**: HTTPS with HSTS, security headers, no console errors.
- **SEO**: unique title, description and canonical URL on every page, `robots.txt`, `sitemap.xml` with every
  equipment page, Open Graph image, JSON-LD on equipment pages, crawlable links.

The `metrics-*-mobile.png` images show the performance detail (FCP, LCP, TBT, CLS, Speed Index) for the mobile runs.
