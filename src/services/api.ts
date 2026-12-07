// src/services/api.ts
// ============================================================================
// API-клиент. В dev-режиме (локально) может ходить на реальный сервер.
// В production (на GitHub Pages) работает как Mock-API через localStorage,
// потому что GitHub Pages не поддерживает бэкенд.
// ============================================================================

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

// Ключи для localStorage
const TOKEN_KEY = "nox_token";
const USER_DB_KEY = "nox_mock_users_db";

// Проверяем, запущены ли мы на GitHub Pages (production)
const IS_PROD = "import.meta.env.PROD"; 
const REAL_API_URL = "http://localhost:5000/api"; // Если запустишь сервер локально

// ─── Утилиты для Mock-API ──────────────────────────────────────────────────

function getMockUsers(): Record<string, { password: string; profile: UserProfile }> {
  try {
    return JSON.parse(localStorage.getItem(USER_DB_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveMockUsers(db: Record<string, { password: string; profile: UserProfile }>) {
  localStorage.setItem(USER_DB_KEY, JSON.stringify(db));
}

function mockDelay(ms = 400): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ─── API ───────────────────────────────────────────────────────────────────

export const api = {
  async register(name: string, email: string, password: string): Promise<AuthResponse> {
    if (IS_PROD) {
      await mockDelay();
      const users = getMockUsers();
      if (users[email]) throw new Error("Этот Email уже зарегистрирован");
      
      const newUser: UserProfile = {
        id: `u-${Date.now()}`,
        name,
        email,
        level: 1,
        xp: 0,
        wins: 0
      };
      users[email] = { password, profile: newUser };
      saveMockUsers(users);
      
      return { token: `mock-${newUser.id}`, user: newUser };
    }

    // Реальный запрос к серверу (для локальной разработки)
    const res = await fetch(`${REAL_API_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    if (!res.ok) throw new Error("Ошибка регистрации");
    return res.json();
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    if (IS_PROD) {
      await mockDelay();
      const users = getMockUsers();
      const record = users[email];
      if (!record || record.password !== password) {
        throw new Error("Неверный Email или пароль");
      }
      return { token: `mock-${record.profile.id}`, user: record.profile };
    }

    const res = await fetch(`${REAL_API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) throw new Error("Неверный Email или пароль");
    return res.json();
  },

  async me(): Promise<{ user: UserProfile }> {
    if (IS_PROD) {
      await mockDelay(200);
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token || !token.startsWith("mock-")) throw new Error("No token");
      
      const userId = token.replace("mock-", "");
      const users = getMockUsers();
      const userEntry = Object.values(users).find((u) => u.profile.id === userId);
      
      if (!userEntry) throw new Error("User not found");
      return { user: userEntry.profile };
    }

    const res = await fetch(`${REAL_API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${localStorage.getItem(TOKEN_KEY)}` },
    });
    if (!res.ok) throw new Error("Unauthorized");
    return res.json();
  },

  async saveProgress(xp: number, wins: number): Promise<ProgressResponse> {
    if (IS_PROD) {
      await mockDelay(200);
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token || !token.startsWith("mock-")) throw new Error("No token");

      const userId = token.replace("mock-", "");
      const users = getMockUsers();
      
      // Ищем юзера по ID во всей "базе данных"
      let updatedUser: UserProfile | null = null;
      for (const email of Object.keys(users)) {
        if (users[email].profile.id === userId) {
          const u = users[email].profile;
          u.xp += xp;
          u.wins += wins;
          // Логика повышения уровня (каждые 200 XP)
          const newLevel = Math.floor(u.xp / 200) + 1;
          if (newLevel > u.level) u.level = newLevel;

          updatedUser = u;
          break;
        }
      }

      if (!updatedUser) throw new Error("User not found");
      saveMockUsers(users);
      return { user: updatedUser };
    }

    const res = await fetch(`${REAL_API_URL}/user/progress`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem(TOKEN_KEY)}`,
      },
      body: JSON.stringify({ xp, wins }),
    });
    if (!res.ok) throw new Error("Ошибка сохранения прогресса");
    return res.json();
  }
};