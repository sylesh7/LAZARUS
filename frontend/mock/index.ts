// MOCK: the whole mock layer is switched by this one flag (set in .env.local).
// Next.js inlines NEXT_PUBLIC_* at build time, so with the flag off every `if (MOCK)` branch
// and its dynamic import("@/mock/...") are dropped from the bundle.
export const MOCK = process.env.NEXT_PUBLIC_LZ_MOCK === "1";
