"use client";

import { useCallback, useEffect, useState } from "react";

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

type Raffle = {
  sample?: boolean;
  entrants: number;
  totalWeight: number;
  viewer?: string;
  entries: {
    player: string;
    email: string | null;
    phone: string | null;
    points: number;
    chance: number;
    createdAt: string;
  }[];
  draws: {
    id: number;
    winnerPlayer: string;
    winnerEmail: string | null;
    winnerPhone: string | null;
    winnerPoints: number;
    entrants: number;
    totalWeight: number;
    drawnBy: string | null;
    drawnAt: string;
  }[];
  error?: string;
};

type DrawResult = {
  winner: {
    player: string;
    email: string | null;
    phone: string | null;
    emailMasked: string | null;
    phoneMasked: string | null;
    points: number;
    chance: number;
  };
  draw: {
    id: number;
    entrants: number;
    totalWeight: number;
    drawnBy: string | null;
    drawnAt: string;
  };
};

export default function AdminHome() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [raffle, setRaffle] = useState<Raffle | null>(null);
  const [error, setError] = useState("");
  const [drawing, setDrawing] = useState(false);
  const [lastDraw, setLastDraw] = useState<DrawResult | null>(null);
  const [drawError, setDrawError] = useState("");

  const loadRaffle = useCallback(() => {
    return fetch("/api/raffle", { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) throw new Error("auth");
        if (!res.ok) throw new Error("fail");
        setRaffle(await res.json());
      })
      .catch(() => {
        setRaffle(null);
      });
  }, []);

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
    loadRaffle();
    return () => {
      active = false;
    };
  }, [loadRaffle]);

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
      const res = await fetch("/api/raffle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "draw" }),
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
      await loadRaffle();
    } catch {
      setDrawError("تعذر اختيار الفائز.");
    } finally {
      setDrawing(false);
    }
  }

  return (
    <main>
      <header>
        <div>
          <p className="kicker">Jewelry Vote</p>
          <h1>لوحة التحكم</h1>
        </div>
        {(stats?.viewer || raffle?.viewer) && (
          <p className="muted">{stats?.viewer || raffle?.viewer}</p>
        )}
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

          <section className="panel raffle-panel">
            <div className="panel-head">
              <div>
                <h2>السحب والاختيار</h2>
                <p className="muted">
                  المشاركون بعد إنهاء معركة واحدة على الأقل. الوزن = نقاط التقدم.
                </p>
              </div>
              <button
                className="draw-btn"
                type="button"
                disabled={drawing || !raffle || raffle.entrants < 1}
                onClick={() => void pickWinner()}
              >
                {drawing ? "جاري السحب…" : "اختيار الفائز"}
              </button>
            </div>

            {drawError && <p className="note">{drawError}</p>}

            {lastDraw && (
              <div className="winner-card">
                <p className="kicker">الفائز الأخير</p>
                <strong>
                  {lastDraw.winner.emailMasked ||
                    lastDraw.winner.phoneMasked ||
                    lastDraw.winner.player.slice(0, 8)}
                </strong>
                <p className="muted">
                  {lastDraw.winner.points} نقطة · فرصة{" "}
                  {lastDraw.winner.chance}% · من {lastDraw.draw.entrants}{" "}
                  مشارك
                </p>
                {(lastDraw.winner.email || lastDraw.winner.phone) && (
                  <p className="winner-contact">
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

            <div className="cards raffle-cards">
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
                <span>سحبات مسجّلة</span>
              </article>
            </div>

            <h3>المشاركون</h3>
            <table>
              <thead>
                <tr>
                  <th>التواصل</th>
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
                  <tr key={row.player}>
                    <td>
                      {row.email || row.phone || row.player.slice(0, 8)}
                      {row.email && row.phone ? (
                        <div className="muted">{row.phone}</div>
                      ) : null}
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
                      <th>المشاركون</th>
                      <th>التاريخ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {raffle.draws.map((d) => (
                      <tr key={d.id}>
                        <td>
                          {d.winnerEmail ||
                            d.winnerPhone ||
                            d.winnerPlayer.slice(0, 8)}
                          {d.drawnBy && (
                            <div className="muted">بواسطة {d.drawnBy}</div>
                          )}
                        </td>
                        <td>{d.winnerPoints}</td>
                        <td>{d.entrants}</td>
                        <td>{new Date(d.drawnAt).toLocaleString("ar")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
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
