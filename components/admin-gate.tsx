"use client";

import { useState } from "react";
import { AdminDashboard } from "@/components/admin-dashboard";

export function AdminGate({ initialAuthed }: { initialAuthed: boolean }) {
  const [authed, setAuthed] = useState(initialAuthed);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        setError(
          res.status === 429
            ? "محاولات كثيرة. انتظري قليلاً."
            : "كلمة المرور غير صحيحة.",
        );
        return;
      }
      setPassword("");
      setAuthed(true);
    } catch {
      setError("تعذر الدخول.");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthed(false);
  }

  if (authed) {
    return <AdminDashboard onLogout={() => void logout()} />;
  }

  return (
    <main className="vault">
      <form className="vault-card" onSubmit={(e) => void login(e)}>
        <p className="vault-kicker">Mainpunkt</p>
        <h1>الورشة</h1>
        <p className="vault-hint">أدخلي كلمة المرور للمتابعة.</p>
        <label>
          <span>كلمة المرور</span>
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error && (
          <p className="vault-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy}>
          {busy ? "…" : "دخول"}
        </button>
      </form>
    </main>
  );
}
