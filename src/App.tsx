import { useEffect, useState } from "react";
import AuthPage from "./pages/AuthPage";
import GamePage from "./pages/GamePage";
import { api } from "./services/api";
import type { UserProfile } from "./services/api";

const TOKEN_KEY = "nox_token";

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      setLoading(false);
      return;
    }
    api
      .me()
      .then((result) => setUser(result.user))
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }

  async function updateProgress(xp: number, wins: number) {
    try {
      const result = await api.saveProgress(xp, wins);
      setUser(result.user);
    } catch {
      // API временно недоступно — игру не роняем.
    }
  }

  if (loading) {
    return (
      <div className="loading-screen">
        CardM<span>GATE OPENS</span>
        <small>Awaiting summoner…</small>
      </div>
    );
  }
  return user ? (
    <GamePage user={user} onLogout={logout} onProgress={updateProgress} />
  ) : (
    <AuthPage onAuth={setUser} />
  );
}
