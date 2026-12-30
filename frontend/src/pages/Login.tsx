import { useState } from "react";

import { post, type Session } from "../api";
import { ErrorNote } from "../components/ui";

export default function Login({ onLogin }: { onLogin: (s: Session) => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      onLogin(await post<Session>("/auth/login/", { username, password }));
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <form onSubmit={submit} className="login-form">
        <h1>Торговый агент</h1>
        <p className="muted">Войдите, чтобы следить за торговым агентом и управлять им.</p>
        <label className="field">
          <span>Логин</span>
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus required />
        </label>
        <label className="field">
          <span>Пароль</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </label>
        <ErrorNote error={error} />
        <button className="btn btn-primary" disabled={busy}>{busy ? "Входим…" : "Войти"}</button>
      </form>
    </div>
  );
}
