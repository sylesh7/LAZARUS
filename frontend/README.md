# Next.js conversion of the scraped homepage

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build (passes)
```

## Layout

| Path | What it is |
| --- | --- |
| `app/layout.tsx` | `<html>`/`<body>`, providers, header, bottom nav, footer, metadata, CSS imports |
| `app/page.tsx` | Homepage: the 8 sections in their original order |
| `app/not-found.tsx` | The site's 404 page (it came along in the payload) |
| `components/sections/*` | `HeroSection`, `TimelineSection`, `ProductsShipped`, `Services`, `CaseStudies`, `Strategy`, `Initiative`, `CtaEnding` |
| `components/layout/*` | `Header`, `BottomNavigation`, `FooterEdge`, `Footer` |
| `components/client.ts` | The original interactive components (Hero, Timeline, DarkEdge, LedMatrix, …) |
| `lib/turbopack/runtime.js` | Small port of the Turbopack module runtime that runs those components |
| `lib/turbopack/externals.js` | Points their `react`/`next` imports at this app's own copies |
| `lib/turbopack/modules/*` | The original client modules (minified), one file per module |
| `styles/*.css` | The original 4 stylesheets (+ the lead-form dialog CSS), unchanged except font URLs |
| `public/images`, `public/fonts` | Images and Space Grotesk font files |
| `scripts/generate.mjs` | Rebuilds `app/`, `components/`, `lib/turbopack/modules` from `source/` |
| `source/` | The scraped inputs: RSC payload (`inline_scripts.js`) and JS chunks |

## How it was converted

- **Markup** comes from the page's React Server Components payload. That is the exact tree the
  server rendered, including the props each interactive component received. It is written out
  as readable JSX. Rendered text matches the scraped `index.html` exactly.
- **Interactive pieces** (canvas tunnel, LED matrices, dot-edge canvases, sticky steps,
  counters, nav dock, …) are the site's original client modules. They run unchanged through
  `lib/turbopack/runtime.js`, so their behaviour matches the original. They are still minified.
  Rewriting them by hand is possible, but only one component at a time.
