"use client";

import { FormEvent, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

type Stats = {
  sample: boolean;
  catalog: number;
  modeSlots: number;
  players: number;
  ballots: number;
  pickVotes: number;
  top: { id: number; name: string; image: string; votes: number }[];
  modes: {
    mode: number;
    label: string;
    ballots: number;
    players: number;
  }[];
  styles: { style: string; ballots: number; players: number }[];
};

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    const res = await fetch("/api/admin/stats", { cache: "no-store" });
    if (res.status === 401) {
      setStats(null);
      setLoading(false);
      return;
    }
    if (!res.ok) throw new Error("fail");
    setStats(await res.json());
    setError("");
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/stats", { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (res.status === 401) {
          setStats(null);
          return;
        }
        if (!res.ok) throw new Error("fail");
        setStats(await res.json());
        setError("");
      })
      .catch(() => {
        if (active) setError("تعذر تحميل الإحصائيات");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function login(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) {
      setError("كلمة المرور غير صحيحة");
      setLoading(false);
      return;
    }
    setPassword("");
    try {
      await load();
    } catch {
      setError("تعذر تحميل الإحصائيات");
      setLoading(false);
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setStats(null);
  }

  return (
    <main className="admin">
      <header className="admin-bar">
        <div>
          <p className="admin-kicker">MAINPUNKT</p>
          <h1>لوحة التحكم</h1>
        </div>
        <div className="admin-actions">
          <Link href="/">العبة</Link>
          {stats && (
            <button type="button" onClick={() => void logout()}>
              خروج
            </button>
          )}
        </div>
      </header>

      {loading && <p className="admin-note">جاري التحميل…</p>}

      {!loading && !stats && (
        <form className="admin-login" onSubmit={(e) => void login(e)}>
          <h2>دخول المشرف</h2>
          <p>
            أدخلي كلمة مرور المشرف لعرض الأصوات والتحليلات. محلياً بدون سر مضبوط
            استخدمي <code>admin</code>.
          </p>
          <label>
            كلمة المرور
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {error && <p className="admin-error">{error}</p>}
          <button type="submit">دخول</button>
        </form>
      )}

      {stats && (
        <div className="admin-body">
          {stats.sample && (
            <p className="admin-note">
              تعمل بكلمة المرور التجريبية حتى تضيفي سر ADMIN_PASSWORD.
            </p>
          )}
          <section className="admin-cards">
            <article>
              <strong>{stats.players}</strong>
              <span>لاعبون</span>
            </article>
            <article>
              <strong>{stats.ballots}</strong>
              <span>بطاقات تصويت</span>
            </article>
            <article>
              <strong>{stats.pickVotes}</strong>
              <span>اختيارات متقدمة</span>
            </article>
            <article>
              <strong>{stats.catalog}</strong>
              <span>قطع الكتالوج</span>
            </article>
          </section>

          <section className="admin-panel">
            <h2>حسب النوع</h2>
            <table>
              <thead>
                <tr>
                  <th>النوع</th>
                  <th>بطاقات</th>
                  <th>لاعبون</th>
                </tr>
              </thead>
              <tbody>
                {stats.styles.map((row) => (
                  <tr key={row.style}>
                    <td>{row.style}</td>
                    <td>{row.ballots}</td>
                    <td>{row.players}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="admin-panel">
            <h2>أكثر القطع تقدماً</h2>
            <div className="admin-top">
              {stats.top.length === 0 && <p>لا أصوات بعد.</p>}
              {stats.top.map((row) => (
                <article key={row.id}>
                  {row.image && (
                    <Image
                      unoptimized
                      src={row.image}
                      alt=""
                      width={72}
                      height={72}
                    />
                  )}
                  <div>
                    <strong>{row.name}</strong>
                    <span>{row.votes} صوت</span>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="admin-panel">
            <h2>أنشط الألعاب</h2>
            <table>
              <thead>
                <tr>
                  <th>اللعبة</th>
                  <th>بطاقات</th>
                  <th>لاعبون</th>
                </tr>
              </thead>
              <tbody>
                {stats.modes.length === 0 && (
                  <tr>
                    <td colSpan={3}>لا بيانات بعد.</td>
                  </tr>
                )}
                {stats.modes.map((row) => (
                  <tr key={row.mode}>
                    <td>{row.label}</td>
                    <td>{row.ballots}</td>
                    <td>{row.players}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </main>
  );
}
