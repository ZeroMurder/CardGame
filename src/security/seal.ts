// src/security/seal.ts
// ═══════════════════════════════════════════════════════════════════
// Credential sealing for the browser-local MVP.
// Password verifiers are stored as PBKDF2-SHA-256 digests with a
// per-record salt, then packed into a compact base58 string. The
// public surface is intentionally narrow: seal and verify, nothing else.
//
// Notes that matter:
//   • crypto.subtle requires a secure context (HTTPS or localhost).
//   • This is defence-in-depth for localStorage; a real deployment
//     must hash on the server (argon2id / bcrypt) and never ship the
//     raw password past the TLS boundary.
// ═══════════════════════════════════════════════════════════════════

const ITERATIONS = 210_000;
const SALT_BYTES = 16;
const KEY_BYTES = 32;

// Crockford-flavoured base58: no 0/O/I/l confusion, stable ordering.
const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

const _entropy = (n: number): Uint8Array =>
  crypto.getRandomValues(new Uint8Array(n));

async function _stretch(secret: string, salt: Uint8Array): Promise<Uint8Array> {
  const base = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: ITERATIONS, hash: "SHA-256" },
    base,
    KEY_BYTES * 8,
  );
  return new Uint8Array(bits);
}

function _pack(bytes: Uint8Array): string {
  let n = 0n;
  for (const b of bytes) n = (n << 8n) | BigInt(b);
  let out = "";
  while (n > 0n) {
    out = ALPHABET[Number(n % 58n)] + out;
    n /= 58n;
  }
  for (const b of bytes) {
    if (b === 0) out = ALPHABET[0] + out;
    else break;
  }
  return out || "1";
}

function _unpack(text: string): Uint8Array {
  let n = 0n;
  for (const ch of text) {
    const idx = ALPHABET.indexOf(ch);
    if (idx < 0) throw new Error("encoding");
    n = n * 58n + BigInt(idx);
  }
  const out: number[] = [];
  while (n > 0n) {
    out.unshift(Number(n & 0xffn));
    n >>= 8n;
  }
  return new Uint8Array(out);
}

function _equal(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Build an opaque verifier for the given secret. Persist only the
 * returned string; the original secret never touches storage.
 */
export async function glyph(secret: string): Promise<string> {
  const salt = _entropy(SALT_BYTES);
  const key = await _stretch(secret, salt);
  return `${_pack(salt)}.${_pack(key)}`;
}

/**
 * Re-derive the verifier from the supplied secret and compare it
 * against the stored value in constant time.
 */
export async function attune(secret: string, stored: string): Promise<boolean> {
  const [saltPart, keyPart] = stored.split(".");
  if (!saltPart || !keyPart) return false;
  try {
    const salt = _unpack(saltPart);
    const expected = _pack(await _stretch(secret, salt));
    return _equal(expected, keyPart);
  } catch {
    return false;
  }
}