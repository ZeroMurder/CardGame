// src/services/api.ts
// ============================================================================
// API-клиент. В dev-режиме может ходить на реальный сервер.
// В production (на GitHub Pages) работает как Mock-API через localStorage.
//
// Mock-хранилище:
//   • пароль → verifier (PBKDF2-SHA-256, см. security/seal.ts)
//   • каждая запись получает случайный nonce, он же — часть токена;
//     подделать `mock.<id>.<nonce>` без доступа к localStorage нельзя.
//   • старый формат с полем password silently выбрасывается при чтении.
// ============================================================================

import { attune, glyph } from "../security/seal";
import { cleanEmail, cleanName, cleanPassword } from "../security/guard";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  level: number;
  xp: number;
  wins: number;
}

interface AuthResponse {
  token: string;
  user: UserProfile;
}

interface ProgressResponse {
  user: UserProfile;
}

interface MockRecord {
  verifier: string;
  profile: UserProfile;
  nonce: string;
}

const TOKEN_KEY = "nox_token";
const USER_DB_KEY = "nox_mock_users_db";
const XP_PER_LEVEL = 200;
const XP_CEILING = 10_000;
const WINS_CEILING = 100;

const IS_PROD = import.meta.env.PROD;
const REAL_API_URL = "http://localhost:5000/api";

// ─── Утилиты для Mock-API ──────────────────────────────────────────────────

function randomHex(bytes = 16): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function readDb(): Record<string, MockRecord> {
  try {
    const raw = localStorage.getItem(USER_DB_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};

    const out: Record<string, MockRecord> = {};
    for (const [email, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!value || typeof value !== "object") continue;
      const v = value as Record<string, unknown>;
      // Записи старого формата (password в открытом виде) отбрасываем.
      if (
        typeof v.verifier === "string" &&
        typeof v.nonce === "string" &&
        v.profile &&
        typeof v.profile === "object"
      ) {
        out[email] = v as unknown as MockRecord;
      }
    }
    return out;
  } catch {
    return {};
  }
}

function writeDb(db: Record<string, MockRecord>): void {
  localStorage.setItem(USER_DB_KEY, JSON.stringify(db));
}

function tokenFor(userId: string, nonce: string): string {
  return `mock.${userId}.${nonce}`;
}

function parseToken(token: string): { userId: string; nonce: string } | null {
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "mock") return null;
  const [, userId, nonce] = parts;
  if (!userId || !nonce) return null;
  return { userId, nonce };
}

function resolveSession(): { email: string; record: MockRecord } {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) throw new Error("Unauthorized");
  const parsed = parseToken(token);
  if (!parsed) throw new Error("Unauthorized");

  const db = readDb();
  for (const [email, record] of Object.entries(db)) {
    if (record.profile.id === parsed.userId && record.nonce === parsed.nonce) {
      return { email, record };
    }
  }
  throw new Error("Unauthorized");
}

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.trunc(value)));
}

function mockDelay(ms = 400): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ─── API ───────────────────────────────────────────────────────────────────

export const api = {
  async register(
    name: string,
    email: string,
    password: string,
  ): Promise<AuthResponse> {
    const safeName = cleanName(name);
    const safeEmail = cleanEmail(email);
    const safePassword = cleanPassword(password);
    if (!safeName || !safeEmail || !safePassword) {
      throw new Error("Проверьте введённые данные");
    }

    if (IS_PROD) {
      await mockDelay();
      const db = readDb();
      if (db[safeEmail]) throw new Error("Этот Email уже зарегистрирован");

      const profile: UserProfile = {
        id: `u-${randomHex(6)}`,
        name: safeName,
        email: safeEmail,
        level: 1,
        xp: 0,
        wins: 0,
      };
      const record: MockRecord = {
        verifier: await glyph(safePassword),
        profile,
        nonce: randomHex(16),
      };
      db[safeEmail] = record;
      writeDb(db);

      return { token: tokenFor(profile.id, record.nonce), user: profile };
    }

    const res = await fetch(`${REAL_API_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: safeName,
        email: safeEmail,
        password: safePassword,
      }),
    });
    if (!res.ok) throw new Error("Ошибка регистрации");
    return res.json();
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    const safeEmail = cleanEmail(email);
    const safePassword = cleanPassword(password);
    // Единый ответ не раскрывает, что именно неверно.
    if (!safeEmail || !safePassword) {
      throw new Error("Неверный Email или пароль");
    }

    if (IS_PROD) {
      await mockDelay();
      const db = readDb();
      const record = db[safeEmail];
      if (!record) throw new Error("Неверный Email или пароль");

      const ok = await attune(safePassword, record.verifier);
      if (!ok) throw new Error("Неверный Email или пароль");

      return {
        token: tokenFor(record.profile.id, record.nonce),
        user: record.profile,
      };
    }

    const res = await fetch(`${REAL_API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: safeEmail, password: safePassword }),
    });
    if (!res.ok) throw new Error("Неверный Email или пароль");
    return res.json();
  },

  async me(): Promise<ProgressResponse> {
    if (IS_PROD) {
      await mockDelay(200);
      const { record } = resolveSession();
      return { user: record.profile };
    }

    const res = await fetch(`${REAL_API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${localStorage.getItem(TOKEN_KEY)}` },
    });
    if (!res.ok) throw new Error("Unauthorized");
    return res.json();
  },

  async saveProgress(xp: number, wins: number): Promise<ProgressResponse> {
    const safeXp = clampInt(xp, 0, XP_CEILING);
    const safeWins = clampInt(wins, 0, WINS_CEILING);

    if (IS_PROD) {
      await mockDelay(200);
      const { email } = resolveSession();
      const db = readDb();
      const record = db[email];
      if (!record) throw new Error("User not found");

      const u = record.profile;
      u.xp += safeXp;
      u.wins += safeWins;
      const newLevel = Math.floor(u.xp / XP_PER_LEVEL) + 1;
      if (newLevel > u.level) u.level = newLevel;

      writeDb(db);
      return { user: u };
    }

    const res = await fetch(`${REAL_API_URL}/user/progress`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem(TOKEN_KEY)}`,
      },
      body: JSON.stringify({ xp: safeXp, wins: safeWins }),
    });
    if (!res.ok) throw new Error("Ошибка сохранения прогресса");
    return res.json();
  },
};