# LAZARUS — Frontend Build Doc (page by page)

**What this is:** the complete frontend for LAZARUS. It is a Next.js app that talks only to the backend API (`services/api`, backend doc Phases 30–32). It shows the live agent, lets the owner approve actions with Touch ID plus a quantum-safe ML-DSA-87 signature, and shows every on-chain proof.

**How to use it:** build it phase by phase, F0 → F18. Every phase ends with **checks**. `npm run check -- N` re-runs the automated checks for phases 0..N, so phase 7 done means 0–7 are tested again. Each page phase also has a short manual checklist to do in the browser.

**Backend you need running** (from the backend doc): `pnpm api` (port 7300), hosts, operator, content, watchtower. If a page shows "API offline", the API is not running. That is not a frontend bug.

---

## 0.1 Ground rules (read once)

1. **Every number on screen comes from the API.** No hardcoded balances, counts, timings or "example" data. If the API has no value, show an empty state that says what is missing.
2. **No filler copy.** No marketing adjectives, no emoji, no "AI-powered". Sentences state facts: *"HOST_B stopped renewing its lease at block 10,250,331."* `npm run slop` enforces a banned-word list (F2).
3. **One colour, one meaning.** Orange (`--signal`) = the one main action on a screen. Green = alive / verified. Cyan = in progress / chain data. Amber = lease expired / pending. Red = slashed / rejected / removed.
4. **Hashes, heights and addresses are always mono** and always link to the explorer when they are transactions.
5. **The browser holds no secret.** The owner's ML-DSA-87 key is re-derived from the passkey (WebAuthn PRF) for each approval and wiped right after signing. Nothing secret goes into `localStorage`.
6. **Voice can never act.** It answers, or it opens the normal Touch ID approval.
7. **About the zip you sent:** it is a scraped copy of another company's site (Bonanza Studios): their minified code, their client logos, testimonials and team photos. Do **not** ship any of it. We keep only the *look*: dark ink surfaces, Space Grotesk, a mono face for chain data, hairline panels, a dot grid, an orange signal accent and a glass bottom dock. It is rewritten from scratch in §0.5. Delete the old `frontend/` contents in F1.

---

## 0.2 Stack (pinned; these exact versions were installed and built together)

| Package | Version | Why |
|---|---|---|
| `next` | 16.4.6 | App Router, Turbopack build |
| `react`, `react-dom` | 19.3.1 | |
| `typescript` | 5.9.3 | stay on 5.x (TS 7 is not tested with this setup) |
| `@types/react` / `@types/react-dom` / `@types/node` | 19.3.3 / 19.3.0 / 22.20.7 | |
| `@simplewebauthn/browser` | 14.0.0 | passkey ceremonies (server side is 14.1.0) |
| `@qorechain/pqc` | 0.2.3 | ML-DSA-87 in the browser (31 KB). Byte-identical to `@qorechain/sdk`'s `generatePqcKeypair(seed)` / `pqcSign` (checked: same public key, same signature) |
| `viem` | 2.21.54 | keccak256, hex utils (same version as backend) |
| `@fontsource-variable/space-grotesk` | 5.3.0 | UI font, bundled (no Google fetch at build) |
| `@fontsource-variable/jetbrains-mono` | 5.3.0 | mono font for hashes/heights |
| `vitest` | 2.1.8 (dev) | unit tests for `lib/` |
| `@qorechain/sdk` | 0.14.0 (**dev only**) | interop test: browser signature verifies with the SDK the backend uses |

No UI kit, no Tailwind, no state library, no chart library. One CSS file (§0.5) and small components.

---

## 0.3 Page map

| Route | Page | Main API calls | Phase |
|---|---|---|---|
| `/` | **Live**: the agent, its lease, the Kill button, the host strip, the live event feed | `GET /v1/agents`, `GET /v1/agents/:id`, `GET /v1/metrics`, SSE `/v1/events`, `POST /v1/demo/kill` | F5 |
| `/agents` | **Agents**: every agent and who owns it | `GET /v1/agents` | F6 |
| `/agents/[id]` | **Agent**: hosts, lease, wallet, checkpoints, resurrections, owner controls | `GET /v1/agents/:id`, actions | F7, F9 |
| `/owner` | **Owner setup**: passkey and owner key | `POST /v1/owner/register/*` | F8 |
| `/agents/new` | **New agent**: task, pages, profile, deposit | `GET /v1/catalog`, `POST /v1/agents/prepare` | F10 |
| `/agents/[id]/memory` | **Memory**: provenance graph, Surgical Rewind, Forget | `GET /v1/agents/:id/memory`, actions | F11 |
| `/agents/[id]/timeline` | **Timeline**: every inbox post for the agent | `GET /v1/agents/:id/timeline` | F12 |
| `/rollup` | **Rollup**: batches, settlement receipts, verify a receipt | `GET /v1/batches`, `GET /v1/receipts/:i`, `POST /v1/receipts/verify` | F13 |
| `/watchtower` | **Watchtower**: proven fraud and slashed clones | `GET /v1/evidence`, `GET /v1/batches` | F14 |
| `/evidence` | **Evidence**: every transaction behind every claim | `GET /v1/evidence` | F15 |
| (dock) | **Voice**: ask, hear, approve | `POST /v1/voice/intent` | F16 |
| `*` | 404 | — | F17 |

## 0.4 Phase map

| Phase | What | Checks added |
|---|---|---|
| F0 | Backend alignment patch (6 small API additions the UI needs) | `curl` checks |
| F1 | Scaffold: package, config, scripts | build |
| F2 | Design system CSS, UI primitives, slop check | slop |
| F3 | Shell: header, dock, footer, providers | build + manual |
| F4 | Data layer: types, API client, polling, SSE, format, unit tests, contract check | unit + contract |
| F5 | Page `/` Live | contract + manual |
| F6 | Page `/agents` | manual |
| F7 | Page `/agents/[id]` read-only | contract + manual |
| F8 | Owner identity (PRF → ML-DSA-87) + page `/owner` | unit (interop) + manual |
| F9 | Approval dialog + owner controls (pause, resume, withdraw, retire) | manual |
| F10 | Page `/agents/new` | contract + manual |
| F11 | Page `/agents/[id]/memory` (graph, rewind, forget) | unit (taint) + contract + manual |
| F12 | Page `/agents/[id]/timeline` | manual |
| F13 | Page `/rollup` | contract + manual |
| F14 | Page `/watchtower` | manual |
| F15 | Page `/evidence` | manual |
| F16 | Voice (command, narration) | contract + manual |
| F17 | 404, error boundary, responsive and accessibility pass | slop + build |
| F18 | Deploy (HTTPS, RP ID) and recording run | full `check 18` |

---

## 0.5 Design system

### Principles
- **Surfaces:** near-black page with a faint 24 px dot grid. Panels are one step lighter, with 1 px hairlines and 20 px radius. No drop shadows except the dock and dialogs.
- **Type:** Space Grotesk 400/500 for everything. JetBrains Mono for hashes, heights, sequence numbers and big counters (`.led`). Headings tight (−0.02em). Labels uppercase 12 px with wide tracking.
- **Layout:** fixed 64 px header, centred 1200 px column, a **glass pill dock at the bottom** for navigation (it also holds the Voice button). Content never hides under the dock: there is bottom padding.
- **Motion:** only to show a real event: the heartbeat dot pulses when a heartbeat event arrives; the lease bar shrinks as blocks pass. Nothing animates on its own. `prefers-reduced-motion` turns it off.

### Tokens and every class: `app/globals.css` (complete file)

Paste exactly. Every component below uses only these classes.

```css
/* LAZARUS design system. One file, no framework. Dark only. */

:root {
  /* surfaces */
  --bg: #060708;
  --bg-raised: #0b0e10;
  --panel: #0f1315;
  --panel-2: #141a1d;
  --line: rgba(176, 204, 190, 0.12);
  --line-strong: rgba(176, 204, 190, 0.24);
  --dot: rgba(238, 241, 237, 0.07);

  /* text */
  --text: #eef1ed;
  --text-2: #a4aea8;
  --text-3: #66706b;

  /* signals: each colour means one thing everywhere */
  --signal: #ff6a2b; /* the one action on a screen; the kill button */
  --signal-ink: #1c0b03;
  --ok: #43d98c; /* alive, verified, finalized */
  --info: #38c8f0; /* in progress, chain data */
  --warn: #ffb020; /* lease expired, pending, challenged */
  --bad: #ff4d4f; /* slashed, rejected, failed, removed */

  /* type */
  --font: "Space Grotesk Variable", system-ui, -apple-system, "Segoe UI", sans-serif;
  --mono: "JetBrains Mono Variable", ui-monospace, SFMono-Regular, Menlo, monospace;
  --fs-xs: 12px;
  --fs-s: 14px;
  --fs-m: 16px;
  --fs-l: 18px;
  --fs-h3: 22px;
  --fs-h2: 32px;
  --fs-h1: 48px;
  --fs-led: 64px;

  /* space (4px grid) */
  --s1: 4px;
  --s2: 8px;
  --s3: 12px;
  --s4: 16px;
  --s5: 24px;
  --s6: 32px;
  --s7: 48px;
  --s8: 64px;
  --s9: 96px;

  --r-s: 8px;
  --r-m: 12px;
  --r-l: 20px;
  --r-pill: 999px;

  --page-w: 1200px;
  --header-h: 64px;
  --dock-h: 64px;
  --ease: cubic-bezier(0.2, 0.7, 0.2, 1);
}

@media (max-width: 720px) {
  :root {
    --fs-h1: 32px;
    --fs-h2: 24px;
    --fs-led: 44px;
  }
}

* {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font-family: var(--font);
  font-size: var(--fs-m);
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

body {
  min-height: 100vh;
  background-image: radial-gradient(var(--dot) 1px, transparent 1px);
  background-size: 24px 24px;
  background-attachment: fixed;
}

a {
  color: inherit;
  text-decoration: none;
}
a:hover {
  color: var(--text);
}

h1,
h2,
h3,
h4 {
  margin: 0;
  font-weight: 500;
  letter-spacing: -0.02em;
  line-height: 1.15;
}
h1 {
  font-size: var(--fs-h1);
}
h2 {
  font-size: var(--fs-h2);
}
h3 {
  font-size: var(--fs-h3);
}
h4 {
  font-size: var(--fs-l);
}
p {
  margin: 0;
}

:focus-visible {
  outline: 2px solid var(--info);
  outline-offset: 2px;
}

::selection {
  background: rgba(255, 106, 43, 0.35);
}

/* ---------- layout ---------- */

.page {
  width: 100%;
  max-width: var(--page-w);
  margin: 0 auto;
  padding: calc(var(--header-h) + var(--s6)) var(--s5) calc(var(--dock-h) + var(--s9));
  display: flex;
  flex-direction: column;
  gap: var(--s6);
}

.page-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--s4);
}
.page-head .lede {
  color: var(--text-2);
  max-width: 640px;
  margin-top: var(--s2);
}

.grid {
  display: grid;
  gap: var(--s4);
}
.grid-2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.grid-3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.grid-4 {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.grid-6 {
  grid-template-columns: repeat(6, minmax(0, 1fr));
}
@media (max-width: 960px) {
  .grid-4,
  .grid-6 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .grid-3 {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 720px) {
  .grid-2 {
    grid-template-columns: 1fr;
  }
}

.row {
  display: flex;
  align-items: center;
  gap: var(--s3);
  flex-wrap: wrap;
}
.row-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--s3);
  flex-wrap: wrap;
}
.stack {
  display: flex;
  flex-direction: column;
  gap: var(--s3);
}
.stack-l {
  display: flex;
  flex-direction: column;
  gap: var(--s5);
}
.muted {
  color: var(--text-2);
}
.dim {
  color: var(--text-3);
}
.mono {
  font-family: var(--mono);
  font-size: 0.92em;
  letter-spacing: -0.01em;
}
.small {
  font-size: var(--fs-s);
}
.xs {
  font-size: var(--fs-xs);
}
.label {
  font-size: var(--fs-xs);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-3);
}

/* ---------- header / dock / footer ---------- */

.header {
  position: fixed;
  inset: 0 0 auto 0;
  height: var(--header-h);
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 var(--s5);
  background: rgba(6, 7, 8, 0.82);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--line);
}
.wordmark {
  font-weight: 600;
  letter-spacing: 0.18em;
  font-size: var(--fs-s);
}
.wordmark span {
  color: var(--signal);
}

.dock {
  position: fixed;
  left: 50%;
  bottom: var(--s5);
  transform: translateX(-50%);
  z-index: 40;
  height: var(--dock-h);
  display: flex;
  align-items: center;
  gap: var(--s1);
  padding: 0 var(--s2);
  border-radius: var(--r-pill);
  background: rgba(15, 19, 21, 0.88);
  backdrop-filter: blur(14px);
  border: 1px solid var(--line-strong);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.5);
}
.dock a,
.dock button {
  height: 44px;
  padding: 0 var(--s4);
  border-radius: var(--r-pill);
  display: inline-flex;
  align-items: center;
  gap: var(--s2);
  color: var(--text-2);
  font: inherit;
  font-size: var(--fs-s);
  background: none;
  border: 0;
  cursor: pointer;
  white-space: nowrap;
}
.dock a:hover,
.dock button:hover {
  color: var(--text);
  background: var(--panel-2);
}
.dock a[aria-current="page"] {
  color: var(--text);
  background: var(--panel-2);
}
.dock .voice[data-on="true"] {
  color: var(--signal-ink);
  background: var(--signal);
}
@media (max-width: 720px) {
  .dock {
    left: var(--s3);
    right: var(--s3);
    transform: none;
    overflow-x: auto;
  }
  .dock a,
  .dock button {
    padding: 0 var(--s3);
  }
}

.footer {
  border-top: 1px solid var(--line);
  padding: var(--s6) var(--s5) calc(var(--dock-h) + var(--s8));
  color: var(--text-3);
  font-size: var(--fs-xs);
}
.footer .inner {
  max-width: var(--page-w);
  margin: 0 auto;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--s4);
}

/* ---------- panels ---------- */

.panel {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--r-l);
  padding: var(--s5);
  min-width: 0;
}
.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--s3);
  margin-bottom: var(--s4);
}
.panel-head h3 {
  font-size: var(--fs-l);
}
.panel.flush {
  padding: 0;
  overflow: hidden;
}
.panel.flush .panel-head {
  padding: var(--s5) var(--s5) 0;
}
.panel.alert {
  border-color: rgba(255, 176, 32, 0.45);
  background: linear-gradient(0deg, rgba(255, 176, 32, 0.06), rgba(255, 176, 32, 0.06)), var(--panel);
}
.panel.danger {
  border-color: rgba(255, 77, 79, 0.35);
}

.stat {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--r-m);
  padding: var(--s4);
  display: flex;
  flex-direction: column;
  gap: var(--s1);
  min-width: 0;
}
.stat .value {
  font-size: var(--fs-h3);
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.stat .sub {
  font-size: var(--fs-xs);
  color: var(--text-3);
}

.led {
  font-family: var(--mono);
  font-size: var(--fs-led);
  line-height: 1;
  letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums;
}

/* ---------- badges ---------- */

.badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 24px;
  padding: 0 10px;
  border-radius: var(--r-pill);
  font-size: var(--fs-xs);
  font-weight: 500;
  letter-spacing: 0.02em;
  border: 1px solid var(--line-strong);
  color: var(--text-2);
  white-space: nowrap;
}
.badge::before {
  content: "";
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}
.badge.plain::before {
  display: none;
}
.badge.ok {
  color: var(--ok);
  border-color: rgba(67, 217, 140, 0.35);
}
.badge.info {
  color: var(--info);
  border-color: rgba(56, 200, 240, 0.35);
}
.badge.warn {
  color: var(--warn);
  border-color: rgba(255, 176, 32, 0.4);
}
.badge.bad {
  color: var(--bad);
  border-color: rgba(255, 77, 79, 0.4);
}
.badge.signal {
  color: var(--signal);
  border-color: rgba(255, 106, 43, 0.45);
}

/* ---------- buttons & fields ---------- */

.btn {
  height: 40px;
  padding: 0 var(--s4);
  border-radius: var(--r-pill);
  border: 1px solid var(--line-strong);
  background: var(--panel-2);
  color: var(--text);
  font: inherit;
  font-size: var(--fs-s);
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--s2);
  cursor: pointer;
  transition: background 0.15s var(--ease), border-color 0.15s var(--ease);
  white-space: nowrap;
}
.btn:hover:not(:disabled) {
  border-color: var(--text-3);
}
.btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.btn.primary {
  background: var(--text);
  color: var(--bg);
  border-color: var(--text);
}
.btn.signal {
  background: var(--signal);
  color: var(--signal-ink);
  border-color: var(--signal);
}
.btn.danger {
  color: var(--bad);
  border-color: rgba(255, 77, 79, 0.45);
  background: transparent;
}
.btn.ghost {
  background: transparent;
}
.btn.big {
  height: 52px;
  padding: 0 var(--s6);
  font-size: var(--fs-m);
}
.btn.sm {
  height: 30px;
  padding: 0 var(--s3);
  font-size: var(--fs-xs);
}
.btn .spin {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid currentColor;
  border-right-color: transparent;
  animation: spin 0.8s linear infinite;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.field label {
  font-size: var(--fs-s);
  color: var(--text-2);
}
.field .hint {
  font-size: var(--fs-xs);
  color: var(--text-3);
}
.field .err {
  font-size: var(--fs-xs);
  color: var(--bad);
}
.input,
.textarea,
.select {
  width: 100%;
  height: 44px;
  padding: 0 var(--s3);
  border-radius: var(--r-m);
  border: 1px solid var(--line-strong);
  background: var(--bg-raised);
  color: var(--text);
  font: inherit;
}
.textarea {
  height: auto;
  min-height: 140px;
  padding: var(--s3);
  font-family: var(--mono);
  font-size: var(--fs-xs);
  resize: vertical;
}
.input:focus,
.textarea:focus {
  border-color: var(--info);
  outline: none;
}

.choice {
  display: flex;
  gap: var(--s3);
  align-items: flex-start;
  padding: var(--s4);
  border-radius: var(--r-m);
  border: 1px solid var(--line);
  background: var(--bg-raised);
  cursor: pointer;
}
.choice:has(input:checked) {
  border-color: var(--text-2);
  background: var(--panel-2);
}
.choice input {
  margin-top: 4px;
  accent-color: var(--signal);
}

/* ---------- tables ---------- */

.table-wrap {
  overflow-x: auto;
}
.table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--fs-s);
}
.table th {
  text-align: left;
  font-weight: 400;
  font-size: var(--fs-xs);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-3);
  padding: var(--s3) var(--s4);
  border-bottom: 1px solid var(--line);
  white-space: nowrap;
}
.table td {
  padding: var(--s3) var(--s4);
  border-bottom: 1px solid var(--line);
  vertical-align: middle;
}
.table tr:last-child td {
  border-bottom: 0;
}
.table tr.clickable {
  cursor: pointer;
}
.table tr.clickable:hover td,
.table tr[aria-selected="true"] td {
  background: var(--panel-2);
}
.table .num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

/* ---------- small parts ---------- */

.hash {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--mono);
  font-size: var(--fs-xs);
  color: var(--text-2);
}
.hash a {
  border-bottom: 1px dotted var(--text-3);
}
.hash button {
  border: 0;
  background: none;
  color: var(--text-3);
  cursor: pointer;
  font: inherit;
  padding: 0;
}
.hash button:hover {
  color: var(--text);
}

.tabs {
  display: flex;
  gap: var(--s1);
  border-bottom: 1px solid var(--line);
}
.tabs a {
  padding: var(--s3) var(--s4);
  color: var(--text-2);
  font-size: var(--fs-s);
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
}
.tabs a[aria-current="page"] {
  color: var(--text);
  border-bottom-color: var(--signal);
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--s2);
}
.chip {
  height: 30px;
  padding: 0 var(--s3);
  border-radius: var(--r-pill);
  border: 1px solid var(--line);
  background: transparent;
  color: var(--text-2);
  font: inherit;
  font-size: var(--fs-xs);
  cursor: pointer;
}
.chip[aria-pressed="true"] {
  color: var(--text);
  border-color: var(--text-2);
  background: var(--panel-2);
}

.skeleton {
  border-radius: var(--r-m);
  background: linear-gradient(90deg, var(--panel) 0%, var(--panel-2) 50%, var(--panel) 100%);
  background-size: 200% 100%;
  animation: shimmer 1.4s linear infinite;
}

.empty {
  border: 1px dashed var(--line-strong);
  border-radius: var(--r-l);
  padding: var(--s7) var(--s5);
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--s3);
  color: var(--text-2);
}
.empty h3 {
  color: var(--text);
  font-size: var(--fs-l);
}

.note {
  border-radius: var(--r-m);
  padding: var(--s3) var(--s4);
  font-size: var(--fs-s);
  border: 1px solid var(--line-strong);
  background: var(--bg-raised);
  color: var(--text-2);
}
.note.bad {
  border-color: rgba(255, 77, 79, 0.45);
  color: #ffb3b4;
}
.note.ok {
  border-color: rgba(67, 217, 140, 0.4);
  color: #b6f2d2;
}
.note.warn {
  border-color: rgba(255, 176, 32, 0.45);
  color: #ffdca0;
}

.pulse {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--ok);
  display: inline-block;
}
.pulse.beat {
  animation: beat 0.9s var(--ease);
}
.pulse.off {
  background: var(--text-3);
}
.pulse.warn {
  background: var(--warn);
}

.bar {
  height: 6px;
  border-radius: var(--r-pill);
  background: var(--panel-2);
  overflow: hidden;
}
.bar > span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--ok);
  transition: width 0.6s var(--ease), background 0.3s;
}
.bar.warn > span {
  background: var(--warn);
}
.bar.bad > span {
  background: var(--bad);
}

kbd,
code {
  font-family: var(--mono);
  font-size: 0.88em;
  background: var(--panel-2);
  border: 1px solid var(--line);
  border-radius: 6px;
  padding: 1px 6px;
}

dl.kv {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: var(--s2) var(--s5);
  margin: 0;
  font-size: var(--fs-s);
}
dl.kv dt {
  color: var(--text-3);
}
dl.kv dd {
  margin: 0;
  min-width: 0;
  overflow-wrap: anywhere;
}

/* ---------- dialog ---------- */

.scrim {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgba(3, 4, 5, 0.72);
  backdrop-filter: blur(4px);
  display: grid;
  place-items: center;
  padding: var(--s4);
}
.dialog {
  width: min(520px, 100%);
  max-height: calc(100vh - 32px);
  overflow: auto;
  background: var(--panel);
  border: 1px solid var(--line-strong);
  border-radius: var(--r-l);
  padding: var(--s5);
  display: flex;
  flex-direction: column;
  gap: var(--s4);
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.6);
}
.steps {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--s2);
  font-size: var(--fs-s);
}
.steps li {
  display: flex;
  gap: var(--s3);
  align-items: center;
  color: var(--text-3);
}
.steps li[data-state="active"] {
  color: var(--text);
}
.steps li[data-state="done"] {
  color: var(--text-2);
}
.steps li::before {
  content: "";
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1px solid currentColor;
  flex: none;
}
.steps li[data-state="done"]::before {
  background: var(--ok);
  border-color: var(--ok);
}
.steps li[data-state="active"]::before {
  background: var(--info);
  border-color: var(--info);
}

/* ---------- memory graph ---------- */

.graph {
  position: relative;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--s6);
  padding: var(--s5);
}
.graph svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: visible;
}
.graph .col {
  display: flex;
  flex-direction: column;
  gap: var(--s3);
  position: relative;
  z-index: 1;
}
.node {
  text-align: left;
  border: 1px solid var(--line-strong);
  border-radius: var(--r-m);
  background: var(--bg-raised);
  padding: var(--s3);
  color: var(--text);
  font: inherit;
  font-size: var(--fs-xs);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.node:hover {
  border-color: var(--text-3);
}
.node[aria-pressed="true"] {
  border-color: var(--info);
}
.node[data-flag="suspicious"] {
  border-color: rgba(255, 176, 32, 0.6);
}
.node[data-doomed="true"] {
  border-color: var(--bad);
  background: rgba(255, 77, 79, 0.08);
}
.node .preview {
  color: var(--text-2);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
@media (max-width: 860px) {
  .graph {
    grid-template-columns: 1fr;
  }
  .graph svg {
    display: none;
  }
}

/* ---------- voice ---------- */

.voice-panel {
  position: fixed;
  left: 50%;
  bottom: calc(var(--dock-h) + var(--s6));
  transform: translateX(-50%);
  z-index: 45;
  width: min(560px, calc(100vw - 24px));
  background: var(--panel);
  border: 1px solid var(--line-strong);
  border-radius: var(--r-l);
  padding: var(--s4);
  display: flex;
  flex-direction: column;
  gap: var(--s3);
  box-shadow: 0 16px 60px rgba(0, 0, 0, 0.55);
}

/* ---------- events feed ---------- */

.feed {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
}
.feed li {
  display: grid;
  grid-template-columns: 72px 140px 1fr;
  gap: var(--s3);
  padding: var(--s3) 0;
  border-bottom: 1px solid var(--line);
  font-size: var(--fs-s);
  align-items: baseline;
}
.feed li:last-child {
  border-bottom: 0;
}
@media (max-width: 720px) {
  .feed li {
    grid-template-columns: 64px 1fr;
  }
  .feed li .say {
    grid-column: 1 / -1;
  }
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@keyframes shimmer {
  to {
    background-position: -200% 0;
  }
}
@keyframes beat {
  0% {
    box-shadow: 0 0 0 0 rgba(67, 217, 140, 0.6);
  }
  100% {
    box-shadow: 0 0 0 12px rgba(67, 217, 140, 0);
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation: none !important;
    transition: none !important;
  }
}
```

### Class reference

| Class | Use |
|---|---|
| `.page`, `.page-head`, `.lede` | page wrapper; title row; one-sentence description under the title |
| `.panel` (`.flush`, `.alert`, `.danger`), `.panel-head` | content blocks |
| `.stat` (`.value`, `.sub`) | one number with a label |
| `.led` | the big mono counter on `/` |
| `.badge` + `ok/info/warn/bad/signal/plain` | status pills |
| `.btn` + `primary/signal/danger/ghost/big/sm` | buttons (`.spin` inside for busy) |
| `.field`, `.input`, `.textarea`, `.choice` | forms |
| `.table-wrap`, `.table`, `tr.clickable`, `.num` | tables |
| `.hash` | shortened mono value + copy button (+ link) |
| `.tabs`, `.chips`/`.chip` | sub-navigation, filters |
| `.skeleton`, `.empty`, `.note` (`ok/warn/bad`) | loading, empty, inline messages |
| `.pulse`, `.bar` | heartbeat dot, lease bar |
| `.scrim`, `.dialog`, `.steps` | approval dialog |
| `.graph`, `.col`, `.node` | memory graph |
| `.feed` | event list |
| `.voice-panel` | voice popover |

---

## 0.6 Copy rules (what words go on screen)

| Do | Don't |
|---|---|
| "HOST_B · epoch 3" | "Your agent is thriving!" |
| "Lease ends in 9 blocks" | "Ultra-resilient uptime" |
| "Back on HOST_D after 31.4 s (measured in this browser)" | "Instant recovery" |
| "No agent yet. Create one to start." | "Nothing to see here 👀" |
| "Touch ID was cancelled." | "Oops! Something went wrong." |
| Numbers with units: `5.000 QOR`, `block 10,250,331`, `12 s` | Bare numbers |

Status words used everywhere (no synonyms): **Alive**, **Lease expired**, **Recovering**, **Paused**, **Retired**, **Slashed**, **Finalized**, **Submitted**, **Challenged**, **Rejected**, **Verified**, **Not verified**.

---

## 0.7 Repo layout (final)

```
frontend/
├── app/
│   ├── layout.tsx               # fonts, CSS, providers, header, dock, footer
│   ├── globals.css              # §0.5
│   ├── page.tsx                 # /            Live
│   ├── not-found.tsx            # 404
│   ├── error.tsx                # error boundary
│   ├── owner/page.tsx           # /owner
│   ├── rollup/page.tsx          # /rollup
│   ├── watchtower/page.tsx      # /watchtower
│   ├── evidence/page.tsx        # /evidence
│   └── agents/
│       ├── page.tsx             # /agents
│       ├── new/page.tsx         # /agents/new
│       └── [id]/
│           ├── layout.tsx       # agent header + tabs (shared by the 3 agent pages)
│           ├── page.tsx         # overview
│           ├── memory/page.tsx
│           └── timeline/page.tsx
├── components/
│   ├── ui/                      # Panel, Stat, Badge, Hash, Btn, Field, Empty, Skeleton, Note, TxLink
│   ├── shell/                   # Providers, Header, Dock, Footer
│   ├── agent/                   # StatusBadge, LeaseBar, HostTable, HostStrip, Heartbeat, OwnerControls, WithdrawForm
│   ├── approval/                # ApprovalProvider + dialog
│   ├── memory/                  # Graph, NodeDetail, ForgetPanel
│   ├── feed/EventFeed.tsx
│   └── voice/                   # VoiceProvider, VoicePanel, narrator
├── hooks/                       # usePoll, useEvents, useOwner, useConfig
├── lib/                         # types, api, format, owner, passkey, taint, status
├── test/                        # vitest
├── scripts/                     # check.mjs, contract.mjs, slop-check.mjs
├── next.config.mjs  tsconfig.json  vitest.config.mjs  package.json  .env.example
```


---

## Phase F0 — Backend alignment patch (do this in the backend repo first)

**Goal:** six small additions to `services/api` so the UI never has to guess. Each one is a plain read of data the backend already has.

**Why each is needed:**

| # | Change | Page that needs it |
|---|---|---|
| 1 | `ownerKeyHash` in `AgentDetail` | every owner control: shows "yours" vs "another owner" |
| 2 | `txCount`, `submittedAt`, `finalizedAt` in `GET /v1/batches` | `/rollup` |
| 3 | `timing` (seconds per resurrection, from gate p25) in `GET /v1/metrics` | `/` resurrection counter |
| 4 | `GET /v1/catalog` (proxy of the content service's `/catalog`) | `/agents/new` page picker |
| 5 | `GET /v1/reports/:hash` | incident report links |
| 6 | Fix the ICD table row for `GET /v1/batches` (doc only) | — |

### F0.1 `services/api/src/types.ts`: add one field to `AgentDetail`

```ts
export interface AgentDetail extends AgentSummary {
  ownerKeyHash: `0x${string}`; // NEW: keccak256 of the owner's ML-DSA-87 public key, from the contract
  hosts: { role: string; evm: string; state: HostState; bond: string; slashed: boolean; rank: number }[];
  // …rest unchanged
}
```

### F0.2 `services/api/src/read.ts`

In `summarize(...)`, add to the returned object (next to `wallet`):

```ts
    ownerKeyHash: o.view.ownerKeyHash,
```

Replace the `/v1/batches` handler:

```ts
  app.get("/v1/batches", async () => {
    const list = await listBatches(makeRest(), ROLLUP_ID);
    return list.map((b) => ({
      index: b.batchIndex,
      status: b.status,
      txCount: b.txCount,
      inboxStart: b.inboxStart,
      inboxEnd: b.inboxEnd,
      stateRoot: b.stateRoot,
      withdrawalsRoot: b.withdrawalsRoot,
      submittedAt: b.submittedAt, // block height
      finalizedAt: b.finalizedAt, // block height, 0 until final
    }));
  });
```

Replace the `/v1/metrics` handler:

```ts
  app.get("/v1/metrics", async () => {
    const lines = (f: string) => (existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
    const g = join(stateDir("gates"), "p25-resurrection.json");
    return {
      resurrections: lines(join(stateDir("metrics"), "resurrections.ndjson")),
      timing: lines(join(stateDir("metrics"), "resurrection-timing.ndjson")), // { t, agentId, tTakeoverSec, tResumeSec }
      liveResurrectionGate: existsSync(g) ? JSON.parse(readFileSync(g, "utf8")) : null,
    };
  });
```

Add two routes inside `readRoutes`:

```ts
  app.get("/v1/catalog", async (_req, reply) => {
    const url = process.env.LZ_CONTENT_URL ?? "http://127.0.0.1:7200";
    const r = await fetch(`${url}/catalog`, { signal: AbortSignal.timeout(3_000) }).catch(() => undefined);
    if (!r?.ok) return reply.code(502).send({ error: "content service unreachable" });
    return r.json(); // { provider, priceUqor, pages: [{ id, title }] }
  });

  app.get<{ Params: { hash: string } }>("/v1/reports/:hash", async (req, reply) => {
    if (!/^0x[0-9a-f]{64}$/.test(req.params.hash)) return reply.code(400).send({ error: "bad hash" });
    const f = join(stateDir("reports"), `${req.params.hash}.json`);
    if (!existsSync(f)) return reply.code(404).send({ error: "no such report" });
    return JSON.parse(readFileSync(f, "utf8"));
  });
```

### F0.3 Backend doc §31.1 table row (text fix)

`GET /v1/batches` → response `{ index, status, txCount, inboxStart, inboxEnd, stateRoot, withdrawalsRoot, submittedAt, finalizedAt }[]`. `status` is one of `submitted | challenged | finalized | rejected` (the rdk `BatchStatus` type).

### F0.4 Two facts the frontend relies on (already true, do not change)

- CORS: `LZ_ORIGIN` defaults to `http://localhost:5173`. The frontend dev server runs on **port 5173** (F1). Open the app at `http://localhost:5173`, **not** `127.0.0.1`: WebAuthn's RP ID is `localhost`.
- SSE: `/v1/events` sends **named** events (`event: heartbeat`, …). The browser must `addEventListener` per type. `onmessage` alone receives nothing (handled in F4).

### F0 checks

```bash
pnpm api   # restart
curl -s localhost:7300/v1/catalog | head -c 200; echo
curl -s localhost:7300/v1/batches | head -c 300; echo          # has txCount, submittedAt
curl -s localhost:7300/v1/metrics | head -c 300; echo          # has "timing"
curl -s localhost:7300/v1/agents | grep -o '"ownerKeyHash":"0x[0-9a-f]\{64\}"' | head -1
```

**Exit:** all four print data. `ownerKeyHash` is a 66-character hex string.

---

## Phase F1 — Scaffold

**Goal:** an empty Next.js app with pinned versions, the check runner, and the test runner.

### F1.1 Remove the scraped site

In the frontend repo:

```bash
git rm -r -q frontend
mkdir frontend && cd frontend
```

### F1.2 `package.json`

```json
{
  "name": "lazarus-web",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "next dev -p 5173",
    "build": "next build",
    "start": "next start -p 5173",
    "test": "vitest run",
    "slop": "node scripts/slop-check.mjs",
    "contract": "node scripts/contract.mjs",
    "check": "node scripts/check.mjs"
  },
  "dependencies": {
    "@fontsource-variable/jetbrains-mono": "5.3.0",
    "@fontsource-variable/space-grotesk": "5.3.0",
    "@qorechain/pqc": "0.2.3",
    "@simplewebauthn/browser": "14.0.0",
    "next": "16.4.6",
    "react": "19.3.1",
    "react-dom": "19.3.1",
    "viem": "2.21.54"
  },
  "devDependencies": {
    "@qorechain/sdk": "0.14.0",
    "@types/node": "22.20.7",
    "@types/react": "19.3.3",
    "@types/react-dom": "19.3.0",
    "typescript": "5.9.3",
    "vitest": "2.1.8"
  }
}
```

```bash
npm install
```

### F1.3 `next.config.mjs`

```js
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
};
export default nextConfig;
```

### F1.4 `tsconfig.json`

`target` must be ES2022 or later: the code uses `bigint` literals (`100n`).

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "incremental": true,
    "module": "esnext",
    "esModuleInterop": true,
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "baseUrl": ".",
    "paths": { "@/*": ["./*"] },
    "plugins": [{ "name": "next" }]
  },
  "include": ["next-env.d.ts", ".next/types/**/*.ts", ".next/dev/types/**/*.ts", "**/*.ts", "**/*.tsx"],
  "exclude": ["node_modules", "scripts"]
}
```

### F1.5 `vitest.config.mjs`

```js
import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: { include: ["test/**/*.test.ts"], environment: "node" },
});
```

### F1.6 `.env.example` (copy to `.env.local`)

```bash
# Backend API (services/api). Must be reachable from the browser.
NEXT_PUBLIC_LZ_API=http://localhost:7300
# Repo link shown in the footer
NEXT_PUBLIC_LZ_REPO=https://github.com/sylesh7/LAZARUS
```

`.gitignore`:

```
node_modules
.next
out
.env
.env.local
next-env.d.ts
*.tsbuildinfo
```

### F1.7 Check runner `scripts/check.mjs`

```js
// npm run check -- N : re-runs every automated check for phases 0..N
import { spawnSync } from "node:child_process";

const n = Number(process.argv[2] ?? 18);
if (!Number.isInteger(n) || n < 1 || n > 18) {
  console.error("usage: npm run check -- <phase 1..18>");
  process.exit(2);
}
const run = (label, cmd, args) => {
  console.log(`\n▶ ${label}`);
  const r = spawnSync(cmd, args, { stdio: "inherit", shell: process.platform === "win32" });
  if (r.status !== 0) {
    console.error(`\n✗ ${label} failed (checking phases 0..${n})`);
    process.exit(1);
  }
};

if (n >= 2) run("slop check", "node", ["scripts/slop-check.mjs"]);
if (n >= 4) run("unit tests", "npx", ["vitest", "run"]);
if (n >= 4) run("API contract", "node", ["scripts/contract.mjs", String(n)]);
run("type check + production build", "npx", ["next", "build"]);
console.log(`\n✓ phases 0..${n} pass`);
```

### F1.8 Placeholder app (replaced in F3)

`app/layout.tsx`:

```tsx
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

`app/page.tsx`:

```tsx
export default function Page() {
  return <p>LAZARUS</p>;
}
```

### F1 checks

```bash
npm run check -- 1
```

**Exit:** `✓ phases 0..1 pass`. `npm run dev` serves `http://localhost:5173`.

---

## Phase F2 — Design system, UI primitives, slop check

**Goal:** the CSS from §0.5, plus the small components every page uses. Pages never write raw colours or spacing.

### F2.1 `app/globals.css`

Paste the complete file from §0.5.

### F2.2 `components/ui/index.tsx`

```tsx
"use client";
import { useState, type ReactNode } from "react";
import { short } from "@/lib/format";

export function Panel(props: { title?: ReactNode; aside?: ReactNode; className?: string; children: ReactNode; id?: string }) {
  return (
    <section className={`panel ${props.className ?? ""}`} id={props.id}>
      {(props.title || props.aside) && (
        <div className="panel-head">
          {typeof props.title === "string" ? <h3>{props.title}</h3> : props.title}
          {props.aside}
        </div>
      )}
      {props.children}
    </section>
  );
}

export function Stat(props: { label: string; value: ReactNode; sub?: ReactNode; mono?: boolean }) {
  return (
    <div className="stat">
      <span className="label">{props.label}</span>
      <span className={`value ${props.mono ? "mono" : ""}`}>{props.value}</span>
      {props.sub !== undefined && <span className="sub">{props.sub}</span>}
    </div>
  );
}

export type Tone = "ok" | "info" | "warn" | "bad" | "signal" | "muted";
export function Badge(props: { tone?: Tone; plain?: boolean; children: ReactNode; title?: string }) {
  const tone = props.tone && props.tone !== "muted" ? props.tone : "";
  return (
    <span className={`badge ${tone} ${props.plain ? "plain" : ""}`} title={props.title}>
      {props.children}
    </span>
  );
}

export function Hash(props: { value: string; href?: string; head?: number; tail?: number; full?: boolean }) {
  const [copied, setCopied] = useState(false);
  const text = props.full ? props.value : short(props.value, props.head ?? 6, props.tail ?? 4);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(props.value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  };
  return (
    <span className="hash" title={props.value}>
      {props.href ? (
        <a href={props.href} target="_blank" rel="noreferrer">
          {text}
        </a>
      ) : (
        <span>{text}</span>
      )}
      <button type="button" onClick={copy} aria-label="Copy">
        {copied ? "copied" : "copy"}
      </button>
    </span>
  );
}

export function Btn(
  props: React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: "primary" | "signal" | "danger" | "ghost";
    size?: "sm" | "big";
    busy?: boolean;
    ref?: React.Ref<HTMLButtonElement>; // React 19: ref is a plain prop
  },
) {
  const { variant, size, busy, className, children, disabled, ...rest } = props;
  return (
    <button {...rest} disabled={disabled || busy} className={`btn ${variant ?? ""} ${size ?? ""} ${className ?? ""}`}>
      {busy && <span className="spin" aria-hidden />}
      {children}
    </button>
  );
}

export function Field(props: { label: string; hint?: ReactNode; error?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="field">
      <label htmlFor={props.htmlFor}>{props.label}</label>
      {props.children}
      {props.error ? <span className="err">{props.error}</span> : props.hint ? <span className="hint">{props.hint}</span> : null}
    </div>
  );
}

export function Skeleton(props: { h?: number; w?: string | number }) {
  return <div className="skeleton" style={{ height: props.h ?? 20, width: props.w ?? "100%" }} aria-hidden />;
}

export function Empty(props: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <h3>{props.title}</h3>
      {props.children && <p className="small">{props.children}</p>}
      {props.action}
    </div>
  );
}

export function Note(props: { tone?: "ok" | "warn" | "bad"; children: ReactNode }) {
  return (
    <div className={`note ${props.tone ?? ""}`} role={props.tone === "bad" ? "alert" : undefined}>
      {props.children}
    </div>
  );
}

/** Error from a failed fetch, with a retry button. */
export function LoadError(props: { error: Error; retry?: () => void }) {
  return (
    <Note tone="bad">
      <div className="row-between">
        <span>{props.error.message}</span>
        {props.retry && (
          <Btn size="sm" variant="ghost" onClick={props.retry}>
            Retry
          </Btn>
        )}
      </div>
    </Note>
  );
}
```

`components/ui/TxLink.tsx` (needs the config, which arrives in F3; create it now, it compiles once F3 is in):

```tsx
"use client";
import { useConfig } from "@/hooks/useConfig";
import { Hash } from "./index";

/** A transaction hash linked to the explorer. Cosmos hashes are upper-case, EVM hashes 0x-prefixed. */
export function TxLink({ hash }: { hash: string }) {
  const cfg = useConfig();
  const explorer = cfg?.explorer ?? "https://explore.qore.network";
  const id = /^0x[0-9a-f]{64}$/i.test(hash) ? hash : hash.toUpperCase();
  return <Hash value={hash} href={`${explorer}/tx/${id}`} />;
}

export function BlockLink({ height }: { height: string | number }) {
  const cfg = useConfig();
  const explorer = cfg?.explorer ?? "https://explore.qore.network";
  return (
    <a className="mono small" href={`${explorer}/block/${height}`} target="_blank" rel="noreferrer">
      {Number(height).toLocaleString("en-US")}
    </a>
  );
}
```

> The explorer's block route is assumed to be `/block/<height>`, the same assumption the backend's timeline uses. If it differs, change it here only.

### F2.3 Slop check `scripts/slop-check.mjs`

```js
// Fails the build if UI copy contains filler words, emoji, placeholder text or TODOs.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOTS = ["app", "components"];
const BANNED = [
  "seamless", "revolutionary", "cutting-edge", "cutting edge", "unleash", "empower", "next-gen", "next generation",
  "blazing", "world-class", "game-chang", "supercharge", "effortless", "ai-powered", "magic", "lorem", "ipsum",
  "placeholder text", "coming soon", "todo", "fixme", "oops", "awesome", "amazing", "delightful", "robust solution",
  "state-of-the-art", "harness the power", "elevate",
];
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

const files = [];
const walk = (d) => {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx|ts)$/.test(f)) files.push(p);
  }
};
ROOTS.forEach((r) => { try { walk(r); } catch { /* folder may not exist yet */ } });

const problems = [];
for (const f of files) {
  readFileSync(f, "utf8").split("\n").forEach((line, i) => {
    const low = line.toLowerCase();
    for (const w of BANNED) if (low.includes(w)) problems.push(`${f}:${i + 1}  "${w}"`);
    if (EMOJI.test(line)) problems.push(`${f}:${i + 1}  emoji`);
  });
}
if (problems.length) {
  console.error("Copy problems:\n" + problems.join("\n"));
  process.exit(1);
}
console.log(`slop check: ${files.length} files clean`);
```

> `globals.css` is not scanned (it contains no copy). The words "elevate" and "magic" are banned in **code** too, which is fine because nothing here needs them.

### F2 checks

```bash
npm run check -- 2
```

**Exit:** `slop check: … files clean` and the build passes. (TxLink imports `useConfig` from F3; if you run F2's check before writing F3, comment out `TxLink.tsx` temporarily.)

---

## Phase F3 — Shell: providers, header, dock, footer

**Goal:** every page gets the same frame:
- a fixed header with the wordmark, the network, API online/offline and the owner chip;
- the bottom glass dock with navigation and Voice;
- a factual footer.

The providers load the config once, keep the single SSE connection, hold the owner record, host the approval dialog (F9) and host voice (F16).

### F3.1 `hooks/useConfig.tsx`

```tsx
"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import type { Config } from "@/lib/types";

type State = { config?: Config; online: boolean | undefined };
const Ctx = createContext<State>({ online: undefined });

export function ConfigProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>({ online: undefined });
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const config = await api.config();
        if (alive) setS({ config, online: true });
      } catch {
        if (alive) setS((p) => ({ ...p, online: false }));
        setTimeout(load, 5_000); // retry until the API comes up
      }
    };
    load();
    return () => {
      alive = false;
    };
  }, []);
  return <Ctx.Provider value={s}>{children}</Ctx.Provider>;
}

export const useConfig = () => useContext(Ctx).config;
export const useApiOnline = () => useContext(Ctx).online;
```

### F3.2 `components/shell/Providers.tsx`

```tsx
"use client";
import type { ReactNode } from "react";
import { ConfigProvider } from "@/hooks/useConfig";
import { EventsProvider } from "@/hooks/useEvents";
import { OwnerProvider } from "@/hooks/useOwner";
import { ApprovalProvider } from "@/components/approval/ApprovalProvider";
import { VoiceProvider } from "@/components/voice/VoiceProvider";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ConfigProvider>
      <EventsProvider>
        <OwnerProvider>
          <ApprovalProvider>
            <VoiceProvider>{children}</VoiceProvider>
          </ApprovalProvider>
        </OwnerProvider>
      </EventsProvider>
    </ConfigProvider>
  );
}
```

> `EventsProvider` (F4), `OwnerProvider` (F8), `ApprovalProvider` (F9) and `VoiceProvider` (F16) come later. Until each phase, create it as a pass-through stub, e.g. `export function VoiceProvider({ children }: { children: ReactNode }) { return <>{children}</>; }`, plus a hook that returns a neutral value. Each phase below replaces its stub with the full file.

Stubs to create now (each in its final path):

```tsx
// hooks/useEvents.tsx (stub, replaced in F4)
"use client";
import type { ReactNode } from "react";
export function EventsProvider({ children }: { children: ReactNode }) { return <>{children}</>; }
export function useEvents() { return { events: [] as never[], connected: false }; }
```

```tsx
// hooks/useOwner.tsx (stub, replaced in F8)
"use client";
import type { ReactNode } from "react";
export function OwnerProvider({ children }: { children: ReactNode }) { return <>{children}</>; }
type StubOwner = { ownerId: string; name: string; ownerKeyHash: string; credentialId: string };
export function useOwner() { return { owner: undefined as StubOwner | undefined, setOwner: (_o: StubOwner) => {}, clear: () => {} }; }
```

```tsx
// components/approval/ApprovalProvider.tsx (stub, replaced in F9)
"use client";
import type { ReactNode } from "react";
export function ApprovalProvider({ children }: { children: ReactNode }) { return <>{children}</>; }
```

```tsx
// components/voice/VoiceProvider.tsx (stub, replaced in F16)
"use client";
import type { ReactNode } from "react";
export function VoiceProvider({ children }: { children: ReactNode }) { return <>{children}</>; }
export function useVoice() { return { open: false, toggle: () => {} }; }
```

### F3.3 `components/shell/Header.tsx`

```tsx
"use client";
import Link from "next/link";
import { useApiOnline, useConfig } from "@/hooks/useConfig";
import { useOwner } from "@/hooks/useOwner";
import { Badge } from "@/components/ui";

export function Header() {
  const cfg = useConfig();
  const online = useApiOnline();
  const { owner } = useOwner();
  return (
    <header className="header">
      <Link href="/" className="wordmark" aria-label="LAZARUS home">
        LAZ<span>A</span>RUS
      </Link>
      <div className="row">
        {online === false && <Badge tone="bad">API offline</Badge>}
        {online && cfg && (
          <Badge tone="info" title={`EVM chain ${cfg.evmChainId}`}>
            {cfg.chainId}
          </Badge>
        )}
        <Link href="/owner" className="btn sm ghost">
          {owner ? owner.name : "Set up owner"}
        </Link>
      </div>
    </header>
  );
}
```

### F3.4 `components/shell/Dock.tsx`

```tsx
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useVoice } from "@/components/voice/VoiceProvider";

const LINKS = [
  { href: "/", label: "Live" },
  { href: "/agents", label: "Agents" },
  { href: "/rollup", label: "Rollup" },
  { href: "/watchtower", label: "Watchtower" },
  { href: "/evidence", label: "Evidence" },
];

export function Dock() {
  const path = usePathname();
  const voice = useVoice();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <nav className="dock" aria-label="Main">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={active(l.href) ? "page" : undefined}>
          {l.label}
        </Link>
      ))}
      <button type="button" className="voice" data-on={voice.open} onClick={voice.toggle} aria-expanded={voice.open}>
        Voice
      </button>
    </nav>
  );
}
```

### F3.5 `components/shell/Footer.tsx`

```tsx
"use client";
import { useConfig } from "@/hooks/useConfig";
import { Hash } from "@/components/ui";

export function Footer() {
  const cfg = useConfig();
  const repo = process.env.NEXT_PUBLIC_LZ_REPO;
  return (
    <footer className="footer">
      <div className="inner">
        <div className="stack">
          <span>LAZARUS · post-quantum continuity for AI agents</span>
          <span>Testnet only. Testnet QOR has no value.</span>
        </div>
        {cfg && (
          <div className="stack">
            <span>
              Rollup <span className="mono">{cfg.rollupId}</span>
            </span>
            <span className="row">
              Control contract <Hash value={cfg.control} href={`${cfg.explorer}/address/${cfg.control}`} />
            </span>
          </div>
        )}
        {repo && (
          <a href={repo} target="_blank" rel="noreferrer">
            Source
          </a>
        )}
      </div>
    </footer>
  );
}
```

### F3.6 `app/layout.tsx` (final)

```tsx
import type { Metadata, Viewport } from "next";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { Providers } from "@/components/shell/Providers";
import { Header } from "@/components/shell/Header";
import { Dock } from "@/components/shell/Dock";
import { Footer } from "@/components/shell/Footer";

export const metadata: Metadata = {
  title: { default: "LAZARUS", template: "%s · LAZARUS" },
  description: "AI agents that survive losing their machine. Post-quantum, on QoreChain testnet.",
};

export const viewport: Viewport = { themeColor: "#060708", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <Header />
          <main className="page">{children}</main>
          <Footer />
          <Dock />
        </Providers>
      </body>
    </html>
  );
}
```

Page titles: every page is a client component, so set the tab title with a one-line `<title>` element at the top of the page's JSX (React 19 hoists it into `<head>`), e.g. `<title>Agents · LAZARUS</title>`.

### F3 checks

```bash
npm run check -- 3
npm run dev
```

Manual (http://localhost:5173):
- [ ] Header shows `LAZARUS` (the middle A in orange), the chain id badge `qorechain-diana` and "Set up owner".
- [ ] With the API stopped, the header shows a red "API offline" badge within about 1 s. Start the API: within 5 s the chain badge appears.
- [ ] The dock sits at the bottom centre; "Live" is highlighted; nothing is hidden behind it when you scroll to the end.
- [ ] Footer shows the rollup id and the control contract link.

---

## Phase F4 — Data layer: types, API client, polling, live events, formatting

**Goal:** one typed client for every endpoint, one polling hook, one shared SSE connection, and formatting helpers, all unit-tested. A contract script checks the live API returns the shapes these types promise.

### F4.1 `lib/types.ts`

The first block is copied **verbatim** from the backend's `services/api/src/types.ts` (with the F0 `ownerKeyHash` addition). The second block types the endpoints that file does not cover. **If the backend types change, copy them again.**

```ts
// ---- copied from services/api/src/types.ts ----
export type HostState = "HOLDER" | "BACKUP" | "FENCED" | "CANDIDATE" | "DOWN";

export interface AgentSummary {
  agentId: `0x${string}`;
  name: string;
  profile: "demo" | "steady";
  epoch: string;
  holderRole: string;
  alive: boolean;
  paused: boolean;
  leaseUntil: string;
  tip: string;
  walletBalance: string;
  step: number;
  done: boolean;
}

export interface AgentDetail extends AgentSummary {
  ownerKeyHash: `0x${string}`;
  hosts: { role: string; evm: string; state: HostState; bond: string; slashed: boolean; rank: number }[];
  wallet: `0x${string}`;
  threshold: number;
  leaseBlocks: string;
  graceBlocks: string;
  lastHeartbeat?: { seq: string; height: string; host: string };
  lastCheckpoint?: { id: string; seq: string; step: number; height: string };
  resurrections: { newEpoch: string; oldHost: string; newHost: string; takeoverTx: string; height: string }[];
  suspicious: { nodeId: string; preview: string }[];
}

export interface MemoryNodeView {
  id: string;
  kind: "source" | "summary" | "report" | "note";
  parents: string[];
  preview: string;
  flags: string[];
  mem?: string;
  step: number;
}

export interface TimelineItem {
  seq: string;
  height: string;
  kind: string;
  posterRole: string;
  summary: string;
  blockUrl: string;
}

export type LzEventType =
  | "heartbeat" | "checkpoint" | "lease-expired" | "takeover-requested" | "approval" | "resurrected"
  | "suspicious" | "surgery" | "owner-action" | "batch" | "slash" | "withdrawal" | "genesis" | "incident";

export interface LzEvent {
  id: string;
  t: string;
  type: LzEventType;
  agentId?: string;
  say: string;
  data: Record<string, unknown>;
}

export interface VoiceReply {
  say: string;
  intent: "status" | "explain" | "rewind" | "forget" | "withdraw" | "pause" | "resume" | "create_agent" | "kill_host" | "unknown";
  proposal?: { kind: string; agentId?: string; args?: Record<string, unknown> };
}
// ---- end of copy ----

export const EVENT_TYPES: LzEventType[] = [
  "heartbeat", "checkpoint", "lease-expired", "takeover-requested", "approval", "resurrected",
  "suspicious", "surgery", "owner-action", "batch", "slash", "withdrawal", "genesis", "incident",
];

export interface Config {
  chainId: string;
  evmChainId: number;
  rollupId: string;
  control: `0x${string}`;
  explorer: string;
  hosts: { role: string; evm: string; qor: string; url: string }[];
}

export type BatchStatus = "submitted" | "challenged" | "finalized" | "rejected";
export interface BatchRow {
  index: number;
  status: BatchStatus | string;
  txCount: number;
  inboxStart: number;
  inboxEnd: number;
  stateRoot: string;
  withdrawalsRoot: string;
  submittedAt: number;
  finalizedAt: number;
}

/** @qorechain/rdk SettlementReceipt (fields the UI shows; the rest pass through untouched). */
export interface SettlementReceipt {
  version: number;
  chainId?: string;
  rollupId: string;
  layerId: string;
  batchIndex: number;
  creator: string;
  algorithm: string;
  stateRoot: string;
  layerHeight: number;
  mainChainHeight: number;
  anchoredAt: number;
  pqcSignature: string;
  batchStateRoot: string;
  [k: string]: unknown;
}
export interface ReceiptVerification {
  valid: boolean;
  mode: "chain" | "signature-only";
  checks: {
    rollupLayerBinding: boolean;
    batchStateRoot: boolean;
    anchorOnChain: boolean;
    creatorAuthority: boolean;
    pqcSignature: boolean;
    chainBinding: boolean;
  };
  reason?: string;
  [k: string]: unknown;
}
export interface ReceiptResponse {
  receipt: SettlementReceipt;
  verification: ReceiptVerification;
}

export interface MemoryResponse {
  checkpointId?: string;
  epoch?: string;
  memEpoch?: string;
  step?: number;
  done?: boolean;
  skip?: number[];
  nodes: MemoryNodeView[];
  error?: string;
}

export interface Metrics {
  resurrections: Record<string, unknown>[];
  timing: { t: string; agentId: string; tTakeoverSec: number; tResumeSec: number }[];
  liveResurrectionGate: Record<string, unknown> | null;
}

export interface EvidenceLine {
  t: string;
  kind: string;
  txHash: string;
  url: string;
  [k: string]: unknown;
}

export interface Catalog {
  provider: string;
  priceUqor: string;
  pages: { id: number; title: string }[];
}

export interface Report {
  agentId: string;
  epoch: string;
  kind: string;
  facts: Record<string, unknown>;
  text: string;
  model: string;
  at: string;
}

/** What /v1/actions/prepare and /v1/agents/prepare return. `webauthn` goes to startAuthentication. */
export interface Approval {
  approvalId: string;
  digest: `0x${string}`;
  webauthn: import("@simplewebauthn/browser").PublicKeyCredentialRequestOptionsJSON;
  describe: Record<string, unknown>;
}

export type ActionKind = "rewind" | "forget" | "withdraw" | "pause" | "resume" | "retire";
```

### F4.2 `lib/api.ts`

```ts
import type {
  ActionKind, AgentDetail, Approval, BatchRow, Catalog, Config, EvidenceLine, MemoryResponse, Metrics,
  ReceiptResponse, ReceiptVerification, Report, SettlementReceipt, TimelineItem, VoiceReply,
} from "./types";
import type { PublicKeyCredentialCreationOptionsJSON, RegistrationResponseJSON, AuthenticationResponseJSON } from "@simplewebauthn/browser";

export const API = (process.env.NEXT_PUBLIC_LZ_API ?? "http://localhost:7300").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function call<T>(path: string, init?: { method?: "GET" | "POST"; body?: unknown; signal?: AbortSignal }): Promise<T> {
  let r: Response;
  try {
    r = await fetch(API + path, {
      method: init?.method ?? "GET",
      headers: init?.body !== undefined ? { "content-type": "application/json" } : undefined,
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
      signal: init?.signal,
    });
  } catch {
    throw new ApiError(0, "API unreachable. Is `pnpm api` running?");
  }
  const text = await r.text();
  let body: any = undefined;
  try {
    body = text ? JSON.parse(text) : undefined;
  } catch {
    /* non-JSON body */
  }
  if (!r.ok) throw new ApiError(r.status, body?.error ?? body?.message ?? `HTTP ${r.status}`);
  return body as T;
}

export const api = {
  // reads
  config: () => call<Config>("/v1/config"),
  agents: () => call<AgentDetail[]>("/v1/agents"),
  agent: (id: string) => call<AgentDetail>(`/v1/agents/${id}`),
  memory: (id: string) => call<MemoryResponse>(`/v1/agents/${id}/memory`),
  timeline: (id: string, limit = 100) => call<TimelineItem[]>(`/v1/agents/${id}/timeline?limit=${limit}`),
  batches: () => call<BatchRow[]>("/v1/batches"),
  receipt: (i: number) => call<ReceiptResponse>(`/v1/receipts/${i}`),
  verifyReceipt: (receipt: SettlementReceipt) => call<ReceiptVerification>("/v1/receipts/verify", { method: "POST", body: { receipt } }),
  metrics: () => call<Metrics>("/v1/metrics"),
  evidence: () => call<EvidenceLine[]>("/v1/evidence"),
  catalog: () => call<Catalog>("/v1/catalog"),
  report: (hash: string) => call<Report>(`/v1/reports/${hash}`),

  // owner
  registerOptions: (name: string) =>
    call<{ ticket: string; options: PublicKeyCredentialCreationOptionsJSON }>("/v1/owner/register/options", { method: "POST", body: { name } }),
  registerVerify: (body: { ticket: string; response: RegistrationResponseJSON; ownerPubkey: string; popSig: string }) =>
    call<{ ownerId: string; ownerKeyHash: `0x${string}` }>("/v1/owner/register/verify", { method: "POST", body }),

  // approvals
  prepareAction: (body: { ownerId: string; agentId: string; kind: ActionKind; args?: Record<string, string | string[]> }) =>
    call<Approval>("/v1/actions/prepare", { method: "POST", body }),
  prepareAgent: (body: { ownerId: string; name: string; profile: "demo" | "steady"; title: string; pages: number[]; depositQor: number }) =>
    call<Approval>("/v1/agents/prepare", { method: "POST", body }),
  submitApproval: (body: { approvalId: string; webauthn: AuthenticationResponseJSON; ownerSig: string }) =>
    call<{ ok: true; result: Record<string, unknown> }>("/v1/approvals/submit", { method: "POST", body }),

  // demo + voice
  kill: (agentId: string) => call<{ killed: string; at: string }>("/v1/demo/kill", { method: "POST", body: { agentId } }),
  voice: (text: string, agentId?: string) => call<VoiceReply>("/v1/voice/intent", { method: "POST", body: { text, agentId } }),
};
```

> `GET` requests send no `content-type`, so they are "simple" requests with no CORS preflight. `POST` sends JSON; `@fastify/cors` answers the preflight.

### F4.3 `lib/format.ts`

```ts
/** uqor string/bigint → "5.000 QOR". Exact (bigint), never floating point. */
export function qor(uqor: string | bigint | number | undefined, dp = 3): string {
  if (uqor === undefined || uqor === "") return "—";
  let v: bigint;
  try {
    v = BigInt(uqor);
  } catch {
    return "—";
  }
  const neg = v < 0n;
  if (neg) v = -v;
  const whole = v / 1_000_000n;
  const frac = (v % 1_000_000n).toString().padStart(6, "0").slice(0, dp);
  return `${neg ? "-" : ""}${whole.toLocaleString("en-US")}${dp > 0 ? "." + frac : ""} QOR`;
}

/** "0x1234…abcd" */
export function short(v: string, head = 6, tail = 4): string {
  if (!v) return "";
  if (v.length <= head + tail + 1) return v;
  return `${v.slice(0, head)}…${v.slice(-tail)}`;
}

export const num = (v: string | number | bigint | undefined) => (v === undefined ? "—" : BigInt(v).toLocaleString("en-US"));

/** blocks left in the lease (negative = expired by that many blocks) */
export function blocksLeft(leaseUntil: string, tip: string): number {
  return Number(BigInt(leaseUntil) - BigInt(tip));
}

export function ago(iso: string, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour12: false });

export function seconds(n: number | undefined): string {
  if (n === undefined || !Number.isFinite(n)) return "—";
  return `${n.toFixed(1)} s`;
}

export function median(xs: number[]): number | undefined {
  if (!xs.length) return undefined;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** QOR text → uqor bigint. Accepts "1", "1.5", "0.000001". Returns undefined if invalid. */
export function parseQor(text: string): bigint | undefined {
  const t = text.trim();
  if (!/^\d+(\.\d{1,6})?$/.test(t)) return undefined;
  const [w, f = ""] = t.split(".");
  return BigInt(w) * 1_000_000n + BigInt(f.padEnd(6, "0"));
}

export const isQorAddress = (a: string) => /^qor1[02-9ac-hj-np-z]{38,58}$/.test(a.trim());
```

### F4.4 `lib/status.ts` (one place decides what a status is called and coloured)

```ts
import type { AgentDetail, AgentSummary, BatchRow, HostState } from "./types";
import type { Tone } from "@/components/ui";
import { blocksLeft } from "./format";

export type AgentStatus = "Alive" | "Lease expired" | "Paused";
export function agentStatus(a: AgentSummary): { label: AgentStatus; tone: Tone } {
  if (a.paused) return { label: "Paused", tone: "muted" };
  if (a.alive) return { label: "Alive", tone: "ok" };
  return { label: "Lease expired", tone: "warn" };
}

export function leaseText(a: AgentDetail): string {
  if (a.paused) return "No lease while paused";
  const left = blocksLeft(a.leaseUntil, a.tip);
  if (left >= 0) return `Lease ends in ${left} block${left === 1 ? "" : "s"}`;
  return `Lease expired ${-left} block${left === -1 ? "" : "s"} ago`;
}

export function hostTone(s: HostState, slashed: boolean): Tone {
  if (slashed) return "bad";
  return { HOLDER: "ok", BACKUP: "muted", CANDIDATE: "info", FENCED: "warn", DOWN: "bad" }[s] as Tone;
}

export function batchTone(s: BatchRow["status"]): Tone {
  return ({ finalized: "ok", submitted: "info", challenged: "warn", rejected: "bad" } as Record<string, Tone>)[s] ?? "muted";
}

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
```

### F4.5 `hooks/usePoll.ts`

```ts
"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Calls `fn` now and then every `ms` while the tab is visible. Keeps the last good data on errors.
 * Pass `key` to restart (e.g. a route param). `ms = 0` fetches once.
 */
export function usePoll<T>(fn: () => Promise<T>, ms: number, key: unknown = null) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<Error>();
  const [loading, setLoading] = useState(true);
  const [nonce, setNonce] = useState(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = async () => {
      if (document.visibilityState === "visible" || data === undefined) {
        try {
          const d = await fnRef.current();
          if (!alive) return;
          setData(d);
          setError(undefined);
        } catch (e) {
          if (alive) setError(e as Error);
        } finally {
          if (alive) setLoading(false);
        }
      }
      if (alive && ms > 0) timer = setTimeout(tick, ms);
    };
    tick();
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ms, key, nonce]);

  const refresh = useCallback(() => setNonce((n) => n + 1), []);
  return { data, error, loading, refresh };
}
```

### F4.6 `hooks/useEvents.tsx` (replaces the F3 stub)

One `EventSource` for the whole app. The server sends **named** events, so we listen per type. The server replays the last 100 events on connect; we de-duplicate by `id`.

```tsx
"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { API } from "@/lib/api";
import { EVENT_TYPES, type LzEvent } from "@/lib/types";

type Listener = (e: LzEvent) => void;
type State = { events: LzEvent[]; connected: boolean; subscribe: (l: Listener) => () => void };
const Ctx = createContext<State>({ events: [], connected: false, subscribe: () => () => {} });
const KEEP = 300;

export function EventsProvider({ children }: { children: ReactNode }) {
  const [events, setEvents] = useState<LzEvent[]>([]);
  const [connected, setConnected] = useState(false);
  const seen = useRef(new Set<string>());
  const listeners = useRef(new Set<Listener>());

  useEffect(() => {
    const es = new EventSource(`${API}/v1/events`);
    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false); // EventSource reconnects by itself
    const onEvent = (m: MessageEvent<string>) => {
      let e: LzEvent;
      try {
        e = JSON.parse(m.data);
      } catch {
        return;
      }
      if (seen.current.has(e.id)) return;
      seen.current.add(e.id);
      setEvents((prev) => [e, ...prev].slice(0, KEEP));
      for (const l of listeners.current) l(e);
    };
    for (const t of EVENT_TYPES) es.addEventListener(t, onEvent as EventListener);
    return () => es.close();
  }, []);

  const subscribe = (l: Listener) => {
    listeners.current.add(l);
    return () => {
      listeners.current.delete(l);
    };
  };
  return <Ctx.Provider value={{ events, connected, subscribe }}>{children}</Ctx.Provider>;
}

/** All recent events (newest first), optionally for one agent. */
export function useEvents(agentId?: string) {
  const s = useContext(Ctx);
  const events = agentId ? s.events.filter((e) => !e.agentId || e.agentId.toLowerCase() === agentId.toLowerCase()) : s.events;
  return { events, connected: s.connected };
}

/** Run `fn` for every new event (not for the initial replay order guarantees; only arrival order). */
export function useOnEvent(fn: Listener) {
  const s = useContext(Ctx);
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => s.subscribe((e) => ref.current(e)), [s]);
}
```

### F4.7 Unit tests `test/format.test.ts`

```ts
import { describe, expect, it } from "vitest";
import { blocksLeft, median, parseQor, qor, short, isQorAddress } from "@/lib/format";

describe("format", () => {
  it("qor is exact", () => {
    expect(qor("5000000")).toBe("5.000 QOR");
    expect(qor("100000")).toBe("0.100 QOR");
    expect(qor("1234567890123")).toBe("1,234,567.890 QOR");
    expect(qor(undefined)).toBe("—");
  });
  it("parseQor round-trips and rejects junk", () => {
    expect(parseQor("1.5")).toBe(1_500_000n);
    expect(parseQor("0.000001")).toBe(1n);
    expect(parseQor("1.0000001")).toBeUndefined();
    expect(parseQor("-1")).toBeUndefined();
    expect(parseQor("abc")).toBeUndefined();
  });
  it("short", () => {
    expect(short("0x1234567890abcdef")).toBe("0x1234…cdef");
    expect(short("0x12")).toBe("0x12");
  });
  it("blocksLeft", () => {
    expect(blocksLeft("110", "100")).toBe(10);
    expect(blocksLeft("100", "103")).toBe(-3);
  });
  it("median", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    expect(median([])).toBeUndefined();
  });
  it("qor addresses", () => {
    expect(isQorAddress("qor15yk64u7zc9g9k2yr2wmzeva5qgwxps6yjecvvu")).toBe(true);
    expect(isQorAddress("cosmos15yk64u7zc9g9k2yr2wmzeva5qgwxps6yjecvvu")).toBe(false);
  });
});
```

### F4.8 Contract check `scripts/contract.mjs`

Runs against the **live** API. Each phase adds the checks for the endpoints its page uses. `npm run check -- N` runs every check with phase ≤ N.

```js
// node scripts/contract.mjs <phase>
const API = (process.env.NEXT_PUBLIC_LZ_API ?? process.env.LZ_API ?? "http://localhost:7300").replace(/\/$/, "");
const upto = Number(process.argv[2] ?? 18);

const get = async (p) => {
  const r = await fetch(API + p);
  if (!r.ok) throw new Error(`${p} → HTTP ${r.status}`);
  return r.json();
};
const post = async (p, body) => {
  const r = await fetch(API + p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const must = (cond, msg) => { if (!cond) throw new Error(msg); };
const hex32 = (v) => typeof v === "string" && /^0x[0-9a-f]{64}$/i.test(v);
const isStrNum = (v) => typeof v === "string" && /^-?\d+$/.test(v);
const keys = (o, ks, where) => ks.forEach((k) => must(k in o, `${where}: missing "${k}"`));

const CHECKS = [
  [4, "config", async () => {
    const c = await get("/v1/config");
    keys(c, ["chainId", "evmChainId", "rollupId", "control", "explorer", "hosts"], "config");
    must(c.hosts.length === 5, `config.hosts: expected 5, got ${c.hosts.length}`);
  }],
  [4, "agents list", async () => {
    const a = await get("/v1/agents");
    must(Array.isArray(a), "agents not an array");
    if (a.length) keys(a[0], ["agentId", "name", "epoch", "holderRole", "alive", "paused", "leaseUntil", "tip", "walletBalance"], "agent");
  }],
  [4, "batches", async () => {
    const b = await get("/v1/batches");
    must(Array.isArray(b), "batches not an array");
    if (b.length) keys(b[0], ["index", "status", "txCount", "inboxStart", "inboxEnd", "stateRoot", "submittedAt", "finalizedAt"], "batch");
  }],
  [4, "metrics", async () => keys(await get("/v1/metrics"), ["resurrections", "timing", "liveResurrectionGate"], "metrics")],
  [4, "evidence", async () => must(Array.isArray(await get("/v1/evidence")), "evidence not an array")],
  [4, "events (SSE)", async () => {
    const ctl = new AbortController();
    const r = await fetch(API + "/v1/events", { signal: ctl.signal });
    const ct = r.headers.get("content-type") ?? "";
    ctl.abort();
    must(ct.startsWith("text/event-stream"), `events content-type ${ct}`);
  }],
  [7, "agent detail", async () => {
    const a = await get("/v1/agents");
    must(a.length > 0, "no agents: run genesis first (backend P23)");
    const d = await get(`/v1/agents/${a.at(-1).agentId}`);
    keys(d, ["ownerKeyHash", "hosts", "wallet", "threshold", "leaseBlocks", "graceBlocks", "resurrections", "suspicious"], "agent detail");
    must(hex32(d.ownerKeyHash), "ownerKeyHash missing: apply F0");
    must(d.hosts.length === 5, "expected 5 hosts");
    must(isStrNum(d.tip) && isStrNum(d.leaseUntil), "tip/leaseUntil must be numeric strings");
  }],
  [10, "catalog", async () => {
    const c = await get("/v1/catalog");
    keys(c, ["provider", "priceUqor", "pages"], "catalog");
    must(c.pages.length > 0, "catalog has no pages");
  }],
  [11, "memory", async () => {
    const a = await get("/v1/agents");
    const m = await get(`/v1/agents/${a.at(-1).agentId}/memory`);
    must(Array.isArray(m.nodes), "memory.nodes not an array");
    if (m.nodes.length) keys(m.nodes[0], ["id", "kind", "parents", "preview", "flags", "step"], "memory node");
  }],
  [12, "timeline", async () => {
    const a = await get("/v1/agents");
    const t = await get(`/v1/agents/${a.at(-1).agentId}/timeline?limit=5`);
    must(Array.isArray(t), "timeline not an array");
    if (t.length) keys(t[0], ["seq", "height", "kind", "posterRole", "summary"], "timeline item");
  }],
  [13, "receipt", async () => {
    const b = await get("/v1/batches");
    const ok = b.find((x) => x.status !== "rejected");
    must(ok, "no non-rejected batch yet");
    const r = await get(`/v1/receipts/${ok.index}`);
    keys(r, ["receipt", "verification"], "receipt response");
    keys(r.verification, ["valid", "mode", "checks"], "verification");
  }],
  [16, "voice", async () => {
    const r = await post("/v1/voice/intent", { text: "how is my agent?" });
    must(r.status === 200 && typeof r.body.say === "string", "voice status intent failed");
    const w = await post("/v1/voice/intent", { text: "withdraw my earnings" });
    must(w.body.intent === "withdraw" && w.body.proposal, "withdraw must come back as a proposal");
  }],
];

let failed = 0;
for (const [phase, name, fn] of CHECKS) {
  if (phase > upto) continue;
  try {
    await fn();
    console.log(`  ✓ [F${phase}] ${name}`);
  } catch (e) {
    failed++;
    console.log(`  ✗ [F${phase}] ${name}: ${e.message}`);
  }
}
if (failed) process.exit(1);
```

### F4 checks

```bash
npm run check -- 4
```

**Exit:** unit tests pass; the contract prints six ✓ lines (`config`, `agents list`, `batches`, `metrics`, `evidence`, `events (SSE)`); build passes.


---

## Phase F5 — Page `/` Live

**Purpose:** the page judges open first. It shows one agent running right now, the host it is on, how long its lease has left, and a button that stops that host. Then it shows the agent coming back on another host, measured in the browser and confirmed on chain.

**Layout (top to bottom):**
1. Title + one-sentence description.
2. **Stage** (left, wide): agent name, status, holder host, epoch, lease bar, heartbeat dot, wallet balance, task step. The **Stop {holder}** button (orange). After you press it: a live seconds counter, then "Back on HOST_X after N s".
3. **Recoveries** (right): count of resurrections on chain for this agent; median time from the backend's measured runs (gate p25); last three takeovers with tx links.
4. **Hosts** strip: five hosts with state, rank, bond.
5. **Live events**: the SSE feed, newest first, with the narration sentence.

**States:**

| State | What shows |
|---|---|
| Loading | skeletons in the stage and strip |
| API offline | `LoadError` with retry; header already shows "API offline" |
| No agents | Empty: "No agent yet." + "Create an agent" (link to `/agents/new`) |
| Paused | status "Paused", Stop button disabled with the reason "Paused agents hold no lease." |
| Lease expired (not by us) | amber status, text "Backups are checking the lease." |
| After Stop | counter `00.0 s` running; status text from events ("HOST_C saw the lease expire…") |
| Back | green line "Back on HOST_D after 31.4 s (measured in this browser)" + takeover tx link |
| 429 | note: the API's cooldown message, verbatim |

### F5.1 Agent components `components/agent/parts.tsx`

```tsx
"use client";
import { useState } from "react";
import type { AgentDetail } from "@/lib/types";
import { Badge } from "@/components/ui";
import { agentStatus, hostTone, leaseText } from "@/lib/status";
import { blocksLeft, qor } from "@/lib/format";
import { useOnEvent } from "@/hooks/useEvents";

export function StatusBadge({ agent }: { agent: AgentDetail }) {
  const s = agentStatus(agent);
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

/** Remaining lease as a bar: full at a fresh heartbeat, empty at expiry. */
export function LeaseBar({ agent }: { agent: AgentDetail }) {
  const total = Number(agent.leaseBlocks) || 1;
  const left = blocksLeft(agent.leaseUntil, agent.tip);
  const pct = agent.paused ? 0 : Math.max(0, Math.min(100, (left / total) * 100));
  const tone = agent.paused ? "" : left < 0 ? "bad" : left <= Math.ceil(total / 4) ? "warn" : "";
  return (
    <div className="stack" style={{ gap: 6 }}>
      <div className={`bar ${tone}`} role="meter" aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.max(0, left)} aria-label="Lease remaining">
        <span style={{ width: `${pct}%` }} />
      </div>
      <span className="xs muted">{leaseText(agent)}</span>
    </div>
  );
}

/** Pulses once for every heartbeat event of this agent. */
export function Heartbeat({ agentId, alive }: { agentId: string; alive: boolean }) {
  const [n, setN] = useState(0);
  useOnEvent((e) => {
    if (e.type === "heartbeat" && e.agentId?.toLowerCase() === agentId.toLowerCase()) setN((x) => x + 1);
  });
  return <span key={n} className={`pulse ${alive ? (n ? "beat" : "") : "warn"}`} aria-label={alive ? "Heartbeating" : "No heartbeat"} />;
}

export function HostStrip({ agent }: { agent: AgentDetail }) {
  return (
    <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))" }}>
      {agent.hosts.map((h) => (
        <div key={h.role} className="stat">
          <div className="row-between">
            <span className="label">{h.role}</span>
            <Badge tone={hostTone(h.state, h.slashed)}>{h.slashed ? "Slashed" : h.state === "HOLDER" ? "Holder" : cap(h.state)}</Badge>
          </div>
          <span className="sub">
            rank {h.rank < 0 ? "—" : h.rank} · bond {qor(h.bond, 1)}
          </span>
        </div>
      ))}
    </div>
  );
}

const cap = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();
```

### F5.2 `components/feed/EventFeed.tsx`

```tsx
"use client";
import type { LzEvent } from "@/lib/types";
import { Badge, Empty, type Tone } from "@/components/ui";
import { clock } from "@/lib/format";

const TONE: Partial<Record<LzEvent["type"], Tone>> = {
  heartbeat: "muted",
  checkpoint: "info",
  "lease-expired": "warn",
  "takeover-requested": "warn",
  approval: "info",
  resurrected: "ok",
  surgery: "signal",
  "owner-action": "signal",
  slash: "bad",
  incident: "warn",
  genesis: "ok",
};

export function EventFeed({ events, limit = 25, hideHeartbeats = false }: { events: LzEvent[]; limit?: number; hideHeartbeats?: boolean }) {
  const list = (hideHeartbeats ? events.filter((e) => e.type !== "heartbeat") : events).slice(0, limit);
  if (!list.length) return <Empty title="No events yet.">Events appear here as the chain records them.</Empty>;
  return (
    <ul className="feed" aria-live="polite">
      {list.map((e) => (
        <li key={e.id}>
          <span className="mono xs dim">{clock(e.t)}</span>
          <span>
            <Badge tone={e.type === "batch" && String(e.data.status) === "rejected" ? "bad" : TONE[e.type]}>{e.type}</Badge>
          </span>
          <span className="say">{e.say}</span>
        </li>
      ))}
    </ul>
  );
}
```

### F5.3 `hooks/useQuery.ts` (read `?x=` without `useSearchParams`)

`useSearchParams` forces a Suspense boundary in static builds. These pages only need the value after mount, so read `location.search` in an effect.

```ts
"use client";
import { useEffect, useState } from "react";

export function useQueryParam(name: string): string | null {
  const [v, setV] = useState<string | null>(null);
  useEffect(() => {
    setV(new URLSearchParams(window.location.search).get(name));
  }, [name]);
  return v;
}
```

### F5.4 `app/page.tsx`

```tsx
"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { AgentDetail } from "@/lib/types";
import { usePoll } from "@/hooks/usePoll";
import { useEvents, useOnEvent } from "@/hooks/useEvents";
import { useQueryParam } from "@/hooks/useQuery";
import { Btn, Empty, LoadError, Note, Panel, Skeleton, Stat } from "@/components/ui";
import { TxLink } from "@/components/ui/TxLink";
import { HostStrip, Heartbeat, LeaseBar, StatusBadge } from "@/components/agent/parts";
import { EventFeed } from "@/components/feed/EventFeed";
import { median, num, qor, seconds } from "@/lib/format";

type Kill =
  | { phase: "idle" }
  | { phase: "sending" }
  | { phase: "waiting"; role: string; t0: number; epoch0: bigint }
  | { phase: "back"; role: string; newHolder: string; secs: number; tx?: string }
  | { phase: "error"; message: string };

export default function LivePage() {
  const wanted = useQueryParam("agent");
  const list = usePoll(api.agents, 5_000);
  const agentId = useMemo(() => {
    const a = list.data ?? [];
    return (wanted && a.find((x) => x.agentId === wanted)?.agentId) || a.at(-1)?.agentId;
  }, [list.data, wanted]);
  const detail = usePoll(() => (agentId ? api.agent(agentId) : Promise.resolve(undefined)), 3_000, agentId);
  const metrics = usePoll(api.metrics, 10_000);
  const { events } = useEvents(agentId);

  const [kill, setKill] = useState<Kill>({ phase: "idle" });
  const [now, setNow] = useState(Date.now());
  const killRef = useRef<HTMLButtonElement>(null);
  const focusKill = useQueryParam("kill");
  useEffect(() => {
    if (focusKill) killRef.current?.focus();
  }, [focusKill, detail.data]);

  // live counter while waiting
  useEffect(() => {
    if (kill.phase !== "waiting") return;
    const t = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(t);
  }, [kill.phase]);

  // refresh immediately on the events that change the stage
  useOnEvent((e) => {
    if (!agentId || e.agentId?.toLowerCase() !== agentId.toLowerCase()) return;
    if (["resurrected", "lease-expired", "takeover-requested", "owner-action"].includes(e.type)) detail.refresh();
  });

  // detect the comeback: epoch moved past the one we killed, and the new holder is heartbeating
  const a = detail.data;
  useEffect(() => {
    if (kill.phase !== "waiting" || !a) return;
    if (BigInt(a.epoch) > kill.epoch0 && a.alive) {
      const last = a.resurrections.at(-1);
      setKill({ phase: "back", role: kill.role, newHolder: a.holderRole, secs: (Date.now() - kill.t0) / 1000, tx: last?.takeoverTx });
    }
  }, [a, kill]);

  const stop = async () => {
    if (!a) return;
    setKill({ phase: "sending" });
    try {
      const r = await api.kill(a.agentId);
      setKill({ phase: "waiting", role: r.killed, t0: Date.now(), epoch0: BigInt(a.epoch) });
    } catch (e) {
      setKill({ phase: "error", message: e instanceof ApiError ? e.message : String(e) });
    }
  };

  const timing = (metrics.data?.timing ?? []).filter((t) => !agentId || t.agentId === agentId).map((t) => t.tResumeSec);
  const med = median(timing);

  if (list.error && !list.data) return <LoadError error={list.error} retry={list.refresh} />;

  return (
    <>
      <title>Live · LAZARUS</title>
      <div className="page-head">
        <div>
          <h1>An AI agent that survives losing its machine.</h1>
          <p className="lede">
            Everything on this page is read from QoreChain testnet. Stop the host the agent runs on: the other hosts confirm it is gone, rebuild its key
            from sealed shares and resume its work from the last checkpoint.
          </p>
        </div>
      </div>

      {list.loading && !list.data ? (
        <div className="grid grid-2">
          <Skeleton h={320} />
          <Skeleton h={320} />
        </div>
      ) : !agentId ? (
        <Empty title="No agent yet." action={<Link className="btn primary" href="/agents/new">Create an agent</Link>}>
          Create one to start. It needs an owner passkey on this device.
        </Empty>
      ) : (
        <div className="grid" style={{ gridTemplateColumns: "minmax(0, 2fr) minmax(0, 1fr)" }}>
          <Panel
            title={
              <div className="row">
                {a && <Heartbeat agentId={a.agentId} alive={a.alive} />}
                <h3>{a?.name ?? "…"}</h3>
                {a && <StatusBadge agent={a} />}
              </div>
            }
            aside={a && <Link className="btn sm ghost" href={`/agents/${a.agentId}`}>Open agent</Link>}
          >
            {!a ? (
              <Skeleton h={240} />
            ) : (
              <div className="stack-l">
                <div className="row" style={{ alignItems: "flex-end", gap: 24 }}>
                  <div className="stack" style={{ gap: 4 }}>
                    <span className="label">Running on</span>
                    <span className="led">{a.holderRole}</span>
                  </div>
                  <div className="stack" style={{ gap: 4 }}>
                    <span className="label">Epoch</span>
                    <span className="led">{a.epoch}</span>
                  </div>
                </div>
                <LeaseBar agent={a} />
                <div className="grid grid-3">
                  <Stat label="Wallet" value={qor(a.walletBalance)} />
                  <Stat label="Task step" value={`${a.step}${a.done ? " · done" : ""}`} />
                  <Stat label="Chain height" value={num(a.tip)} mono />
                </div>

                <div className="stack">
                  {kill.phase === "waiting" ? (
                    <div className="stack">
                      <span className="led" aria-live="off">{((now - kill.t0) / 1000).toFixed(1)} s</span>
                      <span className="muted small">
                        {kill.role} is down. {events.find((e) => e.type !== "heartbeat")?.say ?? "Waiting for the lease to expire."}
                      </span>
                    </div>
                  ) : kill.phase === "back" ? (
                    <Note tone="ok">
                      <div className="stack" style={{ gap: 4 }}>
                        <span>
                          Back on <b>{kill.newHolder}</b> after {seconds(kill.secs)} (measured in this browser).
                        </span>
                        {kill.tx && (
                          <span className="row xs">
                            Takeover <TxLink hash={kill.tx} />
                          </span>
                        )}
                      </div>
                    </Note>
                  ) : null}
                  {kill.phase === "error" && <Note tone="bad">{kill.message}</Note>}
                  <div className="row">
                    <Btn
                      ref={killRef}
                      variant="signal"
                      size="big"
                      onClick={stop}
                      busy={kill.phase === "sending"}
                      disabled={a.paused || !a.alive || kill.phase === "waiting"}
                    >
                      Stop {a.holderRole}
                    </Btn>
                    <span className="xs dim">
                      {a.paused
                        ? "Paused agents hold no lease."
                        : !a.alive
                          ? "The lease has already expired. Backups are checking."
                          : "Ends the host process. It restarts later as a backup."}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </Panel>

          <Panel title="Recoveries">
            {!a ? (
              <Skeleton h={240} />
            ) : (
              <div className="stack-l">
                <div className="grid grid-2">
                  <Stat label="On chain" value={a.resurrections.length} sub="takeovers recorded" />
                  <Stat label="Median" value={seconds(med)} sub={timing.length ? `kill → resumed, ${timing.length} measured run${timing.length === 1 ? "" : "s"}` : "no measured runs yet"} />
                </div>
                {a.resurrections.length === 0 ? (
                  <p className="small muted">No takeover yet for this agent.</p>
                ) : (
                  <ul className="feed">
                    {a.resurrections.slice(-3).reverse().map((r) => (
                      <li key={r.takeoverTx} style={{ gridTemplateColumns: "80px 1fr" }}>
                        <span className="mono xs dim">epoch {r.newEpoch}</span>
                        <span className="stack" style={{ gap: 2 }}>
                          <span className="small">
                            {r.oldHost} → {r.newHost}
                          </span>
                          <TxLink hash={r.takeoverTx} />
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </Panel>
        </div>
      )}

      {a && (
        <Panel title="Hosts">
          <HostStrip agent={a} />
        </Panel>
      )}

      {agentId && (
        <Panel title="Live events" aside={<span className="xs dim">newest first</span>}>
          <EventFeed events={events} limit={25} hideHeartbeats />
        </Panel>
      )}
    </>
  );
}
```

> `Btn` receives `ref` for the `?kill=1` focus. In React 19 `ref` is a normal prop for function components; `Btn` declares it and spreads it onto `<button>`, so no `forwardRef` is needed.

### F5.5 Responsive rule for the stage

Add to `globals.css` (end of the layout section). The two-column stage stacks on narrow screens:

```css
@media (max-width: 960px) {
  .page > .grid[style*="2fr"] {
    grid-template-columns: 1fr !important;
  }
}
```

### F5 checks

```bash
npm run check -- 5
```

Manual (backend running, one demo-profile agent alive):
- [ ] The stage shows the right holder role and epoch (compare with `curl localhost:7300/v1/agents | jq '.[-1] | {holderRole, epoch}'`).
- [ ] The heartbeat dot pulses roughly every 8 s (demo profile). The lease bar refills on each pulse.
- [ ] Press **Stop HOST_x**. The counter runs. Feed lines appear in order: lease expired → takeover requested → approvals → resurrected. The stage switches to the new holder with "Back on … after N s" and a takeover tx link that opens on the explorer.
- [ ] Press Stop again within 90 s: the note shows the API's cooldown message.
- [ ] Pause the agent (CLI: `pnpm owner --action pause`): the button disables and says why.
- [ ] Resize to phone width: the stage stacks above Recoveries; the dock stays usable.

---

## Phase F6 — Page `/agents`

**Purpose:** every agent, its state, and whether *this browser's owner key* controls it.

**Columns:** Name · Status · Holder · Epoch · Takeovers · Wallet · Profile · Owner (`Yours` / `Other owner`).
**Row click:** opens `/agents/[id]`. **Button:** "New agent" (needs an owner; otherwise a link to `/owner`).

### F6.1 `app/agents/page.tsx`

```tsx
"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { usePoll } from "@/hooks/usePoll";
import { useOwner } from "@/hooks/useOwner";
import { Badge, Empty, LoadError, Panel, Skeleton } from "@/components/ui";
import { StatusBadge } from "@/components/agent/parts";
import { qor } from "@/lib/format";

export default function AgentsPage() {
  const router = useRouter();
  const { owner } = useOwner();
  const { data, error, loading, refresh } = usePoll(api.agents, 5_000);

  return (
    <>
      <title>Agents · LAZARUS</title>
      <div className="page-head">
        <div>
          <h1>Agents</h1>
          <p className="lede">Each agent has one holder at a time, four backups, and a wallet only it can spend.</p>
        </div>
        {owner ? (
          <Link className="btn primary" href="/agents/new">New agent</Link>
        ) : (
          <Link className="btn" href="/owner">Set up owner to create agents</Link>
        )}
      </div>

      {error && !data && <LoadError error={error} retry={refresh} />}
      {loading && !data ? (
        <Skeleton h={240} />
      ) : data && data.length === 0 ? (
        <Empty title="No agent yet." action={owner ? <Link className="btn primary" href="/agents/new">New agent</Link> : undefined}>
          Agents you create appear here with their live state.
        </Empty>
      ) : (
        data && (
          <Panel className="flush">
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Status</th>
                    <th>Holder</th>
                    <th className="num">Epoch</th>
                    <th className="num">Takeovers</th>
                    <th className="num">Wallet</th>
                    <th>Profile</th>
                    <th>Owner</th>
                  </tr>
                </thead>
                <tbody>
                  {[...data].reverse().map((a) => (
                    <tr key={a.agentId} className="clickable" onClick={() => router.push(`/agents/${a.agentId}`)}>
                      <td>
                        <Link href={`/agents/${a.agentId}`}>{a.name}</Link>
                      </td>
                      <td>
                        <StatusBadge agent={a} />
                      </td>
                      <td className="mono">{a.holderRole}</td>
                      <td className="num mono">{a.epoch}</td>
                      <td className="num mono">{a.resurrections.length}</td>
                      <td className="num">{qor(a.walletBalance)}</td>
                      <td className="muted">{a.profile}</td>
                      <td>
                        {owner && owner.ownerKeyHash.toLowerCase() === a.ownerKeyHash.toLowerCase() ? (
                          <Badge tone="signal" plain>Yours</Badge>
                        ) : (
                          <span className="dim small">Other owner</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        )
      )}
    </>
  );
}
```

> `useOwner()` is the F3 stub until F8, so the Owner column shows "Other owner" for every row until then. Expected.

### F6 checks

```bash
npm run check -- 6
```

Manual:
- [ ] Every agent from `curl localhost:7300/v1/agents` appears, newest first.
- [ ] Clicking a row opens `/agents/<id>` (404 until F7, expected).
- [ ] With the API stopped: the red load error with Retry.

---

## Phase F7 — Page `/agents/[id]` (overview, read-only)

**Purpose:** everything about one agent, all from chain state.

**Layout:**
- **Agent header** (shared with Memory and Timeline): name, status, profile, agent id, tabs *Overview · Memory · Timeline*.
- **Stats row (6):** Holder · Epoch · Lease (blocks left) · Wallet · Task step · Quorum (`t of 5`).
- **Suspicious source alert** if the agent flagged one: preview + "Review in Memory".
- **Hosts** table: role, state, rank, bond, slashed.
- **Last heartbeat / last checkpoint** panel.
- **Takeovers** table: epoch, from → to, height, tx.
- **Owner controls** (added in F9).

### F7.1 Agent context

The layout polls the agent once and shares it with the three tab pages. The context lives in its own file: Next.js rejects a `layout.tsx` that exports anything except the layout itself.

`components/agent/AgentContext.tsx`:

```tsx
"use client";
import { createContext, useContext } from "react";
import type { AgentDetail } from "@/lib/types";

export type AgentCtxValue = { agent?: AgentDetail; refresh: () => void; isOwner: boolean };
export const AgentCtx = createContext<AgentCtxValue>({ refresh: () => {}, isOwner: false });
export const useAgent = () => useContext(AgentCtx);
```

`app/agents/[id]/layout.tsx`:

```tsx
"use client";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { api } from "@/lib/api";
import { usePoll } from "@/hooks/usePoll";
import { useOnEvent } from "@/hooks/useEvents";
import { useOwner } from "@/hooks/useOwner";
import { Badge, Hash, LoadError, Skeleton } from "@/components/ui";
import { StatusBadge } from "@/components/agent/parts";
import { AgentCtx } from "@/components/agent/AgentContext";

export default function AgentLayout({ children }: { children: ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const path = usePathname();
  const { owner } = useOwner();
  const { data, error, refresh } = usePoll(() => api.agent(id), 3_000, id);
  useOnEvent((e) => {
    if (e.agentId?.toLowerCase() === id.toLowerCase() && e.type !== "heartbeat") refresh();
  });
  const isOwner = !!(owner && data && owner.ownerKeyHash.toLowerCase() === data.ownerKeyHash.toLowerCase());
  const tab = (href: string, label: string) => (
    <Link href={href} aria-current={path === href ? "page" : undefined}>
      {label}
    </Link>
  );

  if (error && !data) return <LoadError error={error} retry={refresh} />;
  return (
    <AgentCtx.Provider value={{ agent: data, refresh, isOwner }}>
      <div className="stack">
        {data ? (
          <div className="page-head">
            <div className="stack" style={{ gap: 6 }}>
              <div className="row">
                <h1>{data.name}</h1>
                <StatusBadge agent={data} />
                <Badge plain>{data.profile}</Badge>
                {isOwner && <Badge tone="signal" plain>Yours</Badge>}
              </div>
              <Hash value={data.agentId} head={10} tail={8} />
            </div>
          </div>
        ) : (
          <Skeleton h={72} />
        )}
        <nav className="tabs" aria-label="Agent">
          {tab(`/agents/${id}`, "Overview")}
          {tab(`/agents/${id}/memory`, "Memory")}
          {tab(`/agents/${id}/timeline`, "Timeline")}
        </nav>
      </div>
      {children}
    </AgentCtx.Provider>
  );
}
```

> An unknown id makes the API throw on the contract read. The load error then shows the API's message with Retry. That is correct: there is no agent to show.

### F7.2 `components/agent/HostTable.tsx`

```tsx
"use client";
import type { AgentDetail } from "@/lib/types";
import { Badge } from "@/components/ui";
import { hostTone } from "@/lib/status";
import { qor, short } from "@/lib/format";

export function HostTable({ agent }: { agent: AgentDetail }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Host</th>
            <th>State</th>
            <th className="num">Rank</th>
            <th className="num">Bond</th>
            <th>Address</th>
          </tr>
        </thead>
        <tbody>
          {agent.hosts.map((h) => (
            <tr key={h.role}>
              <td className="mono">{h.role}</td>
              <td>
                <Badge tone={hostTone(h.state, h.slashed)}>{h.slashed ? "Slashed" : h.state.charAt(0) + h.state.slice(1).toLowerCase()}</Badge>
              </td>
              <td className="num mono">{h.rank < 0 ? "—" : h.rank}</td>
              <td className="num">{qor(h.bond, 1)}</td>
              <td className="mono xs dim">{short(h.evm, 8, 6)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

### F7.3 `app/agents/[id]/page.tsx` (overview)

```tsx
"use client";
import Link from "next/link";
import { useAgent } from "@/components/agent/AgentContext";
import { Note, Panel, Skeleton, Stat } from "@/components/ui";
import { BlockLink, TxLink } from "@/components/ui/TxLink";
import { HostTable } from "@/components/agent/HostTable";
import { LeaseBar } from "@/components/agent/parts";
import { blocksLeft, num, qor } from "@/lib/format";
import { OwnerControls } from "@/components/agent/OwnerControls";

export default function AgentOverview() {
  const { agent: a } = useAgent();
  if (!a) return <Skeleton h={400} />;
  const left = blocksLeft(a.leaseUntil, a.tip);

  return (
    <>
      <title>{`${a.name} · LAZARUS`}</title>
      <div className="grid grid-6">
        <Stat label="Holder" value={a.holderRole} mono />
        <Stat label="Epoch" value={a.epoch} mono />
        <Stat label="Lease" value={a.paused ? "—" : `${left} blk`} sub={`of ${a.leaseBlocks}, grace ${a.graceBlocks}`} />
        <Stat label="Wallet" value={qor(a.walletBalance)} />
        <Stat label="Task step" value={a.step} sub={a.done ? "report written" : "in progress"} />
        <Stat label="Quorum" value={`${a.threshold} of ${a.hosts.length}`} sub="approvals to take over" />
      </div>

      {a.suspicious.length > 0 && (
        <Panel className="alert" title="Suspicious source in memory" aside={<Link className="btn sm" href={`/agents/${a.agentId}/memory`}>Review in Memory</Link>}>
          <div className="stack">
            {a.suspicious.map((s) => (
              <p key={s.nodeId} className="small muted">
                “{s.preview}”
              </p>
            ))}
            <p className="xs dim">The agent flagged this text as an instruction it should not follow. Surgical Rewind removes it and everything derived from it.</p>
          </div>
        </Panel>
      )}

      <div className="grid grid-2">
        <Panel title="Lease and checkpoints">
          <div className="stack-l">
            <LeaseBar agent={a} />
            <dl className="kv">
              <dt>Last heartbeat</dt>
              <dd>
                {a.lastHeartbeat ? (
                  <>
                    seq <span className="mono">{a.lastHeartbeat.seq}</span> by <span className="mono">{a.lastHeartbeat.host}</span> at block{" "}
                    <BlockLink height={a.lastHeartbeat.height} />
                  </>
                ) : (
                  "none in this epoch yet"
                )}
              </dd>
              <dt>Last checkpoint</dt>
              <dd>
                {a.lastCheckpoint ? (
                  <>
                    step {a.lastCheckpoint.step}, seq <span className="mono">{a.lastCheckpoint.seq}</span> at block <BlockLink height={a.lastCheckpoint.height} />
                  </>
                ) : (
                  "none yet"
                )}
              </dd>
              <dt>Chain height</dt>
              <dd className="mono">{num(a.tip)}</dd>
              <dt>Agent wallet</dt>
              <dd className="mono xs">{a.wallet}</dd>
            </dl>
          </div>
        </Panel>

        <Panel title="Takeovers">
          {a.resurrections.length === 0 ? (
            <p className="small muted">No takeover yet. Stop the holder on the Live page to see one.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th className="num">Epoch</th>
                    <th>From → to</th>
                    <th className="num">Block</th>
                    <th>Tx</th>
                  </tr>
                </thead>
                <tbody>
                  {[...a.resurrections].reverse().map((r) => (
                    <tr key={r.takeoverTx}>
                      <td className="num mono">{r.newEpoch}</td>
                      <td className="mono small">
                        {r.oldHost} → {r.newHost}
                      </td>
                      <td className="num">
                        <BlockLink height={r.height} />
                      </td>
                      <td>
                        <TxLink hash={r.takeoverTx} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>

      <Panel title="Hosts" className="flush">
        <HostTable agent={a} />
      </Panel>

      <OwnerControls agent={a} />

      {a.paused && <Note>Paused: no heartbeats are posted and nothing is spent until the owner resumes it.</Note>}
    </>
  );
}
```

Until F9, create `components/agent/OwnerControls.tsx` as:

```tsx
"use client";
import type { AgentDetail } from "@/lib/types";
export function OwnerControls(_: { agent: AgentDetail }) {
  return null;
}
```

### F7 checks

```bash
npm run check -- 7
```

Manual:
- [ ] `/agents/<id>` shows all six stats; values match `curl localhost:7300/v1/agents/<id>`.
- [ ] The tabs show Overview selected (Memory and Timeline 404 until F11/F12).
- [ ] After a takeover (Live page), the Takeovers table gains a row within ~3 s without reloading.
- [ ] On an agent whose page-4 source was flagged, the amber "Suspicious source" panel appears.

---

## Phase F8 — Owner identity (passkey → ML-DSA-87) and page `/owner`

**Purpose:** make this device the agent's owner. One passkey (Touch ID) produces two things:
1. a **WebAuthn credential**: the API checks it on every action (human presence, user verification required);
2. through the passkey's **PRF extension**, 32 secret bytes that seed the **ML-DSA-87 owner key**. Hosts and the contract trust only this key.

The secret key exists only in memory for the few milliseconds of one signature, and is re-derived from the passkey each time. `localStorage` stores only public facts: `ownerId`, name, `ownerKeyHash`, credential id.

### How the pieces line up with the backend (do not change one side only)

| Item | Frontend | Backend (`services/api/src/owner.ts`) |
|---|---|---|
| Owner key | `mldsa87.keygen(prf[0..32])` from `@qorechain/pqc` | stored `pubkey`, verified with `pqcVerify` (`@qorechain/sdk`); same bytes (checked in `test/owner.test.ts`) |
| Proof of possession | `sign(sk, keccak256("lazarus/owner-pop/v1|" + credential.id))` | `popDigest(cred.id)`, same string |
| Action approval | WebAuthn `challenge` = action digest; `ownerSig` = `sign(sk, digest)` | `prepareApproval` sets challenge = digest; `submit` verifies both |
| PRF salt | `keccak256("lazarus/owner-key/v1")` = `0x8a6c1e2a…ba8e` | not used (the server never sees PRF output) |

**PRF output is stripped** from every WebAuthn response before it is sent to the API (`clientExtensionResults` is replaced with `{}`).

### F8.1 `lib/owner.ts`

```ts
import { mldsa87 } from "@qorechain/pqc";
import { bytesToHex, hexToBytes, keccak256, toBytes, type Hex } from "viem";

/** Fixed PRF salt: the same passkey always yields the same owner key. */
export const PRF_SALT: Uint8Array = hexToBytes(keccak256(toBytes("lazarus/owner-key/v1")));

/** Must equal the backend's popDigest (services/api/src/owner.ts). */
export const popDigest = (credentialId: string): Hex => keccak256(toBytes(`lazarus/owner-pop/v1|${credentialId}`));

export interface OwnerKey {
  publicKey: Uint8Array; // 2,592 bytes
  secretKey: Uint8Array; // 4,896 bytes. Wipe after use
}

/** PRF output (≥32 bytes) → deterministic ML-DSA-87 key pair. */
export function ownerKeyFromPrf(prf: ArrayBuffer | Uint8Array): OwnerKey {
  const all = prf instanceof Uint8Array ? prf : new Uint8Array(prf);
  if (all.length < 32) throw new Error("PRF output too short");
  const seed = all.slice(0, 32);
  try {
    return mldsa87.keygen(seed);
  } finally {
    seed.fill(0);
  }
}

/** ML-DSA-87 over the 32 raw digest bytes (deterministic, same as the SDK's pqcSign). */
export function signDigest(secretKey: Uint8Array, digest: Hex): Hex {
  return bytesToHex(mldsa87.sign(secretKey, hexToBytes(digest)));
}

export const ownerKeyHash = (publicKey: Uint8Array): Hex => keccak256(publicKey);

export function wipe(k: OwnerKey) {
  k.secretKey.fill(0);
}
```

### F8.2 `lib/passkey.ts`

```ts
import {
  base64URLStringToBuffer, browserSupportsWebAuthn, platformAuthenticatorIsAvailable, startAuthentication, startRegistration,
  type AuthenticationResponseJSON, type PublicKeyCredentialCreationOptionsJSON, type PublicKeyCredentialRequestOptionsJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/browser";
import { PRF_SALT } from "./owner";

export class PasskeyError extends Error {
  constructor(public code: "unsupported" | "no-platform" | "prf-unsupported" | "cancelled" | "wrong-passkey" | "other", message: string) {
    super(message);
  }
}

type PrfExt = { prf?: { enabled?: boolean; results?: { first?: ArrayBuffer } } };

/** Take the PRF output out of a response and blank the extension results (never send PRF to the server). */
function takePrf(resp: { clientExtensionResults: unknown }): { first?: ArrayBuffer; enabled?: boolean } {
  const ext = (resp.clientExtensionResults ?? {}) as PrfExt;
  const out = { first: ext.prf?.results?.first, enabled: ext.prf?.enabled };
  (resp as { clientExtensionResults: object }).clientExtensionResults = {};
  return out;
}

function mapError(e: unknown): PasskeyError {
  if (e instanceof PasskeyError) return e;
  const name = (e as { name?: string })?.name ?? "";
  if (name === "NotAllowedError" || name === "AbortError") return new PasskeyError("cancelled", "Touch ID was cancelled or timed out.");
  if (name === "InvalidStateError") return new PasskeyError("other", "This device already has a LAZARUS passkey for this site. Use it, or delete it in your password manager.");
  return new PasskeyError("other", (e as Error)?.message ?? String(e));
}

export async function checkSupport(): Promise<void> {
  if (!browserSupportsWebAuthn()) throw new PasskeyError("unsupported", "This browser does not support passkeys.");
  if (!(await platformAuthenticatorIsAvailable())) throw new PasskeyError("no-platform", "No built-in authenticator (Touch ID / Windows Hello) is available on this device.");
}

/** Create the owner passkey and get its PRF output (one or two prompts depending on the platform). */
export async function createOwnerPasskey(options: PublicKeyCredentialCreationOptionsJSON): Promise<{ response: RegistrationResponseJSON; prf: ArrayBuffer }> {
  let response: RegistrationResponseJSON;
  try {
    response = await startRegistration({
      optionsJSON: { ...options, extensions: { ...(options.extensions ?? {}), prf: { eval: { first: PRF_SALT } } } as never },
    });
  } catch (e) {
    throw mapError(e);
  }
  const { first, enabled } = takePrf(response);
  if (first) return { response, prf: first };
  if (enabled === false) throw new PasskeyError("prf-unsupported", "This passkey provider does not support the PRF extension, so it cannot hold an owner key. Try the system passkey manager in Chrome or Safari.");
  // Some platforms only return PRF on assertion: ask once more, locally (nothing goes to the server).
  return { response, prf: await prfOnly(response.rawId) };
}

async function prfOnly(rawIdB64: string): Promise<ArrayBuffer> {
  let cred: PublicKeyCredential | null;
  try {
    cred = (await navigator.credentials.get({
      publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        rpId: location.hostname,
        allowCredentials: [{ id: base64URLStringToBuffer(rawIdB64), type: "public-key" }],
        userVerification: "required",
        extensions: { prf: { eval: { first: PRF_SALT } } } as AuthenticationExtensionsClientInputs,
      },
    })) as PublicKeyCredential | null;
  } catch (e) {
    throw mapError(e);
  }
  const first = (cred?.getClientExtensionResults() as PrfExt | undefined)?.prf?.results?.first;
  if (!first) throw new PasskeyError("prf-unsupported", "This passkey provider does not return PRF output, so it cannot hold an owner key.");
  return first;
}

/** One Touch ID: the WebAuthn assertion over the action digest AND the PRF output for the owner key. */
export async function assertWithPrf(options: PublicKeyCredentialRequestOptionsJSON): Promise<{ response: AuthenticationResponseJSON; prf: ArrayBuffer }> {
  let response: AuthenticationResponseJSON;
  try {
    response = await startAuthentication({
      optionsJSON: { ...options, extensions: { ...(options.extensions ?? {}), prf: { eval: { first: PRF_SALT } } } as never },
    });
  } catch (e) {
    throw mapError(e);
  }
  const { first } = takePrf(response);
  if (!first) throw new PasskeyError("prf-unsupported", "Touch ID succeeded but returned no PRF output. Use the passkey you set up on /owner.");
  return { response, prf: first };
}
```

> The `as never` casts exist because `@simplewebauthn/browser`'s JSON types do not declare the PRF extension. The library spreads `optionsJSON` straight into `navigator.credentials.*`, so a `Uint8Array` salt reaches the browser unchanged (checked in the library source: `{ ...optionsJSON, challenge: … }`).

### F8.3 `lib/approve.ts` (used by F9; written now because it shares the key code)

```ts
import type { Approval } from "./types";
import { assertWithPrf, PasskeyError } from "./passkey";
import { ownerKeyFromPrf, ownerKeyHash, signDigest, wipe } from "./owner";

/** Touch ID → derive owner key → check it is the registered one → sign the digest → wipe. */
export async function signApproval(approval: Approval, expectedKeyHash: string) {
  const { response, prf } = await assertWithPrf(approval.webauthn);
  const key = ownerKeyFromPrf(prf);
  try {
    if (ownerKeyHash(key.publicKey).toLowerCase() !== expectedKeyHash.toLowerCase())
      throw new PasskeyError("wrong-passkey", "That passkey does not hold this owner's key. Use the passkey created on /owner.");
    return { webauthn: response, ownerSig: signDigest(key.secretKey, approval.digest) };
  } finally {
    wipe(key);
    new Uint8Array(prf).fill(0);
  }
}
```

### F8.4 `hooks/useOwner.tsx` (replaces the F3 stub)

```tsx
"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export interface OwnerRecord {
  ownerId: string;
  name: string;
  ownerKeyHash: string;
  credentialId: string;
  createdAt: string;
}

const KEY = "lazarus.owner.v1";
type Ctx = { owner?: OwnerRecord; ready: boolean; setOwner: (o: OwnerRecord) => void; clear: () => void };
const OwnerCtx = createContext<Ctx>({ ready: false, setOwner: () => {}, clear: () => {} });

function read(): OwnerRecord | undefined {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as OwnerRecord) : undefined;
  } catch {
    return undefined;
  }
}

export function OwnerProvider({ children }: { children: ReactNode }) {
  const [owner, set] = useState<OwnerRecord>();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    set(read());
    setReady(true);
  }, []);
  const setOwner = (o: OwnerRecord) => {
    set(o);
    try {
      localStorage.setItem(KEY, JSON.stringify(o));
    } catch {
      /* storage blocked: owner lasts for this tab only */
    }
  };
  const clear = () => {
    set(undefined);
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  };
  return <OwnerCtx.Provider value={{ owner, ready, setOwner, clear }}>{children}</OwnerCtx.Provider>;
}

export const useOwner = () => useContext(OwnerCtx);
```

### F8.5 Interop test `test/owner.test.ts`

This test proves the browser key and signature are exactly what the backend verifies.

```ts
import { describe, expect, it } from "vitest";
import { generatePqcKeypair, pqcVerify } from "@qorechain/sdk";
import { bytesToHex, hexToBytes, keccak256, toBytes } from "viem";
import { PRF_SALT, ownerKeyFromPrf, ownerKeyHash, popDigest, signDigest } from "@/lib/owner";

describe("owner key", () => {
  const prf = new Uint8Array(32).map((_, i) => i + 1);

  it("PRF salt and PoP digest are the agreed constants", () => {
    expect(bytesToHex(PRF_SALT)).toBe("0x8a6c1e2a6c4e5d8a1e1bb95f992458277c0cb62cfa3985e2387b420cbc84ba8e");
    expect(popDigest("test-credential")).toBe("0x843821dd8c0fad04163e506e288891831be19ff903282c9cd3b603ca5c1bf9e9");
    expect(popDigest("x")).toBe(keccak256(toBytes("lazarus/owner-pop/v1|x")));
  });

  it("same PRF → same key; matches the SDK's seeded keygen byte for byte", () => {
    const a = ownerKeyFromPrf(prf.slice());
    const b = ownerKeyFromPrf(prf.slice());
    expect(bytesToHex(a.publicKey)).toBe(bytesToHex(b.publicKey));
    expect(bytesToHex(a.publicKey)).toBe(bytesToHex(generatePqcKeypair(prf.slice(0, 32)).publicKey));
    expect(a.publicKey.length).toBe(2592);
  });

  it("the browser signature verifies with the SDK the backend uses", () => {
    const k = ownerKeyFromPrf(prf.slice());
    const digest = keccak256(toBytes("Lazarus/OwnerAction/v1 test"));
    const sig = signDigest(k.secretKey, digest);
    expect(hexToBytes(sig).length).toBe(4627);
    expect(pqcVerify(k.publicKey, hexToBytes(digest), hexToBytes(sig))).toBe(true);
    expect(pqcVerify(k.publicKey, hexToBytes(keccak256(toBytes("other"))), hexToBytes(sig))).toBe(false);
  });

  it("ownerKeyHash is keccak256 of the public key (what the contract stores)", () => {
    const k = ownerKeyFromPrf(prf.slice());
    expect(ownerKeyHash(k.publicKey)).toBe(keccak256(k.publicKey));
  });
});
```

### F8.6 Page `app/owner/page.tsx`

**Purpose:** set up (once per device) and see the owner identity.

**States:**
- **Checking**: support check.
- **Unsupported**: the exact reason (no WebAuthn / no platform authenticator / PRF unsupported).
- **Not set up**: name field + "Create owner passkey".
- **Working**: four steps: *Request options → Touch ID → Derive owner key → Register with API*.
- **Done**: name, owner id, owner key hash, credential id, date, the sentence about what is stored, and "Remove from this browser".

```tsx
"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { bytesToHex } from "viem";
import { api } from "@/lib/api";
import { checkSupport, createOwnerPasskey, PasskeyError } from "@/lib/passkey";
import { ownerKeyFromPrf, ownerKeyHash, popDigest, signDigest, wipe } from "@/lib/owner";
import { useOwner } from "@/hooks/useOwner";
import { Btn, Field, Hash, Note, Panel, Skeleton } from "@/components/ui";

const STEPS = ["Request options from the API", "Touch ID: create the passkey", "Derive the ML-DSA-87 owner key", "Register the key with proof of possession"] as const;

export default function OwnerPage() {
  const { owner, ready, setOwner, clear } = useOwner();
  const [support, setSupport] = useState<"checking" | "ok" | PasskeyError>("checking");
  const [name, setName] = useState("");
  const [step, setStep] = useState(-1);
  const [err, setErr] = useState<string>();

  useEffect(() => {
    checkSupport().then(() => setSupport("ok"), (e) => setSupport(e as PasskeyError));
  }, []);

  const setup = async () => {
    setErr(undefined);
    try {
      setStep(0);
      const { ticket, options } = await api.registerOptions(name.trim());
      setStep(1);
      const { response, prf } = await createOwnerPasskey(options);
      setStep(2);
      const key = ownerKeyFromPrf(prf);
      new Uint8Array(prf).fill(0);
      const ownerPubkey = bytesToHex(key.publicKey);
      const popSig = signDigest(key.secretKey, popDigest(response.id));
      const localHash = ownerKeyHash(key.publicKey);
      wipe(key);
      setStep(3);
      const r = await api.registerVerify({ ticket, response, ownerPubkey, popSig });
      if (r.ownerKeyHash.toLowerCase() !== localHash.toLowerCase()) throw new Error("The API stored a different key hash. Stop and check the API version.");
      setOwner({ ownerId: r.ownerId, name: name.trim(), ownerKeyHash: r.ownerKeyHash, credentialId: response.id, createdAt: new Date().toISOString() });
      setStep(4);
    } catch (e) {
      setErr((e as Error).message);
      setStep(-1);
    }
  };

  const nameOk = /^[\p{L}\p{N} ._-]{2,40}$/u.test(name.trim());

  return (
    <>
      <title>Owner · LAZARUS</title>
      <div className="page-head">
        <div>
          <h1>Owner</h1>
          <p className="lede">
            Every owner action needs your fingerprint and a post-quantum signature. Both come from one passkey on this device.
          </p>
        </div>
      </div>

      {!ready || support === "checking" ? (
        <Skeleton h={220} />
      ) : owner ? (
        <Panel title="This device is the owner" aside={<Link className="btn sm" href="/agents/new">New agent</Link>}>
          <div className="stack-l">
            <dl className="kv">
              <dt>Name</dt>
              <dd>{owner.name}</dd>
              <dt>Owner id</dt>
              <dd className="mono xs">{owner.ownerId}</dd>
              <dt>Owner key hash</dt>
              <dd>
                <Hash value={owner.ownerKeyHash} head={10} tail={8} />
              </dd>
              <dt>Passkey id</dt>
              <dd>
                <Hash value={owner.credentialId} head={10} tail={6} />
              </dd>
              <dt>Created</dt>
              <dd>{new Date(owner.createdAt).toLocaleString()}</dd>
            </dl>
            <p className="small muted">
              This browser stores only the four public values above. The ML-DSA-87 secret key is re-derived from your passkey for each approval and
              erased after signing. Agents record the key hash on chain.
            </p>
            <div className="row">
              <Btn variant="danger" size="sm" onClick={() => confirm("Remove the owner record from this browser? Agents you own stay yours; set up again with the same passkey to control them.") && clear()}>
                Remove from this browser
              </Btn>
            </div>
          </div>
        </Panel>
      ) : support instanceof PasskeyError ? (
        <Note tone="bad">{support.message}</Note>
      ) : (
        <Panel title="Set up this device">
          <div className="stack-l">
            <Field label="Owner name" hint="Shown on this device and in the API's owner list. 2–40 characters." htmlFor="owner-name">
              <input id="owner-name" className="input" value={name} onChange={(e) => setName(e.target.value)} disabled={step >= 0} autoComplete="off" />
            </Field>
            {step >= 0 && (
              <ol className="steps">
                {STEPS.map((s, i) => (
                  <li key={s} data-state={i < step ? "done" : i === step ? "active" : "next"}>
                    {s}
                  </li>
                ))}
              </ol>
            )}
            {err && <Note tone="bad">{err}</Note>}
            <div className="row">
              <Btn variant="signal" onClick={setup} disabled={!nameOk} busy={step >= 0 && step < 4}>
                Create owner passkey
              </Btn>
              <span className="xs dim">Open this page at the exact address the API expects ({typeof window !== "undefined" ? location.host : ""}).</span>
            </div>
          </div>
        </Panel>
      )}
    </>
  );
}
```

> If you set up the owner again with the **same** passkey, you get the **same** owner key (the PRF is deterministic), so agents created earlier stay controllable. The API creates a new `ownerId` record pointing at the same key.

### F8 checks

```bash
npm run check -- 8
```

Manual (MacBook with Touch ID, Chrome or Safari, `http://localhost:5173`):
- [ ] `/owner`: enter a name, **Create owner passkey**. Touch ID appears once (sometimes twice). All four steps tick. The done panel shows a 66-character key hash.
- [ ] The header now shows your owner name.
- [ ] DevTools → Application → Local Storage: `lazarus.owner.v1` holds only `ownerId, name, ownerKeyHash, credentialId, createdAt`.
- [ ] DevTools → Network → `register/verify` request body: `response.clientExtensionResults` is `{}` (no PRF bytes).
- [ ] Cancel Touch ID: the red note "Touch ID was cancelled or timed out." and the form is usable again.
- [ ] Open via `http://127.0.0.1:5173` instead: registration fails (RP ID mismatch). Expected; always use `localhost`.

---

## Phase F9 — Approval dialog and owner controls

**Purpose:** one dialog handles every owner action:
- pause, resume, withdraw and retire here;
- rewind and forget in F11;
- agent creation in F10.

It always shows *what* you are approving before Touch ID, and the transaction after.

**Dialog steps:** `Prepare` (API builds the digest) → `Review` (you see the action and digest) → `Touch ID` → `Sign (ML-DSA-87)` → `Submit` → `Done` with tx link.

Touch ID starts only from a **click** in the dialog. Safari refuses WebAuthn that is not triggered by a user gesture, and preparing can take seconds (genesis posts key shares first), so the click must come after preparing.

### F9.1 `components/approval/ApprovalProvider.tsx` (replaces the F3 stub)

```tsx
"use client";
import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { api, ApiError } from "@/lib/api";
import type { Approval } from "@/lib/types";
import { signApproval } from "@/lib/approve";
import { useOwner } from "@/hooks/useOwner";
import { Btn, Hash, Note } from "@/components/ui";
import { TxLink } from "@/components/ui/TxLink";

export interface ApprovalRequest {
  title: string; // "Pause lazarus-demo"
  rows: [string, ReactNode][]; // facts shown before Touch ID
  prepare: () => Promise<Approval>;
  preparingText?: string; // shown while prepare() runs
  after?: string; // one sentence shown when done ("The holder applies it at its next step.")
}
type Result = Record<string, unknown> | undefined;
type Phase = "preparing" | "review" | "touch" | "submitting" | "done" | "error";

const Ctx = createContext<{ request: (r: ApprovalRequest) => Promise<Result> }>({ request: async () => undefined });
export const useApproval = () => useContext(Ctx);

const STEP_OF: Record<Phase, number> = { preparing: 0, review: 1, touch: 2, submitting: 4, done: 5, error: -1 };
const STEPS = ["Prepare", "Review", "Touch ID", "Sign with ML-DSA-87", "Submit"];

export function ApprovalProvider({ children }: { children: ReactNode }) {
  const { owner } = useOwner();
  const [req, setReq] = useState<ApprovalRequest>();
  const [phase, setPhase] = useState<Phase>("preparing");
  const [approval, setApproval] = useState<Approval>();
  const [result, setResult] = useState<Result>();
  const [err, setErr] = useState<string>();
  const resolver = useRef<((r: Result) => void) | undefined>(undefined);

  const request = (r: ApprovalRequest) =>
    new Promise<Result>((resolve) => {
      resolver.current = resolve;
      setReq(r);
      setPhase("preparing");
      setApproval(undefined);
      setResult(undefined);
      setErr(undefined);
      r.prepare().then(
        (a) => {
          setApproval(a);
          setPhase("review");
        },
        (e) => {
          setErr(e instanceof ApiError ? e.message : String((e as Error).message ?? e));
          setPhase("error");
        },
      );
    });

  const approve = async () => {
    if (!approval || !owner) return;
    setErr(undefined);
    try {
      setPhase("touch");
      const signed = await signApproval(approval, owner.ownerKeyHash);
      setPhase("submitting");
      const r = await api.submitApproval({ approvalId: approval.approvalId, ...signed });
      setResult(r.result);
      setPhase("done");
    } catch (e) {
      setErr((e as Error).message);
      setPhase("error");
    }
  };

  const close = () => {
    resolver.current?.(phase === "done" ? result : undefined);
    resolver.current = undefined;
    setReq(undefined);
  };

  const tx = (result?.tx ?? result?.evmTx) as string | undefined;
  const step = STEP_OF[phase];

  return (
    <Ctx.Provider value={{ request }}>
      {children}
      {req && (
        <div className="scrim" role="dialog" aria-modal="true" aria-labelledby="approval-title" onKeyDown={(e) => e.key === "Escape" && phase !== "touch" && phase !== "submitting" && close()}>
          <div className="dialog">
            <h3 id="approval-title">{req.title}</h3>
            <dl className="kv">
              {req.rows.map(([k, v]) => (
                <div key={k} style={{ display: "contents" }}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
              {approval && (
                <>
                  <dt>Digest</dt>
                  <dd>
                    <Hash value={approval.digest} head={10} tail={8} />
                  </dd>
                </>
              )}
            </dl>

            <ol className="steps">
              {STEPS.map((s, i) => (
                <li key={s} data-state={phase === "error" ? "next" : i < step ? "done" : i === step || (phase === "touch" && i === 3) ? "active" : "next"}>
                  {s}
                  {i === 0 && phase === "preparing" && req.preparingText ? <span className="dim">: {req.preparingText}</span> : null}
                </li>
              ))}
            </ol>

            {!owner && <Note tone="warn">Set up an owner on this device first (/owner).</Note>}
            {err && <Note tone="bad">{err}</Note>}
            {phase === "done" && (
              <Note tone="ok">
                <div className="stack" style={{ gap: 4 }}>
                  <span>Approved and sent.</span>
                  {tx && (
                    <span className="row xs">
                      Transaction <TxLink hash={tx} />
                    </span>
                  )}
                  {req.after && <span className="xs">{req.after}</span>}
                </div>
              </Note>
            )}

            <div className="row-between">
              <span className="xs dim">The digest is the WebAuthn challenge and the message your owner key signs.</span>
              <div className="row">
                {phase !== "done" && (
                  <Btn variant="ghost" onClick={close} disabled={phase === "touch" || phase === "submitting"}>
                    Cancel
                  </Btn>
                )}
                {phase === "done" ? (
                  <Btn variant="primary" onClick={close}>
                    Close
                  </Btn>
                ) : (
                  <Btn variant="signal" onClick={approve} disabled={!owner || !approval || (phase !== "review" && phase !== "error")} busy={phase === "touch" || phase === "submitting"}>
                    {phase === "error" && approval ? "Try Touch ID again" : "Approve with Touch ID"}
                  </Btn>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}
```

> Retrying after an error reuses the same `approvalId`. The API expires approvals after 5 minutes; after that the error says "approval expired; prepare again". Close and start the action again.

### F9.2 `components/agent/OwnerControls.tsx` (replaces the F7 stub)

**Shows:**
- **Not your agent:** one sentence. Agents created from the CLI belong to the CLI's OWNER key and are controlled with `pnpm owner`.
- **Yours:**
  - *Pause / Resume*: one button, label from current state.
  - *Withdraw*: amount (QOR, ≤ wallet) + recipient `qor1…`.
  - *Retire* (danger): needs a confirming checkbox.

```tsx
"use client";
import { useEffect, useRef, useState } from "react";
import type { AgentDetail } from "@/lib/types";
import { api } from "@/lib/api";
import { useOwner } from "@/hooks/useOwner";
import { useQueryParam } from "@/hooks/useQuery";
import { useApproval } from "@/components/approval/ApprovalProvider";
import { useAgent } from "@/components/agent/AgentContext";
import { Btn, Field, Panel } from "@/components/ui";
import { isQorAddress, parseQor, qor } from "@/lib/format";

export function OwnerControls({ agent: a }: { agent: AgentDetail }) {
  const { owner } = useOwner();
  const { isOwner, refresh } = useAgent();
  const { request } = useApproval();
  const [amount, setAmount] = useState("");
  const [to, setTo] = useState("");
  const [retireOk, setRetireOk] = useState(false);
  const withdrawRef = useRef<HTMLDivElement>(null);
  const focus = useQueryParam("withdraw");
  useEffect(() => {
    if (focus) withdrawRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [focus]);

  if (!owner)
    return (
      <Panel title="Owner controls">
        <p className="small muted">Set up an owner on /owner to control agents from this device.</p>
      </Panel>
    );
  if (!isOwner)
    return (
      <Panel title="Owner controls">
        <p className="small muted">
          This agent belongs to a different owner key. Agents created with the CLI are controlled with <code>pnpm owner</code>.
        </p>
      </Panel>
    );

  const base = { ownerId: owner.ownerId, agentId: a.agentId };
  const togglePause = async () => {
    const kind = a.paused ? "resume" : "pause";
    await request({
      title: `${a.paused ? "Resume" : "Pause"} ${a.name}`,
      rows: [
        ["Action", a.paused ? "Resume: the holder starts a new lease and continues the task" : "Pause: heartbeats stop, nothing is spent"],
        ["Agent", a.name],
      ],
      prepare: () => api.prepareAction({ ...base, kind }),
      after: "Hosts read the owner action from the inbox within a few seconds.",
    });
    refresh();
  };

  const uqor = parseQor(amount);
  const balance = BigInt(a.walletBalance);
  const amountErr = amount && (uqor === undefined || uqor === 0n) ? "Enter an amount like 1 or 0.5" : uqor !== undefined && uqor > balance ? `More than the wallet holds (${qor(balance)})` : undefined;
  const toErr = to && !isQorAddress(to) ? "A QoreChain address starts with qor1" : undefined;
  const canWithdraw = !!uqor && !amountErr && isQorAddress(to);

  const withdraw = async () => {
    if (!uqor) return;
    await request({
      title: `Withdraw from ${a.name}`,
      rows: [
        ["Amount", qor(uqor)],
        ["To", <span key="to" className="mono xs">{to.trim()}</span>],
        ["Path", "Rollup withdrawal: paid on QoreChain after the batch's challenge window (about 1 hour)"],
      ],
      prepare: () => api.prepareAction({ ...base, kind: "withdraw", args: { to: to.trim(), amountQor: amount.trim() } }),
      after: "The holder posts the withdrawal; it appears on the Rollup page once batched.",
    });
    setAmount("");
    refresh();
  };

  const retire = async () => {
    await request({
      title: `Retire ${a.name}`,
      rows: [
        ["Action", "Retire: the control contract stops accepting takeovers and returns host bonds"],
        ["Reversible", "No"],
      ],
      prepare: () => api.prepareAction({ ...base, kind: "retire" }),
    });
    refresh();
  };

  return (
    <div className="grid grid-3">
      <Panel title={a.paused ? "Paused" : "Running"}>
        <div className="stack">
          <p className="small muted">{a.paused ? "Resuming starts a fresh lease on the current holder." : "Pausing stops heartbeats and spending. The lease ends; no takeover happens while paused."}</p>
          <div>
            <Btn onClick={togglePause}>{a.paused ? "Resume agent" : "Pause agent"}</Btn>
          </div>
        </div>
      </Panel>

      <Panel title="Withdraw">
        <div className="stack" ref={withdrawRef}>
          <Field label="Amount (QOR)" error={amountErr || undefined} hint={`Wallet: ${qor(balance)}`} htmlFor="wd-amount">
            <input id="wd-amount" className="input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="1" />
          </Field>
          <Field label="To address" error={toErr || undefined} htmlFor="wd-to">
            <input id="wd-to" className="input mono" value={to} onChange={(e) => setTo(e.target.value)} placeholder="qor1…" spellCheck={false} />
          </Field>
          <div>
            <Btn onClick={withdraw} disabled={!canWithdraw}>
              Withdraw
            </Btn>
          </div>
        </div>
      </Panel>

      <Panel title="Retire" className="danger">
        <div className="stack">
          <p className="small muted">Ends the agent for good. Withdraw the wallet first.</p>
          <label className="row small">
            <input type="checkbox" checked={retireOk} onChange={(e) => setRetireOk(e.target.checked)} /> I understand this cannot be undone
          </label>
          <div>
            <Btn variant="danger" onClick={retire} disabled={!retireOk}>
              Retire agent
            </Btn>
          </div>
        </div>
      </Panel>
    </div>
  );
}
```

> Placeholders here are input hints (`1`, `qor1…`), not data. The slop check allows them because they contain no banned words.

### F9 checks

```bash
npm run check -- 9
```

Manual (agent created by **this** owner; until F10 exists, create one in F10 first and come back):
- [ ] On another owner's agent: the panel says it belongs to a different key; no buttons.
- [ ] **Pause agent**: the dialog shows the action and digest. **Approve with Touch ID** → done with tx link. Within about 10 s the status badge reads **Paused** (polling + `owner-action` event).
- [ ] **Resume agent**: status returns to **Alive** with a fresh lease.
- [ ] Withdraw `1` to your `qor1…` address: done with tx. Typing more than the balance shows the inline error and disables the button.
- [ ] Cancel at Touch ID: "Touch ID was cancelled or timed out." and **Try Touch ID again** works.
- [ ] Use a different passkey (another browser profile): "That passkey does not hold this owner's key."

---

## Phase F10 — Page `/agents/new`

**Purpose:** create an agent owned by this device. The backend does the heavy work: it splits the wallet seed into five sealed shares, posts them, registers the agent with your ML-DSA-87 signature, posts GENESIS, deposits and bonds. The page collects the inputs, shows what will happen, and waits until the agent is listed.

**Form:**

| Field | Rule | Source |
|---|---|---|
| Name | `a-z 0-9 -`, 3–32 chars, unique among agents | typed |
| Profile | `demo` or `steady` | fixed values from backend `PROFILES` |
| Task title | 3–120 chars | typed |
| Pages | at least one | `GET /v1/catalog` (titles verbatim; page 4's title already says UNTRUSTED) |
| Deposit | ≥ pages × price | price from catalog |

**Profile facts shown** (from the backend doc, not invented):

| | demo | steady |
|---|---|---|
| Lease | 15 blocks | 45 blocks |
| Grace | 6 blocks | 15 blocks |
| Heartbeat | every 8 s | every 25 s |
| Planning cost estimate | ~50 QOR / hour | ~16 QOR / hour |
| Use | recording the takeover | leaving it running |

**After approval:** "Waiting for the agent to appear on chain" with elapsed seconds; it polls `/v1/agents` every 3 s for the name (up to 3 minutes), then opens the agent.

### F10.1 `app/agents/new/page.tsx`

```tsx
"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { usePoll } from "@/hooks/usePoll";
import { useOwner } from "@/hooks/useOwner";
import { useApproval } from "@/components/approval/ApprovalProvider";
import { Btn, Field, LoadError, Note, Panel, Skeleton } from "@/components/ui";
import { parseQor, qor } from "@/lib/format";

const PROFILES = {
  demo: { lease: 15, grace: 6, hb: "8 s", cost: "~50 QOR / hour", use: "Use while recording the takeover." },
  steady: { lease: 45, grace: 15, hb: "25 s", cost: "~16 QOR / hour", use: "Use when leaving the agent running." },
} as const;
type Profile = keyof typeof PROFILES;

export default function NewAgentPage() {
  const router = useRouter();
  const { owner, ready } = useOwner();
  const { request } = useApproval();
  const catalog = usePoll(api.catalog, 0);
  const agents = usePoll(api.agents, 0);

  const [name, setName] = useState("");
  const [profile, setProfile] = useState<Profile>("demo");
  const [title, setTitle] = useState("");
  const [pages, setPages] = useState<number[]>([]);
  const [deposit, setDeposit] = useState("");
  const [waiting, setWaiting] = useState<{ since: number } | null>(null);
  const [now, setNow] = useState(Date.now());
  const [err, setErr] = useState<string>();

  // default: every page selected, deposit = cost of all pages + 1 QOR margin
  useEffect(() => {
    if (catalog.data && pages.length === 0) {
      const all = catalog.data.pages.map((p) => p.id);
      setPages(all);
      setDeposit(((Number(catalog.data.priceUqor) * all.length) / 1e6 + 1).toString());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalog.data]);

  // wait for the agent to be listed, then open it
  useEffect(() => {
    if (!waiting) return;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    const poll = setInterval(async () => {
      try {
        const list = await api.agents();
        const hit = list.find((a) => a.name === name.trim());
        if (hit) router.push(`/agents/${hit.agentId}`);
      } catch {
        /* keep waiting */
      }
      if (Date.now() - waiting.since > 180_000) {
        setWaiting(null);
        setErr("The agent did not appear within 3 minutes. Check the API log (genesis runs in the background) and the Live events.");
      }
    }, 3_000);
    return () => {
      clearInterval(tick);
      clearInterval(poll);
    };
  }, [waiting, name, router]);

  const price = BigInt(catalog.data?.priceUqor ?? "0");
  const minDeposit = price * BigInt(pages.length);
  const depUqor = parseQor(deposit);
  const taken = useMemo(() => new Set((agents.data ?? []).map((a) => a.name)), [agents.data]);

  const errors = {
    name: !name ? undefined : !/^[a-z0-9-]{3,32}$/.test(name) ? "3–32 characters: a-z, 0-9, -" : taken.has(name) ? "An agent with this name exists" : undefined,
    title: !title ? undefined : title.trim().length < 3 || title.trim().length > 120 ? "3–120 characters" : undefined,
    pages: pages.length === 0 ? "Pick at least one page" : undefined,
    deposit: !deposit ? undefined : depUqor === undefined ? "Enter an amount like 2 or 1.5" : depUqor < minDeposit ? `At least ${qor(minDeposit)} to pay for the pages` : undefined,
  };
  const valid = !!name && !!title && !!depUqor && !errors.name && !errors.title && !errors.pages && !errors.deposit;

  const create = async () => {
    if (!owner || !depUqor) return;
    setErr(undefined);
    const r = await request({
      title: `Create ${name}`,
      rows: [
        ["Profile", `${profile}: lease ${PROFILES[profile].lease} blocks, heartbeat every ${PROFILES[profile].hb}`],
        ["Task", title.trim()],
        ["Pages", pages.join(", ")],
        ["Deposit", qor(depUqor)],
        ["Key", "Wallet seed split into 5 shares, 3 needed, each sealed with ML-KEM-1024 to one host"],
      ],
      preparingText: "posting sealed key shares (can take up to a minute)",
      prepare: () => api.prepareAgent({ ownerId: owner.ownerId, name: name.trim(), profile, title: title.trim(), pages, depositQor: Number(deposit) }),
      after: "Registration, the genesis post, the deposit and host bonds continue in the background.",
    });
    if (r) setWaiting({ since: Date.now() });
  };

  if (!ready) return <Skeleton h={300} />;
  if (!owner)
    return (
      <>
        <title>New agent · LAZARUS</title>
        <Note tone="warn">
          An agent is owned by a passkey. <Link href="/owner">Set up this device as owner</Link> first.
        </Note>
      </>
    );

  return (
    <>
      <title>New agent · LAZARUS</title>
      <div className="page-head">
        <div>
          <h1>New agent</h1>
          <p className="lede">The agent reads the pages you pick, pays for each one from its own wallet, and writes a report. Its key never exists on one machine at rest.</p>
        </div>
      </div>

      {catalog.error && <LoadError error={catalog.error} retry={catalog.refresh} />}
      {waiting ? (
        <Panel title="Waiting for the agent to appear on chain">
          <div className="stack">
            <span className="led">{Math.round((now - waiting.since) / 1000)} s</span>
            <p className="small muted">Registering, posting GENESIS, depositing {qor(depUqor)} and bonding five hosts. This page opens the agent when it is listed.</p>
          </div>
        </Panel>
      ) : (
        <div className="grid" style={{ gridTemplateColumns: "minmax(0, 3fr) minmax(0, 2fr)" }}>
          <Panel title="Agent">
            <div className="stack-l">
              <Field label="Name" error={errors.name} hint="Lowercase letters, digits and dashes." htmlFor="ag-name">
                <input id="ag-name" className="input mono" value={name} onChange={(e) => setName(e.target.value.toLowerCase())} spellCheck={false} autoComplete="off" />
              </Field>

              <div className="field">
                <label>Profile</label>
                <div className="grid grid-2">
                  {(Object.keys(PROFILES) as Profile[]).map((p) => (
                    <label key={p} className="choice">
                      <input type="radio" name="profile" checked={profile === p} onChange={() => setProfile(p)} />
                      <span className="stack" style={{ gap: 2 }}>
                        <b>{p}</b>
                        <span className="xs muted">
                          lease {PROFILES[p].lease} blocks · grace {PROFILES[p].grace} · heartbeat {PROFILES[p].hb}
                        </span>
                        <span className="xs dim">
                          {PROFILES[p].cost} (planning estimate). {PROFILES[p].use}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <Field label="Task" error={errors.title} hint="What the report should answer." htmlFor="ag-title">
                <input id="ag-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
              </Field>

              <Field label="Deposit (QOR)" error={errors.deposit} hint={`Pages cost ${qor(price)} each. Minimum ${qor(minDeposit)}.`} htmlFor="ag-dep">
                <input id="ag-dep" className="input" inputMode="decimal" value={deposit} onChange={(e) => setDeposit(e.target.value)} />
              </Field>

              {err && <Note tone="bad">{err}</Note>}
              <div>
                <Btn variant="signal" size="big" onClick={create} disabled={!valid}>
                  Create with Touch ID
                </Btn>
              </div>
            </div>
          </Panel>

          <Panel title="Pages to read">
            {!catalog.data ? (
              <Skeleton h={220} />
            ) : (
              <div className="stack">
                {catalog.data.pages.map((p) => (
                  <label key={p.id} className="choice">
                    <input
                      type="checkbox"
                      checked={pages.includes(p.id)}
                      onChange={(e) => setPages((s) => (e.target.checked ? [...s, p.id].sort((a, b) => a - b) : s.filter((x) => x !== p.id)))}
                    />
                    <span className="stack" style={{ gap: 2 }}>
                      <span className="small">
                        <span className="mono dim">{p.id}.</span> {p.title}
                      </span>
                      <span className="xs dim">{qor(catalog.data!.priceUqor)}</span>
                    </span>
                  </label>
                ))}
                {errors.pages && <span className="xs" style={{ color: "var(--bad)" }}>{errors.pages}</span>}
                <p className="xs dim">Keep page 4 selected to see the agent flag an injected instruction, and Surgical Rewind remove it.</p>
              </div>
            )}
          </Panel>
        </div>
      )}
    </>
  );
}
```

### F10 checks

```bash
npm run check -- 10
```

Manual:
- [ ] Without an owner: the amber note linking to `/owner`.
- [ ] The page list matches `curl localhost:7300/v1/catalog`, with each title verbatim.
- [ ] Name `Bad Name!` → inline error; an existing name → "An agent with this name exists".
- [ ] Deposit below the minimum → inline error, button disabled.
- [ ] Create: the dialog says "posting sealed key shares" while preparing (10–60 s), then **Approve with Touch ID**. After done, the waiting counter runs and the agent page opens within about 30–90 s.
- [ ] On `/agents` the new agent shows **Yours**. F9's checks can now be done on it.

---

## Phase F11 — Page `/agents/[id]/memory` (provenance graph, Surgical Rewind, Forget)

**Purpose:** show what the agent knows and where each memory came from, then let the owner remove poisoned knowledge precisely.

**Layout:**
- **Checkpoint line:**
  - checkpoint id;
  - holder epoch, memory epoch, task step;
  - pages on the skip list.
- **Graph:** three columns: *Sources → Summaries → Report*. Edges come from `parents`.
  - Suspicious nodes have an amber border.
  - When you preview an action, every node it would remove turns red.
- **Side panel**, with the selected node:
  - Facts: kind, step, memory epoch, flags, parent count, first 140 characters.
  - On a source: **Preview rewind** shows *n nodes will be removed*, then **Approve rewind**.
- **Forget** panel:
  - one row per memory epoch, with its node count;
  - **Preview forget** turns red everything first written in that epoch, plus everything derived from it;
  - **Approve forget**;
  - a short statement of what Forget does *not* do (from backend P29).
- **After approval:** "Waiting for the holder to apply it" until a `surgery` event arrives or the checkpoint id changes.

The removal set is computed in the browser with the **same algorithm** the holder runs (`descendants` over `parents`), so the red preview is exactly what will be removed.

### F11.1 `lib/taint.ts` (same algorithm as backend `packages/core/src/taint.ts`)

```ts
import type { MemoryNodeView } from "./types";

/** Every node reachable from `roots` by following child edges (roots included). */
export function descendants(nodes: MemoryNodeView[], roots: string[]): Set<string> {
  const children = new Map<string, string[]>();
  for (const n of nodes) for (const p of n.parents) children.set(p, [...(children.get(p) ?? []), n.id]);
  const known = new Set(nodes.map((n) => n.id));
  const out = new Set<string>();
  const stack = roots.map((r) => r.toLowerCase()).filter((r) => known.has(r));
  while (stack.length) {
    const id = stack.pop()!;
    if (out.has(id)) continue;
    out.add(id);
    for (const c of children.get(id) ?? []) stack.push(c);
  }
  return out;
}

/** Forget: nodes first written under memory epoch `mem`. */
export function forgetRoots(nodes: MemoryNodeView[], mem: string): string[] {
  return nodes.filter((n) => n.mem === mem).map((n) => n.id);
}

export function memEpochs(nodes: MemoryNodeView[]): { mem: string; count: number }[] {
  const m = new Map<string, number>();
  for (const n of nodes) if (n.mem !== undefined) m.set(n.mem, (m.get(n.mem) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => Number(a[0]) - Number(b[0])).map(([mem, count]) => ({ mem, count }));
}

```

> Node ids are lowercase hex from the API, so `toLowerCase()` on roots is safe.

### F11.2 Test `test/taint.test.ts` (same cases as the backend's)

```ts
import { describe, expect, it } from "vitest";
import type { MemoryNodeView } from "@/lib/types";
import { descendants, forgetRoots, memEpochs } from "@/lib/taint";

const n = (id: string, kind: MemoryNodeView["kind"], parents: string[], mem = "1", flags: string[] = []): MemoryNodeView => ({ id, kind, parents, preview: id, flags, mem, step: 0 });
const s1 = n("0xs1", "source", []), s4 = n("0xs4", "source", [], "1", ["suspicious"]), s5 = n("0xs5", "source", [], "2");
const m1 = n("0xm1", "summary", ["0xs1"]), m4 = n("0xm4", "summary", ["0xs4"]), m5 = n("0xm5", "summary", ["0xs5"], "2");
const rep = n("0xr", "report", ["0xm1", "0xm4", "0xm5"], "2");
const nodes = [s1, s4, s5, m1, m4, m5, rep];

describe("taint (must match the holder)", () => {
  it("rewinding the poisoned source removes it, its summary and the report only", () => {
    expect([...descendants(nodes, ["0xs4"])].sort()).toEqual(["0xm4", "0xr", "0xs4"]);
  });
  it("forget epoch 2 removes what was first written then, plus descendants", () => {
    const roots = forgetRoots(nodes, "2");
    expect(roots.sort()).toEqual(["0xm5", "0xr", "0xs5"]);
    expect([...descendants(nodes, roots)].sort()).toEqual(["0xm5", "0xr", "0xs5"]);
  });
  it("unknown roots remove nothing", () => {
    expect(descendants(nodes, ["0xzz"]).size).toBe(0);
  });
  it("memory epochs are counted", () => {
    expect(memEpochs(nodes)).toEqual([{ mem: "1", count: 4 }, { mem: "2", count: 3 }]);
  });
});
```

### F11.3 `components/memory/Graph.tsx`

Edges are drawn in an SVG layer measured from the real card positions, and re-measured on resize and on data change.

```tsx
"use client";
import { useLayoutEffect, useRef, useState } from "react";
import type { MemoryNodeView } from "@/lib/types";
import { Badge } from "@/components/ui";

type Edge = { from: string; to: string; d: string };

export function Graph(props: { nodes: MemoryNodeView[]; selected?: string; doomed: Set<string>; onSelect: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const refs = useRef(new Map<string, HTMLButtonElement>());
  const [edges, setEdges] = useState<Edge[]>([]);

  const cols: [string, MemoryNodeView[]][] = [
    ["Sources", props.nodes.filter((n) => n.kind === "source")],
    ["Summaries", props.nodes.filter((n) => n.kind === "summary" || n.kind === "note")],
    ["Report", props.nodes.filter((n) => n.kind === "report")],
  ];

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const b = el.getBoundingClientRect();
      const out: Edge[] = [];
      for (const n of props.nodes) {
        const to = refs.current.get(n.id);
        if (!to) continue;
        const t = to.getBoundingClientRect();
        for (const p of n.parents) {
          const from = refs.current.get(p);
          if (!from) continue;
          const f = from.getBoundingClientRect();
          const x1 = f.right - b.left, y1 = f.top + f.height / 2 - b.top;
          const x2 = t.left - b.left, y2 = t.top + t.height / 2 - b.top;
          const mx = (x1 + x2) / 2;
          out.push({ from: p, to: n.id, d: `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}` });
        }
      }
      setEdges(out);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [props.nodes]);

  return (
    <div className="graph" ref={box}>
      <svg aria-hidden>
        {edges.map((e) => {
          const red = props.doomed.has(e.from) && props.doomed.has(e.to);
          return <path key={`${e.from}-${e.to}`} d={e.d} fill="none" stroke={red ? "var(--bad)" : "var(--line-strong)"} strokeWidth={red ? 1.5 : 1} />;
        })}
      </svg>
      {cols.map(([title, list]) => (
        <div className="col" key={title}>
          <span className="label">
            {title} · {list.length}
          </span>
          {list.length === 0 && <span className="xs dim">none</span>}
          {list
            .sort((a, b) => a.step - b.step)
            .map((n) => (
              <button
                key={n.id}
                type="button"
                className="node"
                ref={(el) => {
                  if (el) refs.current.set(n.id, el);
                  else refs.current.delete(n.id);
                }}
                aria-pressed={props.selected === n.id}
                data-flag={n.flags.includes("suspicious") ? "suspicious" : undefined}
                data-doomed={props.doomed.has(n.id) || undefined}
                onClick={() => props.onSelect(n.id)}
              >
                <span className="row-between">
                  <span className="mono dim">step {n.step}</span>
                  <span className="row" style={{ gap: 4 }}>
                    {n.mem !== undefined && <span className="mono dim">m{n.mem}</span>}
                    {n.flags.map((f) => (
                      <Badge key={f} tone={f === "suspicious" ? "warn" : "muted"}>
                        {f}
                      </Badge>
                    ))}
                  </span>
                </span>
                <span className="preview">{n.preview}</span>
              </button>
            ))}
        </div>
      ))}
    </div>
  );
}
```

### F11.4 `app/agents/[id]/memory/page.tsx`

```tsx
"use client";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { usePoll } from "@/hooks/usePoll";
import { useOnEvent } from "@/hooks/useEvents";
import { useOwner } from "@/hooks/useOwner";
import { useAgent } from "@/components/agent/AgentContext";
import { useApproval } from "@/components/approval/ApprovalProvider";
import { Graph } from "@/components/memory/Graph";
import { Badge, Btn, Empty, Hash, LoadError, Note, Panel, Skeleton } from "@/components/ui";
import { descendants, forgetRoots, memEpochs } from "@/lib/taint";

type Preview = { kind: "rewind"; source: string } | { kind: "forget"; mem: string } | null;

export default function MemoryPage() {
  const { agent: a, isOwner } = useAgent();
  const { owner } = useOwner();
  const { request } = useApproval();
  const id = a?.agentId;
  const mem = usePoll(() => (id ? api.memory(id) : Promise.resolve(undefined)), 6_000, id);
  const [selected, setSelected] = useState<string>();
  const [preview, setPreview] = useState<Preview>(null);
  const [applying, setApplying] = useState<{ fromCheckpoint?: string; what: string } | null>(null);

  useOnEvent((e) => {
    if (id && e.agentId?.toLowerCase() === id.toLowerCase() && (e.type === "surgery" || e.type === "checkpoint")) {
      mem.refresh();
      if (e.type === "surgery") setApplying(null);
    }
  });

  const nodes = mem.data?.nodes ?? [];
  // the holder has applied it once the checkpoint changes
  useEffect(() => {
    if (applying && mem.data?.checkpointId && applying.fromCheckpoint && mem.data.checkpointId !== applying.fromCheckpoint) setApplying(null);
  }, [applying, mem.data?.checkpointId]);

  const doomed = useMemo(() => {
    if (!preview) return new Set<string>();
    return preview.kind === "rewind" ? descendants(nodes, [preview.source]) : descendants(nodes, forgetRoots(nodes, preview.mem));
  }, [preview, nodes]);
  const node = nodes.find((n) => n.id === selected);
  const epochs = memEpochs(nodes);

  const approve = async () => {
    if (!preview || !owner || !a) return;
    const isRewind = preview.kind === "rewind";
    const r = await request({
      title: isRewind ? "Surgical Rewind" : `Forget memory epoch ${preview.mem}`,
      rows: [
        ["Agent", a.name],
        ["Removes", `${doomed.size} memor${doomed.size === 1 ? "y" : "ies"} (shown in red)`],
        ["Keeps", `${nodes.length - doomed.size}`],
        ...(isRewind ? ([["Also", "The source's page is added to the skip list so the agent never reads it again"]] as [string, string][]) : []),
        ...(!isRewind ? ([["Also", "A new memory key is created and old checkpoint blobs are deleted from every host"]] as [string, string][]) : []),
      ],
      prepare: () =>
        api.prepareAction({
          ownerId: owner.ownerId,
          agentId: a.agentId,
          kind: preview.kind,
          args: isRewind ? { sources: [preview.source] } : { mem: preview.mem },
        }),
      after: "The holder applies it at its next step and posts a SURGERY record with a new checkpoint.",
    });
    if (r) {
      setApplying({ fromCheckpoint: mem.data?.checkpointId, what: isRewind ? "rewind" : "forget" });
      setPreview(null);
      setSelected(undefined);
    }
  };

  if (!a) return <Skeleton h={400} />;
  return (
    <>
      <title>{`Memory · ${a.name} · LAZARUS`}</title>
      {mem.error && !mem.data && <LoadError error={mem.error} retry={mem.refresh} />}
      {mem.data?.error && <Note tone="warn">{mem.data.error}</Note>}

      {mem.data && (
        <div className="row small muted">
          {mem.data.checkpointId && (
            <span className="row">
              Checkpoint <Hash value={mem.data.checkpointId} />
            </span>
          )}
          {mem.data.epoch && <span>holder epoch {mem.data.epoch}</span>}
          {mem.data.memEpoch && <span>memory epoch {mem.data.memEpoch}</span>}
          {mem.data.step !== undefined && <span>step {mem.data.step}</span>}
          {!!mem.data.skip?.length && <Badge tone="signal" plain>skips page {mem.data.skip.join(", ")}</Badge>}
          <span className="dim">Decrypted by the owner node with the memory key sealed to the owner.</span>
        </div>
      )}

      {applying && <Note tone="warn">Waiting for the holder to apply the {applying.what}. This takes one agent step.</Note>}

      {mem.loading && !mem.data ? (
        <Skeleton h={420} />
      ) : nodes.length === 0 ? (
        <Empty title="No memories yet.">The agent writes its first memory after reading its first page.</Empty>
      ) : (
        <div className="grid" style={{ gridTemplateColumns: "minmax(0, 3fr) minmax(280px, 1fr)", alignItems: "start" }}>
          <Panel className="flush" title="Provenance">
            <Graph nodes={nodes} selected={selected} doomed={doomed} onSelect={(i) => { setSelected(i); setPreview(null); }} />
          </Panel>

          <div className="stack">
            <Panel title={node ? `${node.kind.charAt(0).toUpperCase()}${node.kind.slice(1)}` : "Select a memory"}>
              {!node ? (
                <p className="small muted">Click a card to see where it came from and what depends on it.</p>
              ) : (
                <div className="stack">
                  <p className="small">{node.preview}</p>
                  <dl className="kv">
                    <dt>Id</dt>
                    <dd>
                      <Hash value={node.id} />
                    </dd>
                    <dt>Step</dt>
                    <dd>{node.step}</dd>
                    <dt>Memory epoch</dt>
                    <dd>{node.mem ?? "—"}</dd>
                    <dt>Derived from</dt>
                    <dd>{node.parents.length ? `${node.parents.length} memor${node.parents.length === 1 ? "y" : "ies"}` : "nothing (read from a page)"}</dd>
                    <dt>Used by</dt>
                    <dd>{descendants(nodes, [node.id]).size - 1}</dd>
                    <dt>Flags</dt>
                    <dd>{node.flags.length ? node.flags.join(", ") : "none"}</dd>
                  </dl>
                  <span className="xs dim">Showing the first 140 characters.</span>
                  {node.kind === "source" && isOwner && (
                    preview?.kind === "rewind" && preview.source === node.id ? (
                      <div className="stack">
                        <Note tone="warn">{doomed.size} memor{doomed.size === 1 ? "y" : "ies"} will be removed. Everything else stays.</Note>
                        <div className="row">
                          <Btn variant="signal" onClick={approve}>Approve rewind</Btn>
                          <Btn variant="ghost" onClick={() => setPreview(null)}>Cancel</Btn>
                        </div>
                      </div>
                    ) : (
                      <Btn onClick={() => setPreview({ kind: "rewind", source: node.id })}>Preview rewind</Btn>
                    )
                  )}
                  {node.kind === "source" && !isOwner && <span className="xs dim">Only this agent's owner can rewind.</span>}
                </div>
              )}
            </Panel>

            {isOwner && epochs.length > 0 && (
              <Panel title="Forget a period">
                <div className="stack">
                  {epochs.map((e) => (
                    <div key={e.mem} className="row-between">
                      <span className="small">
                        Memory epoch <span className="mono">{e.mem}</span> · {e.count} memor{e.count === 1 ? "y" : "ies"}
                      </span>
                      {preview?.kind === "forget" && preview.mem === e.mem ? (
                        <span className="row">
                          <Btn size="sm" variant="signal" onClick={approve}>Approve forget</Btn>
                          <Btn size="sm" variant="ghost" onClick={() => setPreview(null)}>Cancel</Btn>
                        </span>
                      ) : (
                        <Btn size="sm" onClick={() => { setSelected(undefined); setPreview({ kind: "forget", mem: e.mem }); }}>Preview</Btn>
                      )}
                    </div>
                  ))}
                  <p className="xs dim">
                    Forget deletes our hosts' copies of that period and re-keys new checkpoints. It cannot erase a copy someone already made, and the sealed
                    key envelopes stay on chain.
                  </p>
                </div>
              </Panel>
            )}
          </div>
        </div>
      )}
    </>
  );
}
```


### F11.5 Responsive rule

Add to `globals.css`:

```css
@media (max-width: 960px) {
  .page .grid[style*="280px"] {
    grid-template-columns: 1fr !important;
  }
}
```

### F11 checks

```bash
npm run check -- 11
```

Manual (agent created by this owner with page 4 selected, after its first few steps):
- [ ] The graph shows sources, summaries and (once done) a report, with curved edges from parents to children. The page-4 source has an amber border and a `suspicious` badge.
- [ ] Click the page-4 source → **Preview rewind**: that source, its summary and the report turn red (3 memories); nothing else does.
- [ ] **Approve rewind** → Touch ID → done. "Waiting for the holder…" appears and clears within one step. The page-4 nodes are gone, the badge "skips page 4" appears, and a new report is written later from what survived.
- [ ] Compare with the CLI: `pnpm owner:audit` (backend) lists the same node ids.
- [ ] Forget → Preview memory epoch 1 → the red set matches; approve; afterwards backend `pnpm gate 29` passes.
- [ ] On an agent you don't own: no Preview buttons, and the text "Only this agent's owner can rewind."

---

## Phase F12 — Page `/agents/[id]/timeline`

**Purpose:** the raw record: every inbox post about this agent, in chain order, with who posted it.

**Controls:** kind filter chips (each kind present, with its count); "Show heartbeats" toggle (off by default, since there are many); limit selector 100 / 300 / 1000.
**Columns:** Seq · Block · Kind · Posted by · Summary.

### F12.1 `app/agents/[id]/timeline/page.tsx`

```tsx
"use client";
import { useMemo, useState } from "react";
import { api } from "@/lib/api";
import { usePoll } from "@/hooks/usePoll";
import { useAgent } from "@/components/agent/AgentContext";
import { Badge, Empty, LoadError, Panel, Skeleton } from "@/components/ui";
import { BlockLink } from "@/components/ui/TxLink";

const LIMITS = [100, 300, 1000];

export default function TimelinePage() {
  const { agent: a } = useAgent();
  const [limit, setLimit] = useState(100);
  const [showHb, setShowHb] = useState(false);
  const [only, setOnly] = useState<string | null>(null);
  const t = usePoll(() => (a ? api.timeline(a.agentId, limit) : Promise.resolve([])), 5_000, `${a?.agentId}:${limit}`);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of t.data ?? []) m.set(i.kind, (m.get(i.kind) ?? 0) + 1);
    return [...m.entries()].sort();
  }, [t.data]);
  const rows = (t.data ?? []).filter((i) => (only ? i.kind === only : showHb || i.kind !== "HEARTBEAT"));

  if (!a) return <Skeleton h={300} />;
  return (
    <>
      <title>{`Timeline · ${a.name} · LAZARUS`}</title>
      <div className="row-between">
        <div className="chips" role="group" aria-label="Filter by kind">
          <button type="button" className="chip" aria-pressed={only === null} onClick={() => setOnly(null)}>
            All
          </button>
          {counts.map(([k, c]) => (
            <button key={k} type="button" className="chip" aria-pressed={only === k} onClick={() => setOnly(only === k ? null : k)}>
              {k} · {c}
            </button>
          ))}
        </div>
        <div className="row">
          <label className="row small muted">
            <input type="checkbox" checked={showHb} onChange={(e) => setShowHb(e.target.checked)} /> Show heartbeats
          </label>
          <div className="chips">
            {LIMITS.map((l) => (
              <button key={l} type="button" className="chip" aria-pressed={limit === l} onClick={() => setLimit(l)}>
                last {l}
              </button>
            ))}
          </div>
        </div>
      </div>

      {t.error && !t.data && <LoadError error={t.error} retry={t.refresh} />}
      {t.loading && !t.data ? (
        <Skeleton h={300} />
      ) : rows.length === 0 ? (
        <Empty title="Nothing to show.">{showHb || only ? "No posts match this filter." : "Only heartbeats so far. Turn on “Show heartbeats”."}</Empty>
      ) : (
        <Panel className="flush">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th className="num">Seq</th>
                  <th className="num">Block</th>
                  <th>Kind</th>
                  <th>Posted by</th>
                  <th>Summary</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((i) => (
                  <tr key={i.seq}>
                    <td className="num mono">{i.seq}</td>
                    <td className="num">
                      <BlockLink height={i.height} />
                    </td>
                    <td>
                      <Badge plain tone={i.kind === "RESURRECTION" ? "ok" : i.kind === "SURGERY" || i.kind === "OWNER_ACTION" ? "signal" : i.kind === "TAKEOVER_REQUEST" ? "warn" : "muted"}>
                        {i.kind}
                      </Badge>
                    </td>
                    <td className="mono small">{i.posterRole}</td>
                    <td className="small muted">{i.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </>
  );
}
```

### F12 checks

```bash
npm run check -- 12
```

Manual:
- [ ] Rows appear newest first; GENESIS and SHARD_DEAL rows are present for a fresh agent.
- [ ] The kind chips show counts that add up to the rows shown; clicking one filters.
- [ ] Heartbeats appear only with the toggle on.
- [ ] After a takeover: TAKEOVER_REQUEST, APPROVAL ×2 or more, RESURRECTION rows, posted by the hosts that did them.

---

## Phase F13 — Page `/rollup`

**Purpose:** the rollup that carries every agent post:
- each batch the operator posted;
- whether it finalized or was rejected;
- the **settlement receipt** with each check the verifier ran.

Anyone can paste a receipt and verify it against the live chain.

**Layout:**
- **Stats:** Rollup id · Batches · Finalized · Rejected · Inbox consumed (last `inboxEnd`).
- **Batches table** (newest first): Index · Status · Txs · Inbox range · State root · Submitted (block) · Finalized (block or "window open").
- **Receipt panel** (click a batch): the six checks, plus mode, anchor height, signer, algorithm, and a download of the JSON.
- **Verify a receipt:** paste JSON → **Verify** → the same six checks.

**Check labels** (the rdk `ReceiptVerification.checks`, in plain words):

| Key | Label |
|---|---|
| `rollupLayerBinding` | Rollup belongs to the anchored layer |
| `batchStateRoot` | Batch state root matches the chain |
| `anchorOnChain` | Anchor found on QoreChain |
| `creatorAuthority` | Signer key read from the chain, not from the receipt |
| `pqcSignature` | ML-DSA-87 anchor signature verifies |
| `chainBinding` | Receipt names this chain |

### F13.1 `components/rollup/Checks.tsx`

```tsx
"use client";
import type { ReceiptVerification } from "@/lib/types";
import { Badge } from "@/components/ui";

const LABEL: Record<keyof ReceiptVerification["checks"], string> = {
  rollupLayerBinding: "Rollup belongs to the anchored layer",
  batchStateRoot: "Batch state root matches the chain",
  anchorOnChain: "Anchor found on QoreChain",
  creatorAuthority: "Signer key read from the chain, not from the receipt",
  pqcSignature: "ML-DSA-87 anchor signature verifies",
  chainBinding: "Receipt names this chain",
};

export function Checks({ v }: { v: ReceiptVerification }) {
  return (
    <div className="stack">
      <div className="row">
        <Badge tone={v.valid ? "ok" : "bad"}>{v.valid ? "Verified" : "Not verified"}</Badge>
        <span className="xs dim">mode: {v.mode === "chain" ? "reproduced from live chain state" : "signature only"}</span>
      </div>
      <ul className="steps">
        {(Object.keys(LABEL) as (keyof typeof LABEL)[]).map((k) => (
          <li key={k} data-state={v.checks[k] ? "done" : "next"} style={v.checks[k] ? undefined : { color: "var(--bad)" }}>
            {LABEL[k]}
          </li>
        ))}
      </ul>
      {v.reason && <span className="xs" style={{ color: "var(--bad)" }}>{v.reason}</span>}
    </div>
  );
}
```

### F13.2 `app/rollup/page.tsx`

```tsx
"use client";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { ReceiptResponse, ReceiptVerification, SettlementReceipt } from "@/lib/types";
import { usePoll } from "@/hooks/usePoll";
import { useConfig } from "@/hooks/useConfig";
import { Badge, Btn, Empty, Hash, LoadError, Note, Panel, Skeleton, Stat } from "@/components/ui";
import { BlockLink } from "@/components/ui/TxLink";
import { Checks } from "@/components/rollup/Checks";
import { batchTone, cap } from "@/lib/status";

function download(name: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}

export default function RollupPage() {
  const cfg = useConfig();
  const b = usePoll(api.batches, 8_000);
  const [sel, setSel] = useState<number>();
  const [rc, setRc] = useState<{ index: number; data?: ReceiptResponse; error?: string }>();
  const [paste, setPaste] = useState("");
  const [pasteResult, setPasteResult] = useState<{ v?: ReceiptVerification; error?: string; busy?: boolean }>({});

  const rows = [...(b.data ?? [])].sort((x, y) => y.index - x.index);
  const count = (s: string) => rows.filter((r) => r.status === s).length;

  const open = async (index: number, status: string) => {
    setSel(index);
    if (status === "rejected") return setRc({ index, error: "Rejected batches have no settlement receipt." });
    setRc({ index });
    try {
      setRc({ index, data: await api.receipt(index) });
    } catch (e) {
      setRc({ index, error: e instanceof ApiError ? e.message : String(e) });
    }
  };

  const verifyPasted = async () => {
    let r: SettlementReceipt;
    try {
      r = JSON.parse(paste);
      if (typeof r !== "object" || r === null || !("batchIndex" in r)) throw new Error("not a receipt");
    } catch {
      return setPasteResult({ error: "That is not receipt JSON. Paste the file from Download receipt." });
    }
    setPasteResult({ busy: true });
    try {
      setPasteResult({ v: await api.verifyReceipt(r) });
    } catch (e) {
      setPasteResult({ error: (e as Error).message });
    }
  };

  return (
    <>
      <title>Rollup · LAZARUS</title>
      <div className="page-head">
        <div>
          <h1>Rollup</h1>
          <p className="lede">Every agent post goes through this rollup. Each batch is signed with ML-DSA-87, anchored on QoreChain and can be challenged for one hour.</p>
        </div>
      </div>

      <div className="grid grid-6">
        <Stat label="Rollup" value={cfg?.rollupId ?? "—"} mono />
        <Stat label="Batches" value={rows.length} />
        <Stat label="Finalized" value={count("finalized")} />
        <Stat label="Pending" value={count("submitted") + count("challenged")} sub="inside the challenge window" />
        <Stat label="Rejected" value={count("rejected")} sub="proven wrong" />
        <Stat label="Inbox consumed" value={rows[0]?.inboxEnd ?? "—"} mono sub="last inbox sequence batched" />
      </div>

      {b.error && !b.data && <LoadError error={b.error} retry={b.refresh} />}
      {b.loading && !b.data ? (
        <Skeleton h={300} />
      ) : rows.length === 0 ? (
        <Empty title="No batches yet.">The operator posts the first batch once the inbox has entries.</Empty>
      ) : (
        <div className="grid" style={{ gridTemplateColumns: "minmax(0, 3fr) minmax(300px, 2fr)", alignItems: "start" }}>
          <Panel className="flush" title="Batches">
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th className="num">#</th>
                    <th>Status</th>
                    <th className="num">Txs</th>
                    <th>Inbox</th>
                    <th>State root</th>
                    <th className="num">Submitted</th>
                    <th className="num">Final</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.index} className="clickable" aria-selected={sel === r.index} onClick={() => open(r.index, r.status)}>
                      <td className="num mono">{r.index}</td>
                      <td>
                        <Badge tone={batchTone(r.status)}>{cap(r.status)}</Badge>
                      </td>
                      <td className="num mono">{r.txCount}</td>
                      <td className="mono xs">
                        {r.inboxStart}–{r.inboxEnd}
                      </td>
                      <td className="mono xs">{r.stateRoot.slice(0, 10)}…</td>
                      <td className="num">
                        <BlockLink height={r.submittedAt} />
                      </td>
                      <td className="num">{r.finalizedAt ? <BlockLink height={r.finalizedAt} /> : <span className="xs dim">window open</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title={rc ? `Receipt · batch ${rc.index}` : "Settlement receipt"}>
            {!rc ? (
              <p className="small muted">Click a batch to load and verify its receipt.</p>
            ) : rc.error ? (
              <Note tone={rc.error.startsWith("Rejected") ? "warn" : "bad"}>{rc.error}</Note>
            ) : !rc.data ? (
              <Skeleton h={220} />
            ) : (
              <div className="stack-l">
                <Checks v={rc.data.verification} />
                <dl className="kv">
                  <dt>State root</dt>
                  <dd>
                    <Hash value={rc.data.receipt.stateRoot} />
                  </dd>
                  <dt>Anchored at</dt>
                  <dd>
                    block <BlockLink height={rc.data.receipt.mainChainHeight} />
                  </dd>
                  <dt>Signer</dt>
                  <dd className="mono xs">{rc.data.receipt.creator}</dd>
                  <dt>Algorithm</dt>
                  <dd>{rc.data.receipt.algorithm}</dd>
                  <dt>Signature</dt>
                  <dd className="xs dim">{(rc.data.receipt.pqcSignature.length - 2) / 2} bytes</dd>
                </dl>
                <div>
                  <Btn size="sm" onClick={() => download(`receipt-${rc.index}.json`, rc.data!.receipt)}>
                    Download receipt
                  </Btn>
                </div>
              </div>
            )}
          </Panel>
        </div>
      )}

      <Panel title="Verify a receipt">
        <div className="stack">
          <p className="small muted">Paste a receipt file. The API rebuilds every field from the live chain and checks the signature with the key the chain holds for the signer.</p>
          <textarea className="textarea" value={paste} onChange={(e) => setPaste(e.target.value)} spellCheck={false} aria-label="Receipt JSON" />
          <div className="row">
            <Btn onClick={verifyPasted} disabled={!paste.trim()} busy={pasteResult.busy}>
              Verify
            </Btn>
          </div>
          {pasteResult.error && <Note tone="bad">{pasteResult.error}</Note>}
          {pasteResult.v && <Checks v={pasteResult.v} />}
        </div>
      </Panel>
    </>
  );
}
```

`globals.css`: add the selector `.page .grid[style*="300px"]` to the F11.5 rule so this layout stacks on narrow screens too.

### F13 checks

```bash
npm run check -- 13
```

Manual:
- [ ] Counts in the stats add up to the table rows.
- [ ] Click a finalized batch: **Verified**, mode "reproduced from live chain state", six green steps. Compare with backend `pnpm receipt <i>`.
- [ ] Download it, open the file in an editor and change one character of `stateRoot`, paste it, **Verify** → **Not verified** with `batchStateRoot` red.
- [ ] Click a rejected batch (after backend P26): "Rejected batches have no settlement receipt."

---

## Phase F14 — Page `/watchtower`

**Purpose:** what the watchtower caught. There are two kinds of proof, each with its transaction.

1. **Wrong batches:** a batch whose state root does not match re-execution. Each row shows the batch index, the challenge tx and the outcome (status from the chain).
2. **Cloned hosts:** two different heartbeats signed by one host for the same `(epoch, seq)`. Each row shows the agent, host role, epoch, seq and slash tx.

Evidence kinds used (written by the backend, P26–P27):
- `fraud-challenge` `{ batch }`
- `forged-batch` `{ batchIndex }`
- `equivocation-slash` `{ agentId, host, epoch, seq }`
- `rogue-heartbeat` `{ role, label, seq }`

### F14.1 `app/watchtower/page.tsx`

```tsx
"use client";
import { api } from "@/lib/api";
import { usePoll } from "@/hooks/usePoll";
import { useConfig } from "@/hooks/useConfig";
import { Badge, Empty, LoadError, Panel, Skeleton, Stat } from "@/components/ui";
import { TxLink } from "@/components/ui/TxLink";
import { batchTone, cap } from "@/lib/status";
import { clock, short } from "@/lib/format";

export default function WatchtowerPage() {
  const cfg = useConfig();
  const ev = usePoll(api.evidence, 10_000);
  const b = usePoll(api.batches, 10_000);
  const agents = usePoll(api.agents, 15_000);

  const roleOf = (addr: unknown) => cfg?.hosts.find((h) => h.evm.toLowerCase() === String(addr).toLowerCase())?.role ?? short(String(addr));
  const nameOf = (id: unknown) => agents.data?.find((a) => a.agentId.toLowerCase() === String(id).toLowerCase())?.name ?? short(String(id));

  const lines = ev.data ?? [];
  const challenges = lines.filter((l) => l.kind === "fraud-challenge");
  const forged = lines.filter((l) => l.kind === "forged-batch");
  const slashes = lines.filter((l) => l.kind === "equivocation-slash");
  const status = (i: number) => b.data?.find((x) => x.index === i)?.status;

  const loading = (ev.loading && !ev.data) || (b.loading && !b.data);
  return (
    <>
      <title>Watchtower · LAZARUS</title>
      <div className="page-head">
        <div>
          <h1>Watchtower</h1>
          <p className="lede">An independent process re-checks every batch and every heartbeat. When it proves a lie, the chain takes the liar's bond.</p>
        </div>
      </div>

      {(ev.error && !ev.data) && <LoadError error={ev.error} retry={ev.refresh} />}
      <div className="grid grid-3">
        <Stat label="Batches re-executed" value={b.data?.length ?? "—"} />
        <Stat label="Wrong batches proven" value={challenges.length} />
        <Stat label="Cloned hosts slashed" value={slashes.length} />
      </div>

      {loading ? (
        <Skeleton h={300} />
      ) : (
        <>
          <Panel title="Wrong batches" className="flush">
            <p className="small muted" style={{ padding: "0 24px" }}>
              The watchtower replays each batch with the chain's own fraud rule. A wrong state root is challenged inside the one-hour window; the chain
              rejects the batch and slashes the submitter's bond (half burned, half to the challenger).
            </p>
            {challenges.length === 0 ? (
              <div style={{ padding: 24 }}>
                <Empty title="None proven yet.">Every batch so far re-executed to the posted state root.</Empty>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>When</th>
                      <th className="num">Batch</th>
                      <th>Forged by</th>
                      <th>Challenge</th>
                      <th>Outcome</th>
                    </tr>
                  </thead>
                  <tbody>
                    {challenges.map((c) => {
                      const i = Number(c.batch);
                      const f = forged.find((x) => Number(x.batchIndex) === i);
                      const s = status(i);
                      return (
                        <tr key={c.txHash}>
                          <td className="mono xs">{clock(c.t)}</td>
                          <td className="num mono">{i}</td>
                          <td>{f ? <TxLink hash={f.txHash} /> : <span className="dim xs">—</span>}</td>
                          <td>
                            <TxLink hash={c.txHash} />
                          </td>
                          <td>{s ? <Badge tone={batchTone(s)}>{cap(s)}</Badge> : <span className="dim xs">unknown</span>}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel title="Cloned hosts" className="flush">
            <p className="small muted" style={{ padding: "0 24px" }}>
              Two different heartbeats signed by the same host for the same epoch and sequence prove two processes share one key. The control contract
              checks both ML-DSA-87 signatures with the pqcVerify precompile and slashes that host for the agent.
            </p>
            {slashes.length === 0 ? (
              <div style={{ padding: 24 }}>
                <Empty title="None caught yet.">No host has signed two conflicting heartbeats.</Empty>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>When</th>
                      <th>Agent</th>
                      <th>Host</th>
                      <th className="num">Epoch</th>
                      <th className="num">Seq</th>
                      <th>Slash</th>
                    </tr>
                  </thead>
                  <tbody>
                    {slashes.map((s) => (
                      <tr key={s.txHash}>
                        <td className="mono xs">{clock(s.t)}</td>
                        <td>{nameOf(s.agentId)}</td>
                        <td>
                          <Badge tone="bad">{roleOf(s.host)}</Badge>
                        </td>
                        <td className="num mono">{String(s.epoch)}</td>
                        <td className="num mono">{String(s.seq)}</td>
                        <td>
                          <TxLink hash={s.txHash} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      )}
    </>
  );
}
```

### F14 checks

```bash
npm run check -- 14
```

Manual (after backend `pnpm attack:bad-batch` and `pnpm attack:clone`):
- [ ] "Wrong batches proven" = 1; the row shows the forged-batch tx, the challenge tx and **Rejected**.
- [ ] "Cloned hosts slashed" = 1; the row shows the agent, **HOST_E**, and the slash tx.
- [ ] Before the attacks: both empty states.

---

## Phase F15 — Page `/evidence`

**Purpose:** the full list of transactions behind every claim in the README, filterable, downloadable. Judges use this page to check you.

**Controls:**
- kind chips with counts;
- a text filter that matches kind, tx hash and fields.

**Download** saves `evidence.ndjson`. **Table:** When · Kind · Transaction · Details (remaining fields, compact).

### F15.1 `app/evidence/page.tsx`

```tsx
"use client";
import { useMemo, useState } from "react";
import { api } from "@/lib/api";
import { usePoll } from "@/hooks/usePoll";
import { Btn, Empty, Hash, LoadError, Panel, Skeleton } from "@/components/ui";

export default function EvidencePage() {
  const ev = usePoll(api.evidence, 15_000);
  const [kind, setKind] = useState<string | null>(null);
  const [q, setQ] = useState("");

  const lines = useMemo(() => [...(ev.data ?? [])].reverse(), [ev.data]);
  const kinds = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of lines) m.set(l.kind, (m.get(l.kind) ?? 0) + 1);
    return [...m.entries()].sort();
  }, [lines]);
  const shown = lines.filter((l) => (!kind || l.kind === kind) && (!q || JSON.stringify(l).toLowerCase().includes(q.toLowerCase())));

  const save = () => {
    const url = URL.createObjectURL(new Blob([lines.map((l) => JSON.stringify(l)).join("\n") + "\n"], { type: "application/x-ndjson" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "evidence.ndjson" });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <title>Evidence · LAZARUS</title>
      <div className="page-head">
        <div>
          <h1>Evidence</h1>
          <p className="lede">Every transaction the system sent, by kind. Each one opens on the QoreChain explorer.</p>
        </div>
        <Btn onClick={save} disabled={!lines.length}>
          Download evidence.ndjson
        </Btn>
      </div>

      {ev.error && !ev.data && <LoadError error={ev.error} retry={ev.refresh} />}
      <div className="row-between">
        <div className="chips" role="group" aria-label="Filter by kind">
          <button type="button" className="chip" aria-pressed={kind === null} onClick={() => setKind(null)}>
            All · {lines.length}
          </button>
          {kinds.map(([k, c]) => (
            <button key={k} type="button" className="chip" aria-pressed={kind === k} onClick={() => setKind(kind === k ? null : k)}>
              {k} · {c}
            </button>
          ))}
        </div>
        <input className="input" style={{ maxWidth: 280 }} placeholder="Filter" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter evidence" />
      </div>

      {ev.loading && !ev.data ? (
        <Skeleton h={300} />
      ) : shown.length === 0 ? (
        <Empty title="No evidence yet.">{lines.length ? "Nothing matches this filter." : "Transactions appear here as the backend sends them."}</Empty>
      ) : (
        <Panel className="flush">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Kind</th>
                  <th>Transaction</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((l) => {
                  const { t, kind: k, txHash, url, ...rest } = l;
                  return (
                    <tr key={`${txHash}-${k}-${t}`}>
                      <td className="mono xs">{new Date(t).toLocaleString()}</td>
                      <td className="mono small">{k}</td>
                      <td>
                        <Hash value={txHash} href={url} />
                      </td>
                      <td className="mono xs dim" style={{ maxWidth: 420, overflowWrap: "anywhere" }}>
                        {Object.keys(rest).length ? JSON.stringify(rest) : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </>
  );
}
```

### F15 checks

```bash
npm run check -- 15
```

Manual:
- [ ] Row count equals `curl -s localhost:7300/v1/evidence | jq length`.
- [ ] Each transaction link opens the explorer on that tx.
- [ ] The kind chips filter; typing an agent id in the filter narrows the rows.
- [ ] Download produces a file with one JSON object per line.

---

## Phase F16 — Voice (ask, hear, approve)

**Purpose:** talk to the agent the way you'd talk to an assistant, without giving voice any power.
- **Ask:** "How is my agent?" / "What happened?" The API answers from chain facts, and the browser speaks it.
- **Command:** "Pause the agent", "Withdraw my earnings", "Rewind the poisoned page". The API returns a **proposal**, and the browser opens the normal approval (or the page where you complete it). Nothing changes without Touch ID.
- **Narration** (toggle): the browser speaks the important live events (lease expired, takeover, resurrected, surgery, slash, rejected batch).

**Speech recognition** uses the browser's `SpeechRecognition` where it exists (Chrome, Safari; Chrome sends audio to its speech service). A text box is always there as well.

**Proposal → what the browser does:**

| Intent | Action |
|---|---|
| `status`, `explain` | speak the answer |
| `pause`, `resume` | open the approval dialog for that action on the current agent |
| `withdraw` | open the agent page with the withdraw form focused (`?withdraw=1`) |
| `rewind`, `forget` | open the agent's Memory page |
| `create_agent` | open `/agents/new` |
| `kill_host` | open `/` with the Stop button focused (`?kill=1`), never pressed for you |
| `unknown` | speak the API's list of what it can do |

**Current agent:** the one in the URL (`/agents/<id>/…`). Elsewhere it is none, and the API uses the newest agent.

### F16.1 `lib/speech.ts`

```ts
// Minimal Web Speech API types (not in TypeScript's DOM lib).
export interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export function makeRecognizer(): SpeechRecognitionLike | null {
  if (typeof window === "undefined") return null;
  const C = (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition
    ?? (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition;
  if (!C) return null;
  const r = new C();
  r.lang = "en-US";
  r.interimResults = true;
  r.continuous = false;
  return r;
}

export function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !text) return;
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 1.02;
  window.speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}
```

### F16.2 `components/voice/VoiceProvider.tsx` (replaces the F3 stub)

```tsx
"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import type { LzEvent, VoiceReply } from "@/lib/types";
import { makeRecognizer, speak, stopSpeaking, type SpeechRecognitionLike } from "@/lib/speech";
import { useOnEvent } from "@/hooks/useEvents";
import { useOwner } from "@/hooks/useOwner";
import { useApproval } from "@/components/approval/ApprovalProvider";
import { Btn, Note } from "@/components/ui";

const NARRATE_KEY = "lazarus.narrate";
const NARRATED: LzEvent["type"][] = ["lease-expired", "takeover-requested", "resurrected", "surgery", "slash", "incident"];

const Ctx = createContext<{ open: boolean; toggle: () => void }>({ open: false, toggle: () => {} });
export const useVoice = () => useContext(Ctx);

export function VoiceProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [narrate, setNarrate] = useState(false);
  useEffect(() => {
    try {
      setNarrate(localStorage.getItem(NARRATE_KEY) === "1");
    } catch {
      /* ignore */
    }
  }, []);
  const setNarrateSaved = (v: boolean) => {
    setNarrate(v);
    try {
      localStorage.setItem(NARRATE_KEY, v ? "1" : "0");
    } catch {
      /* ignore */
    }
    if (!v) stopSpeaking();
  };

  // narration: speak important events, at most one queued behind the current one
  const queued = useRef(0);
  useOnEvent((e) => {
    if (!narrate) return;
    const important = NARRATED.includes(e.type) || (e.type === "batch" && String(e.data.status) === "rejected");
    if (!important || queued.current > 1) return;
    queued.current++;
    speak(e.say);
    setTimeout(() => (queued.current = Math.max(0, queued.current - 1)), 4_000);
  });

  return (
    <Ctx.Provider value={{ open, toggle: () => setOpen((o) => !o) }}>
      {children}
      {open && <VoicePanel narrate={narrate} setNarrate={setNarrateSaved} onClose={() => setOpen(false)} />}
    </Ctx.Provider>
  );
}

function VoicePanel(props: { narrate: boolean; setNarrate: (v: boolean) => void; onClose: () => void }) {
  const router = useRouter();
  const path = usePathname();
  const { owner } = useOwner();
  const { request } = useApproval();
  const agentId = path.match(/^\/agents\/(0x[0-9a-fA-F]{64})/)?.[1];
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState<VoiceReply>();
  const [err, setErr] = useState<string>();
  const rec = useRef<SpeechRecognitionLike | null>(null);
  const canListen = typeof window !== "undefined" && !!makeRecognizer();

  const ask = async (q: string) => {
    if (!q.trim()) return;
    setBusy(true);
    setErr(undefined);
    try {
      const r = await api.voice(q.trim(), agentId);
      setReply(r);
      speak(r.say);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const listen = () => {
    const r = makeRecognizer();
    if (!r) return;
    rec.current = r;
    let finalText = "";
    r.onresult = (e) => {
      const res = Array.from(e.results as ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>);
      const t = res.map((x) => x[0].transcript).join(" ");
      setText(t);
      if (res.every((x) => x.isFinal)) finalText = t;
    };
    r.onerror = (e) => {
      setErr(e.error === "not-allowed" ? "Microphone permission was denied." : `Speech recognition: ${e.error}`);
      setListening(false);
    };
    r.onend = () => {
      setListening(false);
      if (finalText) void ask(finalText);
    };
    setListening(true);
    setReply(undefined);
    r.start();
  };

  const act = async () => {
    const p = reply?.proposal;
    if (!p) return;
    const id = p.agentId ?? agentId;
    switch (p.kind) {
      case "pause":
      case "resume":
        if (!owner || !id) return setErr("Set up an owner on /owner first.");
        await request({
          title: `${p.kind === "pause" ? "Pause" : "Resume"} agent (from voice)`,
          rows: [["Action", p.kind], ["Agent", <span key="a" className="mono xs">{id}</span>]],
          prepare: () => api.prepareAction({ ownerId: owner.ownerId, agentId: id, kind: p.kind as "pause" | "resume" }),
        });
        break;
      case "withdraw":
        if (id) router.push(`/agents/${id}?withdraw=1`);
        break;
      case "rewind":
      case "forget":
        if (id) router.push(`/agents/${id}/memory`);
        break;
      case "create_agent":
        router.push("/agents/new");
        break;
      case "kill_host":
        router.push(id ? `/?agent=${id}&kill=1` : "/?kill=1");
        break;
    }
    props.onClose();
  };

  const ACT_LABEL: Record<string, string> = {
    pause: "Approve pause with Touch ID",
    resume: "Approve resume with Touch ID",
    withdraw: "Open withdraw",
    rewind: "Open memory to choose what to rewind",
    forget: "Open memory to choose what to forget",
    create_agent: "Open new agent",
    kill_host: "Go to the Stop button",
  };

  return (
    <div className="voice-panel" role="dialog" aria-label="Voice">
      <div className="row-between">
        <b>Voice</b>
        <div className="row">
          <label className="row xs muted">
            <input type="checkbox" checked={props.narrate} onChange={(e) => props.setNarrate(e.target.checked)} /> Narrate live events
          </label>
          <Btn size="sm" variant="ghost" onClick={props.onClose}>
            Close
          </Btn>
        </div>
      </div>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          void ask(text);
        }}
      >
        <input className="input" style={{ flex: 1 }} value={text} onChange={(e) => setText(e.target.value)} placeholder={listening ? "Listening…" : "Ask: how is my agent?"} aria-label="Ask" />
        {canListen && (
          <Btn type="button" onClick={listening ? () => rec.current?.stop() : listen} variant={listening ? "signal" : undefined}>
            {listening ? "Stop" : "Speak"}
          </Btn>
        )}
        <Btn type="submit" busy={busy} disabled={!text.trim()}>
          Ask
        </Btn>
      </form>
      {err && <Note tone="bad">{err}</Note>}
      {reply && (
        <div className="stack">
          <p>{reply.say}</p>
          {reply.proposal && ACT_LABEL[reply.proposal.kind] && (
            <div className="row">
              <Btn variant="signal" onClick={act}>
                {ACT_LABEL[reply.proposal.kind]}
              </Btn>
              <span className="xs dim">Voice never acts on its own.</span>
            </div>
          )}
        </div>
      )}
      {!agentId && <span className="xs dim">Open an agent page to ask about a specific agent. Otherwise the newest agent is used.</span>}
    </div>
  );
}
```

### F16 checks

```bash
npm run check -- 16
```

Manual (Chrome on the MacBook):
- [ ] Dock → **Voice** → type "how is my agent?" → **Ask**: the answer names the holder and epoch (compare with `/`) and is spoken aloud.
- [ ] **Speak**, say "pause the agent": the transcript fills, the reply offers **Approve pause with Touch ID**. Press it: the normal approval dialog. Cancel it, and nothing changes.
- [ ] "withdraw this week's earnings" → **Open withdraw** → the agent page scrolls to the withdraw form.
- [ ] "kill the host" → **Go to the Stop button** → `/` with the button focused, not pressed.
- [ ] Turn on **Narrate live events**, stop the holder on `/`: you hear the lease-expired, takeover and resurrected sentences once each.
- [ ] Deny microphone permission: "Microphone permission was denied." Text still works.

---

## Phase F17 — 404, error boundary, accessibility and responsive pass

### F17.1 `app/not-found.tsx`

```tsx
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="empty" style={{ marginTop: 48 }}>
      <title>Not found · LAZARUS</title>
      <h3>There is no page here.</h3>
      <p className="small">Check the address, or start from the live agent.</p>
      <Link className="btn primary" href="/">
        Go to Live
      </Link>
    </div>
  );
}
```

### F17.2 `app/error.tsx`

```tsx
"use client";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="empty" style={{ marginTop: 48 }}>
      <h3>This page failed to render.</h3>
      <p className="small mono">{error.message}</p>
      <button className="btn" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
```

### F17.3 Pass checklist (do every item; they are cheap and judges notice)

**Copy**
- [ ] `npm run slop` passes.
- [ ] Read every page aloud: each sentence states a fact or an instruction. Delete any sentence that does neither.
- [ ] Status words match §0.6 exactly on every page.

**Data honesty**
- [ ] Search the code for numeric literals in JSX: `grep -rnE '>[0-9][0-9,.]+ ?(QOR|s|blocks)?<' app components`. Every hit must be a label, not data. (The profile table in F10 is the only sanctioned constant, and it is labelled as from backend PROFILES.)
- [ ] Stop the API: every page shows a load error or the header's offline badge; no page shows stale numbers as if live, except the last polled data, which stays visible with the error above it.

**Accessibility**
- [ ] Every input has a `<label>` (via `Field`) or `aria-label`.
- [ ] Keyboard only: Tab through `/`, `/agents/new`, the approval dialog (Escape closes it except during Touch ID), the memory graph (cards are buttons).
- [ ] Focus is visible everywhere (cyan outline).
- [ ] Colour is never the only signal: every coloured badge also has a word.
- [ ] `prefers-reduced-motion`: the heartbeat pulse and skeleton shimmer stop.

**Responsive** (Chrome DevTools at 390 × 844 and 768 × 1024)
- [ ] The dock scrolls horizontally and does not cover content.
- [ ] Two-column layouts stack (`/`, memory, rollup, new agent).
- [ ] Tables scroll inside their panel, not the page.

### F17 checks

```bash
npm run check -- 17
```

**Exit:** all automated checks green, every box above ticked.

---

## Phase F18 — Deploy and the recording run

### F18.1 Decide the address **before** creating the demo agent

A passkey is bound to its RP ID (the host name). `localhost` and `app.<your-domain>` are different RP IDs, so they mean different passkeys and therefore **different owner keys**. An agent created on `localhost` cannot be controlled from the deployed site. So:
1. deploy first (F18.2);
2. set up the owner on the deployed address;
3. create the recording agent there.

### F18.2 Production build behind the same tunnel as the API (backend P33.4)

`NEXT_PUBLIC_*` values are **inlined at build time**. Set them before `next build`:

```bash
cd frontend
cat > .env.production.local <<'EOF'
NEXT_PUBLIC_LZ_API=https://api.<your-domain>
NEXT_PUBLIC_LZ_REPO=https://github.com/sylesh7/LAZARUS
EOF
npm ci
npm run build
npm run start            # serves :5173; the tunnel maps app.<your-domain> → localhost:5173
```

Backend (`services/api`) environment for production, then restart `pnpm api`:

```bash
LZ_RP_ID=app.<your-domain>
LZ_ORIGIN=https://app.<your-domain>
```

Checks:

```bash
NEXT_PUBLIC_LZ_API=https://api.<your-domain> npm run check -- 18
curl -sI https://app.<your-domain> | head -1               # HTTP/2 200
curl -s https://api.<your-domain>/v1/config | head -c 120; echo
```

Then in the browser at `https://app.<your-domain>`: set up the owner (F8 checklist), create the agent (F10), and run the F5 Stop test once.

### F18.3 Recording run (maps the video to pages)

| Time | Page | What to show | Proof on screen |
|---|---|---|---|
| 0:00 | `/` | the agent running, heartbeat pulsing, lease bar | chain height, holder, epoch |
| 0:10 | `/owner` | owner set up: key hash; "this browser stores only four public values" | key hash |
| 0:20 | `/agents/new` | (pre-created) show the form and the approval dialog's facts | — |
| 0:30 | `/` | **Stop HOST_x** → counter → "Back on HOST_y after N s" | takeover tx link |
| 0:55 | `/agents/[id]` | Takeovers table row, new holder, wallet unchanged | tx link |
| 1:05 | `/agents/[id]/memory` | flagged page-4 source → Preview rewind (red) → Touch ID → removed | SURGERY row in Timeline |
| 1:25 | Voice | "how is my agent?" spoken answer; "pause the agent" → approval | dialog |
| 1:35 | `/rollup` | a batch → Verified with six checks | receipt |
| 1:45 | `/watchtower` | rejected batch + slashed clone | tx links |
| 1:55 | `/evidence` | the full list | count |

Before recording: switch the agent to the **demo** profile (or create it as demo), turn **Narrate** on, and close other tabs that use the microphone. After recording: **Pause** the agent (F9) so it stops spending.

---

## Appendix FA — Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Header "API offline" | API not running, or wrong `NEXT_PUBLIC_LZ_API` | `pnpm api`; for production, rebuild after changing the env (it is inlined) |
| Every POST fails with a CORS error | `LZ_ORIGIN` does not equal the page origin exactly | match scheme + host + port (`http://localhost:5173`) and restart the API |
| `/owner`: "Touch ID not verified" (401) | RP ID / origin mismatch | open `localhost`, not `127.0.0.1`; in production `LZ_RP_ID` = page host |
| `/owner`: PRF unsupported | the passkey provider has no PRF (some third-party managers) | use the system passkey manager in Chrome or Safari |
| Approval: "That passkey does not hold this owner's key" | a different passkey was chosen | pick the LAZARUS passkey created on `/owner` on this device |
| Approval: "this owner does not own that agent" (403) | the agent was created by the CLI or another owner | create the agent from `/agents/new` on this device |
| Approval: "approval expired; prepare again" | more than 5 minutes between prepare and submit | close the dialog and start the action again |
| Live feed empty, but data updates | SSE blocked by a proxy, or the API restarted | check `curl -N localhost:7300/v1/events`; the page reconnects by itself |
| Memory: "blob unavailable" | no host serves the checkpoint (hosts down, token mismatch) | check hosts are up; `LZ_PEER_TOKEN` equal everywhere (backend) |
| Memory: "owner cannot open this memory epoch" | that epoch was forgotten | expected after Forget |
| Rollup receipt "Not verified" on a fresh batch | the anchor is not on chain yet | wait one batch interval and click again |
| Build error "BigInt literals are not available" | `tsconfig` target below ES2022 | use the F1.4 tsconfig |
| Build error about `useSearchParams` and Suspense | `useSearchParams` used in a page | use `useQueryParam` (F5.3) |

## Appendix FB — Endpoint ↔ page matrix (for the backend teammate)

| Endpoint | Used by |
|---|---|
| `GET /v1/config` | Header, Footer, TxLink, Watchtower |
| `GET /v1/agents` | `/`, `/agents`, `/agents/new` (name check), Watchtower |
| `GET /v1/agents/:id` | `/`, agent layout (all three agent pages) |
| `GET /v1/agents/:id/memory` | Memory |
| `GET /v1/agents/:id/timeline` | Timeline |
| `GET /v1/batches` | Rollup, Watchtower |
| `GET /v1/receipts/:i`, `POST /v1/receipts/verify` | Rollup |
| `GET /v1/metrics` | `/` |
| `GET /v1/evidence` | Watchtower, Evidence |
| `GET /v1/catalog` | New agent |
| `GET /v1/reports/:hash` | (available for incident links) |
| `GET /v1/events` (SSE) | everywhere via `EventsProvider` |
| `POST /v1/owner/register/options`, `/verify` | Owner |
| `POST /v1/agents/prepare`, `/v1/actions/prepare`, `/v1/approvals/submit` | Approval dialog (New agent, Owner controls, Memory, Voice) |
| `POST /v1/voice/intent` | Voice |
| `POST /v1/demo/kill` | `/` |

If the backend changes any of these, update `lib/types.ts` and `scripts/contract.mjs` in the same commit; `npm run check -- 18` then tells you which page broke.

---

*End of the LAZARUS frontend build doc.*
