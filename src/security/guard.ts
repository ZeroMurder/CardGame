// src/security/guard.ts
// ═══════════════════════════════════════════════════════════════════
// Input normalisation for anything that ends up persisted or rendered.
//
// A note on SQL injection: actual SQL runs server-side, so the client
// counterpart is making sure an untrusted string cannot carry markup
// or control characters into a future query builder or the DOM. Each
// helper here is deliberately strict — refusing input is safer than
// massaging it into something “close enough”.
// ═══════════════════════════════════════════════════════════════════

const LIMITS = {
  name: 32,
  email: 254,
  password: 128,
  review: 500,
} as const;

const CONTROL = /[\u0000-\u001F\u007F]/g;
const MARKUP = /<\/?[a-z][^>]*>/gi;
const HANDLERS = /\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi;
const PROTOCOLS = /(?:javascript|data|vbscript)\s*:/gi;

function _scrub(text: string): string {
  return text
    .replace(CONTROL, "")
    .replace(HANDLERS, "")
    .replace(PROTOCOLS, "")
    .replace(MARKUP, "");
}

export function cleanName(value: string): string | null {
  const text = _scrub(String(value ?? "")).trim();
  if (text.length < 2 || text.length > LIMITS.name) return null;
  if (/[<>"'`\\]/.test(text)) return null;
  return text;
}

export function cleanEmail(value: string): string | null {
  const text = _scrub(String(value ?? "")).trim().toLowerCase();
  if (text.length > LIMITS.email) return null;
  if (!/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(text)) return null;
  return text;
}

export function cleanPassword(value: string): string | null {
  const text = String(value ?? "");
  if (text.length < 8 || text.length > LIMITS.password) return null;
  if (/\s/.test(text)) return null;
  if (!/[A-Za-z]/.test(text) || !/\d/.test(text)) return null;
  return text;
}

export function cleanReview(value: string): string | null {
  const text = _scrub(String(value ?? "")).trim();
  if (text.length < 10 || text.length > LIMITS.review) return null;
  return text;
}

export function clampInt(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}