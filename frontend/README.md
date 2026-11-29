# LAZARUS frontend

```bash
npm install
npm run dev        # http://localhost:5173  (use localhost, not 127.0.0.1: the passkey RP ID is "localhost")
npm run build      # type check + production build
npm test           # vitest: format, taint, ML-DSA-87 interop with @qorechain/sdk
npm run slop       # copy check (banned filler words, emoji, TODOs)
npm run contract   # API contract check: needs services/api running
```

The app pages talk only to the backend API (`services/api`, backend Phases 30–31) at
`NEXT_PUBLIC_LZ_API` (default `http://localhost:7300`). Until the API runs, every page shows
"API offline" or an empty state. No page shows numbers that did not come from the API.

## Two halves, one look

| Route group | URLs | Root layout | Styles |
| --- | --- | --- | --- |
| `app/(site)` | `/` | landing chrome: top nav, bottom nav dock, footer | `styles/*.css` (the landing stylesheets) |
| `app/(app)` | `/live`, `/agents`, `/agents/new`, `/agents/[id]` (+ `/memory`, `/timeline`), `/owner`, `/rollup`, `/watchtower`, `/evidence` | app shell: header, glass dock with Voice, footer | `app/(app)/globals.css` |

Each group has its own root layout, so the two stylesheets never load together. Moving between
them (for example the landing's "Open app" button to `/live`) is a full page load.
`app/global-not-found.tsx` (enabled by `experimental.globalNotFound`) is the 404 for URLs that
match neither group.

`app/(app)/globals.css` is the design system from `LAZARUS-Frontend.md` §0.5 with its tokens set
to the landing page's values: page `#060a08`, panels `#050607` / `#141c18`, hairline
`rgba(170,200,185,.13)`, text paper/sage/slate, orange `#ff5a1f`, green `#3ee08a`, cyan
`#2fd6ff`, the landing's Space Grotesk font files and its 8 px dot field.

## Layout

| Path | What it is |
| --- | --- |
| `app/(app)/**` | the app pages (spec phases F5–F17); the spec's `/` Live page is at `/live` |
| `components/ui`, `shell`, `agent`, `approval`, `memory`, `feed`, `voice`, `rollup` | app components |
| `hooks/`, `lib/*.ts` | config, polling, SSE events, owner passkey + ML-DSA-87 key, API client, formatting |
| `test/` | vitest |
| `scripts/check.mjs`, `slop-check.mjs`, `contract.mjs` | spec check runners |
| `components/sections`, `components/layout`, `components/client.ts` | landing page sections and chrome |
| `lib/turbopack/**` | runtime and minified client modules the landing's interactive pieces run on |
| `public/images/lazarus` | landing wordmarks, diagrams and avatars |

Do not run `npm run generate`: it rebuilds the landing components from `source/` (the original
scraped input) and would overwrite the LAZARUS content.
