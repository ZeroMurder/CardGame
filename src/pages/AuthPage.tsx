import { useCallback, useMemo, useState } from "react";
import { api, type UserProfile } from "../services/api";
import { cleanEmail, cleanName, cleanPassword } from "../security/guard";

const TOKEN_KEY = "nox_token";

type Mode = "login" | "register";

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
}

interface Props {
  onAuth: (user: UserProfile) => void;
}

export default function AuthPage({ onAuth }: Props) {
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const strength = useMemo(() => {
    let score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return Math.min(score, 5);
  }, [password]);

  const submit = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      setFormError("");
      setFieldErrors({});

      const errors: FieldErrors = {};
      if (mode === "register" && !cleanName(name)) {
        errors.name = "От 2 до 32 символов, без специальных знаков.";
      }
      if (!cleanEmail(email)) {
        errors.email = "Введите корректный email.";
      }
      if (!cleanPassword(password)) {
        errors.password = "Минимум 8 символов, буква и цифра, без пробелов.";
      }
      if (Object.keys(errors).length) {
        setFieldErrors(errors);
        return;
      }

      setBusy(true);
      try {
        const result =
          mode === "register"
            ? await api.register(name, email, password)
            : await api.login(email, password);
        localStorage.setItem(TOKEN_KEY, result.token);
        onAuth(result.user);
      } catch (e) {
        setFormError(
          e instanceof Error ? e.message : "Не удалось войти. Попробуйте позже.",
        );
      } finally {
        setBusy(false);
      }
    },
    [mode, name, email, password, onAuth],
  );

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
          An adventure of ancient magic starts the moment you sign the pact.
        </p>

        <div className="auth-tabs">
          <button
            type="button"
            className={mode === "login" ? "active" : ""}
            onClick={() => {
              setMode("login");
              setFieldErrors({});
              setFormError("");
            }}
          >
            Sign in
          </button>
          <button
            type="button"
            className={mode === "register" ? "active" : ""}
            onClick={() => {
              setMode("register");
              setFieldErrors({});
              setFormError("");
            }}
          >
            Create account
          </button>
        </div>

        <form onSubmit={submit} noValidate>
          {mode === "register" && (
            <label>
              Summoner name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="nickname"
                aria-invalid={Boolean(fieldErrors.name)}
                placeholder="e.g. Shadowborn"
              />
              {fieldErrors.name && <span role="alert">{fieldErrors.name}</span>}
            </label>
          )}

          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              aria-invalid={Boolean(fieldErrors.email)}
              placeholder="hero@example.com"
            />
            {fieldErrors.email && <span role="alert">{fieldErrors.email}</span>}
          </label>

          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              aria-invalid={Boolean(fieldErrors.password)}
              placeholder="At least 8 characters"
            />
            {mode === "register" && password.length > 0 && (
              <span className="strength" aria-hidden>
                {Array.from({ length: 5 }, (_, i) => (
                  <i key={i} className={i < strength ? "on" : ""} />
                ))}
              </span>
            )}
            {fieldErrors.password && (
              <span role="alert">{fieldErrors.password}</span>
            )}
          </label>

          {formError && <div className="error">{formError}</div>}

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