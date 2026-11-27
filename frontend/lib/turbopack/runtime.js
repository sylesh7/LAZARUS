// Minimal port of the Turbopack browser runtime's module context.
// It lets the original (extracted) client modules run unchanged inside this
// Next.js app. Chunk loading is a no-op because every factory is registered
// up front by ./modules/index.js.

const factories = new Map(); // id -> factory
const cache = new Map(); // id -> module record
const hasOwn = Object.prototype.hasOwnProperty;
const toStringTag = typeof Symbol !== "undefined" && Symbol.toStringTag;

export function register(ids, factory) {
  for (const id of ids) if (!factories.has(id)) factories.set(id, factory);
}

function createRecord(id) {
  return { exports: {}, error: undefined, id, namespaceObject: undefined };
}
function getOrCreate(id) {
  let r = cache.get(id);
  if (r === undefined) cache.set(id, (r = createRecord(id)));
  return r;
}
function defineProp(obj, name, desc) {
  if (!hasOwn.call(obj, name)) Object.defineProperty(obj, name, desc);
}
function esm(exports, bindings, allowExtend) {
  defineProp(exports, "__esModule", { value: true });
  if (toStringTag) defineProp(exports, toStringTag, { value: "Module" });
  let i = 0;
  while (i < bindings.length) {
    const name = bindings[i++];
    const tag = bindings[i++];
    if (typeof tag === "number") {
      if (tag === 0) defineProp(exports, name, { value: bindings[i++], enumerable: true, writable: false });
      else throw Error(`unexpected tag: ${tag}`);
    } else if (typeof bindings[i] === "function") {
      defineProp(exports, name, { get: tag, set: bindings[i++], enumerable: true });
    } else {
      defineProp(exports, name, { get: tag, enumerable: true });
    }
  }
  if (!allowExtend) Object.seal(exports);
}

const getProto = Object.getPrototypeOf ? (o) => Object.getPrototypeOf(o) : (o) => o.__proto__;
const LEAF = [null, getProto({}), getProto([]), getProto(getProto)];
function interop(raw, ns, isEsModule) {
  const bindings = [];
  let defaultIdx = -1;
  for (let cur = raw; (typeof cur === "object" || typeof cur === "function") && !LEAF.includes(cur); cur = getProto(cur)) {
    for (const key of Object.getOwnPropertyNames(cur)) {
      bindings.push(key, ((o, k) => () => o[k])(raw, key));
      if (defaultIdx === -1 && key === "default") defaultIdx = bindings.length - 1;
    }
  }
  if (!(isEsModule && defaultIdx >= 0)) {
    if (defaultIdx >= 0) bindings.splice(defaultIdx, 1, 0, raw);
    else bindings.push("default", 0, raw);
  }
  esm(ns, bindings);
  return ns;
}

function Context(module, exports) {
  this.m = module;
  this.e = exports;
}
const ctx = Context.prototype;

function s(bindings, id, allowExtend) {
  let rec, exports;
  if (id != null) exports = (rec = getOrCreate(id)).exports;
  else { rec = this.m; exports = this.e; }
  rec.namespaceObject = exports;
  esm(exports, bindings, allowExtend);
}
function pushBinding(out, name, obj, key) {
  const d = Reflect.getOwnPropertyDescriptor(obj, key);
  if (d) {
    if ("value" in d) return void out.push(name, 0, d.value);
    if (d.get) return void out.push(name, d.get);
  }
  out.push(name, () => obj[key]);
}
function setExports(value, id) {
  (id != null ? getOrCreate(id) : this.m).exports = value;
}
function importNs(id) {
  const rec = load(id, this.m);
  if (rec.namespaceObject) return rec.namespaceObject;
  const raw = rec.exports;
  return (rec.namespaceObject = interop(
    raw,
    typeof raw === "function" ? function (...a) { return raw.apply(this, a); } : Object.create(null),
    raw && raw.__esModule
  ));
}

ctx.s = s;
ctx.S = function (list, id) {
  const out = [];
  let i = 0;
  while (i < list.length) {
    const src = list[i++];
    const start = i;
    while (i < list.length && list[i] !== 0) i++;
    const end = i;
    i++;
    const obj = typeof src === "string" || typeof src === "number" ? importNs.call(this, src) : src;
    if (end - start === 1) {
      const parts = list[start].split(",");
      for (let k = 0; k < parts.length; k += 2) pushBinding(out, parts[k], obj, parts[k + 1]);
    } else for (let k = start; k < end; k += 2) pushBinding(out, list[k], obj, list[k + 1]);
  }
  s.call(this, out, id);
};
const reexportMap = new WeakMap();
ctx.j = function (obj, id) {
  let rec, exports;
  if (id != null) exports = (rec = getOrCreate(id)).exports;
  else { rec = this.m; exports = this.e; }
  let sources = reexportMap.get(rec);
  if (!sources) {
    reexportMap.set(rec, (sources = []));
    const find = (k) => { if (k !== "default") for (const s of sources) if (hasOwn.call(s, k)) return s; };
    rec.exports = rec.namespaceObject = new Proxy(exports, {
      get(t, k) {
        if (hasOwn.call(t, k) || k === "default" || k === "__esModule") return Reflect.get(t, k);
        const s = find(k);
        return s && Reflect.get(s, k);
      },
      set: () => false,
      defineProperty: () => false,
      deleteProperty: () => false,
      has: (t, k) => Reflect.has(t, k) || (k !== "default" && k !== "__esModule" && find(k) !== undefined),
      ownKeys(t) {
        const keys = Reflect.ownKeys(t);
        for (const s of sources) for (const k of Reflect.ownKeys(s)) if (k !== "default" && !keys.includes(k)) keys.push(k);
        return keys;
      },
      getOwnPropertyDescriptor(t, k) {
        const d = Reflect.getOwnPropertyDescriptor(t, k);
        if (d || k === "default" || k === "__esModule") return d;
        const s = find(k);
        if (s) return { enumerable: true, configurable: true, get: () => Reflect.get(s, k) };
      },
    });
  }
  if (typeof obj === "object" && obj !== null) sources.push(obj);
};
ctx.v = setExports;
ctx.n = function (value, id) {
  const rec = id != null ? getOrCreate(id) : this.m;
  rec.exports = rec.namespaceObject = value;
};
ctx.i = importNs;
ctx.A = function (id) { return this.r(id)(importNs.bind(this)); };
ctx.t = function () { throw Error("Unexpected use of runtime require"); };
ctx.r = function (id) { return load(id, this.m).exports; };
ctx.f = function (map) {
  const strip = (p) => p.replace(/[?#].*$/, "");
  function req(p) {
    p = strip(p);
    if (hasOwn.call(map, p)) return map[p].module();
    const err = Error(`Cannot find module '${p}'`);
    err.code = "MODULE_NOT_FOUND";
    throw err;
  }
  req.keys = () => Object.keys(map);
  req.resolve = (p) => { p = strip(p); if (hasOwn.call(map, p)) return map[p].id(); throw Error(`Cannot find module '${p}'`); };
  req.import = async (p) => req(p);
  return req;
};
ctx.z = function () { throw Error("dynamic usage of require is not supported"); };
ctx.g = globalThis;
ctx.c = cache;
ctx.M = factories;
// Chunk loading: everything is already registered, so resolve immediately.
ctx.l = function () { return Promise.resolve(); };
ctx.L = function () { return Promise.resolve(); };
ctx.R = function (id) { const r = this.r(id); return r?.default ?? r; };
ctx.P = (p) => `/ROOT/${p ?? ""}`;
ctx.b = "/_next/";
ctx.X = "";
ctx.h = (p) => p;
ctx.q = function (url, id) { setExports.call(this, url, id); };

function load(id, parent) {
  const existing = cache.get(id);
  if (existing) {
    if (existing.error) throw existing.error;
    return existing;
  }
  const factory = factories.get(id);
  if (typeof factory !== "function") {
    throw Error(`Module ${id} was required from module ${parent?.id}, but its factory is not registered.`);
  }
  const rec = createRecord(id);
  cache.set(id, rec);
  try {
    factory(new Context(rec, rec.exports), rec, rec.exports);
  } catch (err) {
    rec.error = err;
    throw err;
  }
  if (rec.namespaceObject && rec.exports !== rec.namespaceObject) interop(rec.exports, rec.namespaceObject);
  return rec;
}

/** Require a module by its original Turbopack id and return its exports namespace. */
export function requireModule(id) {
  return importNs.call(new Context({ id: "app" }, {}), id);
}
