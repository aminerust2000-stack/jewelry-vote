"use client";

import { useCallback, useEffect, useState } from "react";

type Stats = {
  catalog: number;
  players: number;
  ballots: number;
  pickVotes: number;
  top: { id: number; name: string; image: string; votes: number }[];
  modes: { mode: number; label: string; ballots: number; players: number }[];
  styles: { style: string; ballots: number; players: number }[];
};

type Raffle = {
  entrants: number;
  totalWeight: number;
  entries: {
    name: string;
    email: string | null;
    phone: string | null;
    points: number;
    chance: number;
    createdAt: string;
  }[];
  draws: {
    id: number;
    winnerName: string;
    winnerEmail: string | null;
    winnerPhone: string | null;
    winnerPoints: number;
    entrants: number;
    totalWeight: number;
    drawnBy: string | null;
    drawnAt: string;
  }[];
};

type DrawResult = {
  winner: {
    name: string;
    email: string | null;
    phone: string | null;
    points: number;
    chance: number;
  };
  draw: { entrants: number };
};

export function AdminDashboard({ onLogout }: { onLogout: () => void }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [raffle, setRaffle] = useState<Raffle | null>(null);
  const [error, setError] = useState("");
  const [drawing, setDrawing] = useState(false);
  const [lastDraw, setLastDraw] = useState<DrawResult | null>(null);
  const [drawError, setDrawError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [sRes, rRes] = await Promise.all([
        fetch("/api/admin/stats", { cache: "no-store", credentials: "same-origin" }),
        fetch("/api/admin/raffle", { cache: "no-store", credentials: "same-origin" }),
      ]);
      if (sRes.status === 401 || rRes.status === 401) {
        onLogout();
        return;
      }
      if (!sRes.ok) throw new Error("stats");
      setStats(await sRes.json());
      if (rRes.ok) setRaffle(await rRes.json());
    } catch {
      setError("تعذر تحميل البيانات.");
    }
  }, [onLogout]);

  useEffect(() => {
    void load();
  }, [load]);

  async function pickWinner() {
    if (drawing) return;
    if (
      !window.confirm(
        "اختيار فائز الآن؟ السحب موزون حسب النقاط (نقاط أكثر = فرصة أكبر).",
      )
    ) {
      return;
    }
    setDrawing(true);
    setDrawError("");
    try {
      const res = await fetch("/api/admin/raffle", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "draw", drawnBy: "atelier" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDrawError(
          data.error === "empty"
            ? "لا يوجد مشاركون في السحب بعد."
            : "تعذر اختيار الفائز.",
        );
        return;
      }
      setLastDraw(data as DrawResult);
      await load();
    } catch {
      setDrawError("تعذر اختيار الفائز.");
    } finally {
      setDrawing(false);
    }
  }

  return (
    <main className="vault vault-dash">
      <header className="vault-head">
        <div>
          <p className="vault-kicker">Jewelry Vote</p>
          <h1>لوحة التحكم</h1>
        </div>
        <button type="button" className="vault-ghost" onClick={onLogout}>
          خروج
        </button>
      </header>

      {error && <p className="vault-note">{error}</p>}
      {!stats && !error && <p className="vault-muted">جاري التحميل…</p>}

      {stats && (
        <>
          <section className="vault-cards">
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

          <section className="vault-panel">
            <div className="vault-panel-head">
              <div>
                <h2>السحب والاختيار</h2>
                <p className="vault-muted">
                  الوزن = نقاط التقدم. التواصل يظهر هنا فقط بعد الدخول.
                </p>
              </div>
              <button
                className="vault-draw"
                type="button"
                disabled={drawing || !raffle || raffle.entrants < 1}
                onClick={() => void pickWinner()}
              >
                {drawing ? "جاري السحب…" : "اختيار الفائز"}
              </button>
            </div>

            {drawError && <p className="vault-note">{drawError}</p>}

            {lastDraw && (
              <div className="vault-winner">
                <p className="vault-kicker">الفائز الأخير</p>
                <strong>{lastDraw.winner.name}</strong>
                <p className="vault-muted">
                  {lastDraw.winner.points} نقطة · {lastDraw.winner.chance}% · من{" "}
                  {lastDraw.draw.entrants} مشارك
                </p>
                {(lastDraw.winner.email || lastDraw.winner.phone) && (
                  <p className="vault-contact">
                    {lastDraw.winner.email && (
                      <span>البريد: {lastDraw.winner.email}</span>
                    )}
                    {lastDraw.winner.phone && (
                      <span>الجوال: {lastDraw.winner.phone}</span>
                    )}
                  </p>
                )}
              </div>
            )}

            <div className="vault-cards vault-cards-3">
              <article>
                <strong>{raffle?.entrants ?? "—"}</strong>
                <span>مشاركون</span>
              </article>
              <article>
                <strong>{raffle?.totalWeight ?? "—"}</strong>
                <span>إجمالي الوزن</span>
              </article>
              <article>
                <strong>{raffle?.draws?.length ?? 0}</strong>
                <span>سحبات</span>
              </article>
            </div>

            <h3>المشاركون</h3>
            <table>
              <thead>
                <tr>
                  <th>اللاعب</th>
                  <th>نقاط</th>
                  <th>فرصة %</th>
                </tr>
              </thead>
              <tbody>
                {!raffle?.entries?.length && (
                  <tr>
                    <td colSpan={3}>لا مشاركين بعد.</td>
                  </tr>
                )}
                {raffle?.entries?.map((row) => (
                  <tr key={`${row.name}-${row.createdAt}`}>
                    <td>
                      <strong>{row.name}</strong>
                      <div className="vault-muted">
                        {[row.email, row.phone].filter(Boolean).join(" · ")}
                      </div>
                    </td>
                    <td>{row.points}</td>
                    <td>{row.chance}%</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!!raffle?.draws?.length && (
              <>
                <h3>سجل السحب</h3>
                <table>
                  <thead>
                    <tr>
                      <th>الفائز</th>
                      <th>نقاط</th>
                      <th>التاريخ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {raffle.draws.map((d) => (
                      <tr key={d.id}>
                        <td>
                          <strong>{d.winnerName}</strong>
                          <div className="vault-muted">
                            {[d.winnerEmail, d.winnerPhone]
                              .filter(Boolean)
                              .join(" · ")}
                          </div>
                        </td>
                        <td>{d.winnerPoints}</td>
                        <td>{new Date(d.drawnAt).toLocaleString("ar")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </section>

          <section className="vault-panel">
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

          <section className="vault-panel">
            <h2>أكثر القطع تقدماً</h2>
            <div className="vault-top">
              {stats.top.length === 0 && (
                <p className="vault-muted">لا أصوات بعد.</p>
              )}
              {stats.top.map((row) => (
                <article key={row.id}>
                  {row.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={row.image} alt="" />
                  ) : null}
                  <div>
                    <strong>{row.name}</strong>
                    <div className="vault-muted">{row.votes} صوت</div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
