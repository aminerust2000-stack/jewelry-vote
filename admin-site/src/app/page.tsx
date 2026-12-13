"use client";

import { useEffect, useState } from "react";

type Stats = {
  sample?: boolean;
  catalog: number;
  players: number;
  ballots: number;
  pickVotes: number;
  viewer?: string;
  top: { id: number; name: string; image: string; votes: number }[];
  modes: { mode: number; label: string; ballots: number; players: number }[];
  styles: { style: string; ballots: number; players: number }[];
  error?: string;
};

export default function AdminHome() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/stats", { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (res.status === 401) {
          setError("يلزم تسجيل الدخول بحساب Cursor.");
          return;
        }
        if (!res.ok) throw new Error("fail");
        setStats(await res.json());
      })
      .catch(() => {
        if (active) setError("تعذر تحميل الإحصائيات.");
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <main>
      <header>
        <div>
          <p className="kicker">Jewelry Vote</p>
          <h1>لوحة التحكم</h1>
        </div>
        {stats?.viewer && <p className="muted">{stats.viewer}</p>}
      </header>

      {error && <p className="note">{error}</p>}
      {!stats && !error && <p className="muted">جاري التحميل…</p>}

      {stats && (
        <>
          {stats.sample && (
            <p className="note">
              بيانات تجريبية محلياً حتى يُربط ADMIN_PASSWORD ويُنشر الموقع
              الخاص.
            </p>
          )}
          <section className="cards">
            <article>
              <strong>{stats.players}</strong>
              <span>لاعبون</span>
            </article>
            <article>
              <strong>{stats.ballots}</strong>
              <span>بطاقات</span>
            </article>
            <article>
              <strong>{stats.pickVotes}</strong>
              <span>اختيارات</span>
            </article>
            <article>
              <strong>{stats.catalog}</strong>
              <span>قطع</span>
            </article>
          </section>

          <section className="panel">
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

          <section className="panel">
            <h2>أكثر القطع تقدماً</h2>
            <div className="top">
              {stats.top.length === 0 && <p className="muted">لا أصوات بعد.</p>}
              {stats.top.map((row) => (
                <article key={row.id}>
                  {row.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={row.image} alt="" />
                  ) : null}
                  <div>
                    <strong>{row.name}</strong>
                    <div className="muted">{row.votes} صوت</div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="panel">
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
        </>
      )}
    </main>
  );
}
