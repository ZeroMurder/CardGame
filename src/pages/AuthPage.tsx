import { useState } from "react";
import { api } from "../services/api";
import type { UserProfile } from "../services/api";

const TOKEN_KEY = "nox_token";

interface Props {
  onAuth: (user: UserProfile) => void;
}

export default function AuthPage({ onAuth }: Props) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result =
        mode === "register"
          ? await api.register(name, email, password)
          : await api.login(email, password);
      localStorage.setItem(TOKEN_KEY, result.token);
      onAuth(result.user);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Login failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-screen">
      <div className="auth-backdrop" />
      <section className="auth-panel">
        <div className="brand-mark">NOX</div>
        <div className="eyebrow">TACTICAL CARDS</div>
        <h1>
          {mode === "login"
            ? "Return of the Summoner"
            : "Begin your chronicle"}
        </h1>
        <p className="muted">
          An adventure of ancient magic starts the moment you sign the
          pact.
        </p>

        <div className="auth-tabs">
          <button
            type="button"
            className={mode === "login" ? "active" : ""}
            onClick={() => setMode("login")}
          >
            Sign in
          </button>
          <button
            type="button"
            className={mode === "register" ? "active" : ""}
            onClick={() => setMode("register")}
          >
            Create account
          </button>
        </div>

        <form onSubmit={submit}>
          {mode === "register" && (
            <label>
              Summoner name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                minLength={2}
                maxLength={24}
                required
                placeholder="e.g. Shadowborn"
              />
            </label>
          )}
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="hero@example.com"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
              placeholder="At least 8 characters"
            />
          </label>
          {error && <div className="error">{error}</div>}
          <button className="gold-button wide" disabled={busy}>
            {busy
              ? "Opening gate…"
              : mode === "login"
                ? "Enter NOX"
                : "Create account"}
          </button>
        </form>

        <div className="auth-foot">The path starts here · build 1.0</div>
      </section>
    </main>
  );
}