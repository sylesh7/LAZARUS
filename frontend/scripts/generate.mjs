// Convert the scraped Bonanza Studios page (a Next.js/Turbopack build) into Next.js source.
//
//  1. Decodes the React Server Components payload (source/inline_scripts.js) — the exact
//     server-rendered tree, including the props each client component received — and
//     writes it out as readable JSX: app/layout.tsx, app/page.tsx, app/not-found.tsx,
//     components/layout/*, components/sections/*.
//  2. Unbundles the original client-side modules (canvas/LED/tunnel animations, nav,
//     timeline, counters, ...) from source/chunks into lib/turbopack/modules, so they run
//     unchanged through lib/turbopack/runtime.js.
//
// Usage: npm run generate   (then: npm run dev)
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "source");
const out = (p, s) => { fs.mkdirSync(path.dirname(path.join(ROOT, p)), { recursive: true }); fs.writeFileSync(path.join(ROOT, p), s); };

// ───────────────────────────── 1. RSC payload ─────────────────────────────
const inline = fs.readFileSync(path.join(SRC, "inline_scripts.js"), "utf8");
const pushed = [...inline.matchAll(/self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g)].map((m) => JSON.parse(`"${m[1]}"`));
const payload = pushed.join("");
const rows = {};
{
  let i = 0;
  while (i < payload.length) {
    const m = /^([0-9a-f]*):/.exec(payload.slice(i, i + 20));
    if (!m) { const nl = payload.indexOf("\n", i); i = nl < 0 ? payload.length : nl + 1; continue; }
    const id = m[1];
    i += m[0].length;
    if (payload[i] === "T") {
      const comma = payload.indexOf(",", i);
      const len = parseInt(payload.slice(i + 1, comma), 16);
      const text = Buffer.from(payload.slice(comma + 1), "utf8").subarray(0, len).toString("utf8");
      rows[id] = { t: "T", v: text };
      i = comma + 1 + text.length;
      continue;
    }
    const nl = payload.indexOf("\n", i);
    const line = payload.slice(i, nl < 0 ? payload.length : nl);
    i = nl < 0 ? payload.length : nl + 1;
    if (!id) continue;
    if (line[0] === "I") rows[id] = { t: "I", v: JSON.parse(line.slice(1)) };
    else { try { rows[id] = { t: "J", v: JSON.parse(line) }; } catch { rows[id] = { t: line[0], v: line }; } }
  }
}

// Client references that are framework plumbing rather than app components.
const ROUTER_OUTLET = new Set([39756]); // layout-router → {children}
const DROP = new Set([79520, 27201, 37457, 97367]); // next/script (umami analytics), IconMark, template, boundaries
const NEXT_IMAGE = 5500;

const FRAGMENT = Symbol("fragment");
const UNDEF = Symbol("undefined");
const usedClient = new Map(); // name -> module id

function resolve(v) {
  if (typeof v !== "string" || v[0] !== "$") return v;
  if (v === "$undefined") return UNDEF;
  if (v.startsWith("$$")) return v.slice(1);
  if (v === "$Sreact.fragment") return FRAGMENT;
  if (v === "$Sreact.suspense") return FRAGMENT;
  if (v === "$Infinity") return Infinity;
  if (v === "$-Infinity") return -Infinity;
  if (v === "$NaN") return NaN;
  if (v === "$-0") return -0;
  const m = /^\$[L@]?([0-9a-f]+)$/.exec(v);
  if (m && rows[m[1]]) {
    const r = rows[m[1]];
    if (r.t === "I") return { client: r.v[0], name: r.v[2] || "default" };
    if (r.t === "T") return r.v;
    if (r.t === "J") return resolve(r.v);
  }
  // Deduplicated value: "$<row>:props:children:0:…" — walk the path from that row.
  const p = /^\$([0-9a-f]+):(.+)$/.exec(v);
  if (p && rows[p[1]]) {
    let cur = resolve(`$${p[1]}`);
    for (const k of p[2].split(":")) {
      if (Array.isArray(cur) && cur[0] === "$" && cur.length === 4) cur = k === "props" ? cur[3] : k === "key" ? cur[2] : k === "type" ? cur[1] : cur[3]?.[k];
      else cur = cur?.[k];
      cur = resolve(cur);
    }
    return cur;
  }
  return v;
}

const IDENT = /^[A-Za-z_$][\w$]*$/;
const isEl = (v) => Array.isArray(v) && v[0] === "$" && v.length === 4;
const pad = (n) => "  ".repeat(n);

function deep(v) {
  // fully resolve references inside plain data
  v = resolve(v);
  if (Array.isArray(v) && !isEl(v)) return v.map(deep);
  return v;
}

function expr(v, d) {
  v = resolve(v);
  if (v === UNDEF) return "undefined";
  if (isEl(v)) return jsx(v, d).trim();
  if (Array.isArray(v)) {
    const items = v.map((x) => expr(x, d + 1));
    const flat = `[${items.join(", ")}]`;
    return flat.length < 90 && !flat.includes("\n") ? flat : `[\n${items.map((x) => pad(d + 1) + x).join(",\n")}\n${pad(d)}]`;
  }
  if (v && typeof v === "object" && !v.client) {
    const ents = Object.entries(v).filter(([, x]) => resolve(x) !== UNDEF).map(([k, x]) => `${IDENT.test(k) ? k : JSON.stringify(k)}: ${expr(x, d + 1)}`);
    if (!ents.length) return "{}";
    const flat = `{ ${ents.join(", ")} }`;
    return flat.length < 90 && !flat.includes("\n") ? flat : `{\n${ents.map((x) => pad(d + 1) + x).join(",\n")}\n${pad(d)}}`;
  }
  if (typeof v === "number" && !Number.isFinite(v)) return String(v);
  return JSON.stringify(v);
}

// Hooks: when a node matches, it is written to its own component file.
let extractors = [];
const extracted = []; // {name, file, node}

function tagOf(type) {
  const t = resolve(type);
  if (t === FRAGMENT) return { kind: "fragment" };
  if (typeof t === "string") return { kind: "tag", tag: t };
  if (t && t.client !== undefined) {
    if (ROUTER_OUTLET.has(t.client)) return { kind: "children" };
    if (DROP.has(t.client)) return { kind: "drop" };
    if (t.client === NEXT_IMAGE) return { kind: "tag", tag: "Image", image: true };
    const name = t.name === "default" ? (t.client === 5014 ? "LucideIcon" : `Client${t.client}`) : t.name;
    usedClient.set(name, { id: t.client, exp: t.name });
    return { kind: "tag", tag: name, client: true };
  }
  throw new Error("unknown element type " + JSON.stringify(type));
}

function children(c, d) {
  c = resolve(c);
  if (c === UNDEF || c === null || c === undefined || c === false || c === true) return "";
  if (Array.isArray(c) && !isEl(c)) return c.map((x) => children(x, d)).join("");
  if (isEl(c)) return jsx(c, d);
  if (typeof c === "string") {
    if (!c) return "";
    const raw = /^[^{}<>&\n"']+$/.test(c) && c.trim() === c;
    return pad(d) + (raw ? c : `{${JSON.stringify(c)}}`) + "\n";
  }
  if (typeof c === "number") return `${pad(d)}{${c}}\n`;
  return `${pad(d)}{${expr(c, d)}}\n`;
}

function jsx(el, d) {
  const [, type, key, props0] = el;
  const props = props0 || {};
  for (const ex of extractors) {
    const name = ex(el);
    if (name) { extracted.push({ name, node: el }); return `${pad(d)}<${name} />\n`; }
  }
  const t = tagOf(type);
  if (t.kind === "drop") return "";
  if (t.kind === "children") return `${pad(d)}{children}\n`;
  const attrs = [];
  if (key != null && t.kind !== "fragment") attrs.push(`key=${JSON.stringify(String(key))}`);
  for (const [k, raw] of Object.entries(props)) {
    if (k === "children") continue;
    const v = resolve(raw);
    if (v === UNDEF) continue;
    if (typeof v === "string" && !/["&\n{}]/.test(v)) attrs.push(`${k}="${v}"`);
    else if (v === true && !t.client) attrs.push(k);
    else attrs.push(`${k}={${expr(v, d + 1)}}`);
  }
  const kids = children(props.children, d + 1);
  if (t.kind === "fragment") {
    if (key != null) { usedFragment = true; return `${pad(d)}<Fragment key=${JSON.stringify(String(key))}>\n${kids}${pad(d)}</Fragment>\n`; }
    return `${pad(d)}<>\n${kids}${pad(d)}</>\n`;
  }
  if (t.image) usedImage = true;
  let open = `<${t.tag}${attrs.length ? " " + attrs.join(" ") : ""}`;
  if (open.length > 100) open = `<${t.tag}\n${attrs.map((a) => pad(d + 1) + a).join("\n")}\n${pad(d)}`;
  if (!kids) return `${pad(d)}${open}${open.includes("\n") ? "" : " "}/>\n`;
  return `${pad(d)}${open}>\n${kids}${pad(d)}</${t.tag}>\n`;
}

let usedImage = false, usedFragment = false;
function moduleSource(name, body, { withChildren = false, header = "" } = {}) {
  const imports = [];
  if (usedFragment) imports.push('import { Fragment } from "react";');
  if (usedImage) imports.push('import Image from "next/image";');
  const clientNames = [...usedClient.keys()].filter((n) => new RegExp(`<${n}[\\s/>]`).test(body)).sort();
  if (clientNames.length) imports.push(`import { ${clientNames.join(", ")} } from "@/components/client";`);
  const local = [...new Set([...body.matchAll(/<([A-Z]\w*) \/>/g)].map((m) => m[1]))].filter((n) => extracted.some((e) => e.name === n) && n !== name);
  for (const n of local) imports.push(`import ${n} from "${extracted.find((e) => e.name === n).importPath}";`);
  return `${imports.join("\n")}${imports.length ? "\n\n" : ""}${header}export default function ${name}(${withChildren ? "{ children }: { children: React.ReactNode }" : ""}) {\n  return (\n${body.replace(/\n$/, "")}\n  );\n}\n`;
}

function emitFile(file, name, node, opts = {}) {
  usedImage = false; usedFragment = false;
  const body = jsx(node, 2);
  out(file, moduleSource(name, body, opts));
}

// ── layout (row 7: <html>…) — header/nav/footer pulled into their own files
const layoutNames = { TopNav: "Header", BottomNav: "BottomNavigation" };
const layoutFiles = [];
extractors = [
  (el) => {
    const t = resolve(el[1]);
    if (t && t.client !== undefined && layoutNames[t.name]) {
      const n = layoutNames[t.name];
      layoutFiles.push({ name: n, node: el });
      return n;
    }
    if (t === "footer") { layoutFiles.push({ name: "Footer", node: el }); return "Footer"; }
    if (t && t.client === 45173 && el[3]?.className === "hP-FLq_edge") { layoutFiles.push({ name: "FooterEdge", node: el }); return "FooterEdge"; }
  },
];
usedImage = false; usedFragment = false;
const layoutBody = jsx(rows["7"].v, 2);
const layoutFlags = { usedImage, usedFragment };
extractors = [];
for (const f of layoutFiles) {
  const e = extracted.find((x) => x.name === f.name);
  e.importPath = `@/components/layout/${f.name}`;
  emitFile(`components/layout/${f.name}.tsx`, f.name, f.node);
}
const metadata = `export const metadata: Metadata = {
  title: "Bonanza Studios | AI-Native Product Design and Development, Berlin",
  description:
    "Bonanza Studios is an AI-native product design and development studio in Berlin. Clickable prototype in 2 weeks, live product in 90 days, senior team only.",
  openGraph: {
    title: "Bonanza Studios | AI-Native Product Design and Development, Berlin",
    description:
      "Bonanza Studios is an AI-native product design and development studio in Berlin. Clickable prototype in 2 weeks, live product in 90 days, senior team only.",
    siteName: "Bonanza Studios",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Bonanza Studios | AI-Native Product Design and Development, Berlin",
    description:
      "Bonanza Studios is an AI-native product design and development studio in Berlin. Clickable prototype in 2 weeks, live product in 90 days, senior team only.",
  },
};

`;
{
  const styles = fs.readdirSync(path.join(ROOT, "styles")).filter((f) => f.endsWith(".css")).sort();
  const header = `${styles.map((f) => `import "@/styles/${f}";`).join("\n")}\n\n${metadata}`;
  ({ usedImage, usedFragment } = layoutFlags);
  let src = moduleSource("RootLayout", layoutBody, { withChildren: true, header });
  src = `import type { Metadata } from "next";\n` + src;
  out("app/layout.tsx", src);
}

// ── page (row 1c: <main>…) — one file per top-level block, in original order
const SECTION_NAMES = ["HeroSection", "TimelineSection", "ProductsShipped", "Services", "CaseStudies", "Strategy", "Initiative", "CtaEnding"];
{
  const main = resolve(rows["1c"].v);
  const kids = deep(main[3].children).filter((k) => k !== UNDEF && k != null);
  if (kids.length !== SECTION_NAMES.length) throw new Error(`expected ${SECTION_NAMES.length} sections, got ${kids.length}`);
  kids.forEach((node, i) => emitFile(`components/sections/${SECTION_NAMES[i]}.tsx`, SECTION_NAMES[i], node));
  const imports = SECTION_NAMES.map((n) => `import ${n} from "@/components/sections/${n}";`).join("\n");
  out("app/page.tsx", `${imports}\n\nexport default function Home() {\n  return (\n    <main>\n${SECTION_NAMES.map((n) => `      <${n} />`).join("\n")}\n    </main>\n  );\n}\n`);
}

// ── 404 page (row 2a)
emitFile("app/not-found.tsx", "NotFound", rows["2a"].v);

// ── client component registry
{
  const lines = [...usedClient.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([name, { id, exp }]) => `export const ${name} = requireModule(${id})${exp === "default" ? ".default" : "." + exp};`);
  out("components/client.ts", `"use client";\n// Original client components, run unchanged through the Turbopack runtime shim.\n// Generated by scripts/generate.mjs — ids are the original Turbopack module ids.\nimport { requireModule } from "@/lib/turbopack/runtime";\nimport "@/lib/turbopack/externals";\nimport "@/lib/turbopack/modules";\n\n${lines.join("\n")}\n`);
}

// ───────────────────────────── 2. client modules ─────────────────────────────
const EXTERNAL = new Set([5500, 43476, 71645, 18566, 74080, 22016, 70703]); // provided by lib/turbopack/externals.js
const sandbox = { TURBOPACK: [], document: undefined, self: {} };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
const chunkDir = path.join(SRC, "chunks");
for (const f of fs.readdirSync(chunkDir).filter((f) => f.endsWith(".js") && !f.startsWith("turbopack_"))) {
  try { vm.runInContext(fs.readFileSync(path.join(chunkDir, f), "utf8"), sandbox, { filename: f }); }
  catch (e) { console.warn(`  skipped ${f}: ${e.message}`); }
}
const factoryOf = new Map(); // id -> {src, ids}
for (const entry of sandbox.TURBOPACK) {
  if (!Array.isArray(entry)) continue;
  let pending = [];
  for (const x of entry) {
    if (typeof x === "number") pending.push(x);
    else if (typeof x === "function") { const rec = { src: x.toString(), ids: pending }; for (const id of pending) if (!factoryOf.has(id)) factoryOf.set(id, rec); pending = []; }
    else pending = [];
  }
}
const roots = [...usedClient.values()].map((c) => c.id);
const included = new Set();
const missing = new Set();
const queue = [...roots];
while (queue.length) {
  const id = queue.shift();
  if (EXTERNAL.has(id)) continue;
  const rec = factoryOf.get(id);
  if (!rec) { missing.add(id); continue; }
  if (included.has(rec)) continue;
  included.add(rec);
  for (const m of rec.src.matchAll(/\b\w\.(?:[rifAR])\((\d+)\)/g)) queue.push(+m[1]);
  for (const m of rec.src.matchAll(/then\(\(\)=>\w\((\d+)\)\)/g)) queue.push(+m[1]);
}
fs.rmSync(path.join(ROOT, "lib/turbopack/modules"), { recursive: true, force: true });
const reg = [];
for (const rec of included) {
  const named = (rec.src.match(/\.s\(\["([A-Za-z_$][\w$]*)"/) || [])[1];
  const base = `m${rec.ids[0]}${named && named.length > 1 ? "-" + named : ""}`;
  out(`lib/turbopack/modules/${base}.js`, `// Original Turbopack module ${rec.ids.join(", ")}\nexport default ${rec.src};\n`);
  reg.push({ base, ids: rec.ids });
}
reg.sort((a, b) => a.ids[0] - b.ids[0]);
out(
  "lib/turbopack/modules/index.js",
  `import { register } from "../runtime";\n${reg.map((r, i) => `import f${i} from "./${r.base}";`).join("\n")}\n\n${reg.map((r, i) => `register([${r.ids.join(", ")}], f${i});`).join("\n")}\n`
);

console.log(`layout: ${layoutFiles.map((f) => f.name).join(", ")}`);
console.log(`sections: ${SECTION_NAMES.join(", ")}`);
console.log(`client components: ${[...usedClient.keys()].sort().join(", ")}`);
console.log(`client modules: ${included.size}${missing.size ? `, MISSING: ${[...missing].join(", ")}` : ""}`);
