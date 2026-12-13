"use client";

import { useCallback, useEffect, useState } from "react";
import { ar } from "@/lib/ar";

type Analytics = {
  accounts: number;
  progressPlayers: number;
  gamesCompleted: number;
  completionEvents: number;
  completionsToday: number;
  completionsWeek: number;
  pointsTotal: number;
  pointsAvg: number;
  sessions: number;
  activeSessions: number;
  raffleEntrants: number;
  raffleRate: number;
  avgGamesPerPlayer?: number;
  finishRate?: number;
  abandonShare?: number;
  accountToPlay?: number;
  funnel: { step: string; value: number }[];
  funnelRates?: { from: string; to: string; rate: number }[];
  bySize: { label: string; count: number; share: number }[];
  byStyle: { label: string; count: number; share: number }[];
  preference?: {
    sizeLabel: string | null;
    sizeShare: number;
    styleLabel: string | null;
    styleShare: number;
  };
  levelBands?: { label: string; count: number }[];
  activity: { day: string; count: number }[];
  topPlayers: {
    rank: number;
    name: string;
    points: number;
    games: number;
    level: number;
  }[];
  achievements: { id: string; count: number }[];
};

type Stats = {
  catalog: number;
  players: number;
  ballots: number;
  pickVotes: number;
  top: { id: number; name: string; image: string; votes: number }[];
  modes: { mode: number; label: string; ballots: number; players: number }[];
  styles: { style: string; ballots: number; players: number }[];
  analytics?: Analytics;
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

function pct(n: number | undefined) {
  if (n === undefined || Number.isNaN(n)) return "—";
  return `${n}%`;
}

function BarList({
  rows,
}: {
  rows: { label: string; count: number; share?: number }[];
}) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <ul className="vault-bars">
      {rows.map((row) => (
        <li key={row.label}>
          <div className="vault-bars-meta">
            <span>{row.label}</span>
            <strong>
              {row.count}
              {row.share !== undefined ? ` · ${row.share}%` : ""}
            </strong>
          </div>
          <div className="vault-bars-track">
            <i
              style={{
                width: `${Math.round((row.count / max) * 100)}%`,
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function ActivityChart({ rows }: { rows: { day: string; count: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  const total = rows.reduce((n, r) => n + r.count, 0);
  return (
    <div>
      <p className="vault-insight-line">
        {total === 0
          ? "لا معارك مكتملة في آخر أسبوعين بعد."
          : `${total} معركة مكتملة خلال ١٤ يوماً — اليوم الأعلى يظهر بالعمود الأطول.`}
      </p>
      <div className="vault-activity" role="img" aria-label="نشاط ١٤ يوماً">
        {rows.map((row) => (
          <div
            key={row.day}
            className="vault-activity-col"
            title={`${row.day}: ${row.count}`}
          >
            <div className="vault-activity-bar">
              <i style={{ height: `${Math.round((row.count / max) * 100)}%` }} />
            </div>
            <span>{row.day.slice(5)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function InsightCard({
  title,
  body,
  detail,
}: {
  title: string;
  body: string;
  detail?: string;
}) {
  return (
    <article className="vault-insight">
      <p className="vault-kicker">{title}</p>
      <strong>{body}</strong>
      {detail ? <span>{detail}</span> : null}
    </article>
  );
}

export function AdminDashboard({ onLogout }: { onLogout: () => void }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [raffle, setRaffle] = useState<Raffle | null>(null);
  const [error, setError] = useState("");
  const [drawing, setDrawing] = useState(false);
  const [lastDraw, setLastDraw] = useState<DrawResult | null>(null);
  const [drawError, setDrawError] = useState("");
  const [showRaw, setShowRaw] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const [sRes, rRes] = await Promise.all([
        fetch("/api/admin/stats", {
          cache: "no-store",
          credentials: "same-origin",
        }),
        fetch("/api/admin/raffle", {
          cache: "no-store",
          credentials: "same-origin",
        }),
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

  const a = stats?.analytics;
  const pref = a?.preference;
  const week = a?.completionsWeek ?? 0;
  const today = a?.completionsToday ?? 0;

  return (
    <main className="vault vault-dash">
      <header className="vault-head">
        <div>
          <p className="vault-kicker">Jewelry Vote</p>
          <h1>لوحة التحكم</h1>
          <p className="vault-muted">
            ملخص سريع لما يحدث في اللعبة — لا حاجة لقراءة جداول خام.
          </p>
        </div>
        <div className="vault-head-actions">
          <button type="button" className="vault-ghost" onClick={() => void load()}>
            تحديث
          </button>
          <button type="button" className="vault-ghost" onClick={onLogout}>
            خروج
          </button>
        </div>
      </header>

      {error && <p className="vault-note">{error}</p>}
      {!stats && !error && <p className="vault-muted">جاري التحميل…</p>}

      {stats && (
        <>
          <section className="vault-insight-grid">
            <InsightCard
              title="اليوم"
              body={
                today === 0
                  ? "لا معارك مكتملة بعد اليوم"
                  : `${today} معركة اكتملت اليوم`
              }
              detail={
                week > 0
                  ? `${week} خلال آخر ٧ أيام`
                  : "راقبِ هذا الرقم بعد الإطلاق"
              }
            />
            <InsightCard
              title="من يدخل ويلعب"
              body={`${pct(a?.accountToPlay)} من الحسابات أنهت معركة`}
              detail={`${a?.progressPlayers ?? 0} لاعب نشط من أصل ${a?.accounts ?? 0} حساب`}
            />
            <InsightCard
              title="إكمال المعارك"
              body={`${pct(a?.finishRate)} من الجلسات تنتهي بتاج`}
              detail={
                (a?.abandonShare ?? 0) > 0
                  ? `${pct(a?.abandonShare)} ما زالوا في منتصف معركة`
                  : "لا جلسات معلّقة حالياً"
              }
            />
            <InsightCard
              title="السحب"
              body={`${pct(a?.raffleRate)} من اللاعبين دخلوا السحب`}
              detail={`${a?.raffleEntrants ?? raffle?.entrants ?? 0} مشارك · متوسط ${a?.avgGamesPerPlayer ?? 0} معارك/لاعب`}
            />
          </section>

          {a && (
            <section className="vault-panel">
              <h2>ماذا يفضّل اللاعبون؟</h2>
              <div className="vault-callouts">
                <p>
                  {pref?.sizeLabel
                    ? `الحجم الأشهر: ${pref.sizeLabel} (${pref.sizeShare}% من المعارك المكتملة).`
                    : "لم يُحسم تفضيل الحجم بعد."}
                </p>
                <p>
                  {pref?.styleLabel
                    ? `النوع الأشهر: ${pref.styleLabel} (${pref.styleShare}%).`
                    : "لم يُحسم تفضيل النوع بعد."}
                </p>
                <p>
                  متوسط النقاط لكل لاعب نشط:{" "}
                  <strong>{a.pointsAvg}</strong> — هذا يحدد وزن السحب.
                </p>
              </div>

              <div className="vault-split">
                <div>
                  <h3>حسب الحجم</h3>
                  <BarList rows={a.bySize} />
                </div>
                <div>
                  <h3>حسب النوع</h3>
                  <BarList rows={a.byStyle} />
                </div>
              </div>
            </section>
          )}

          {a && (
            <section className="vault-panel">
              <h2>مسار اللاعب</h2>
              <p className="vault-muted">
                كل خطوة بالنسبة للسابقة — أين يتوقف الناس أهم من العدد الخام.
              </p>
              <div className="vault-funnel">
                {a.funnel.map((step, i) => {
                  const max = Math.max(1, a.funnel[0]?.value ?? 1);
                  const prev = i > 0 ? a.funnel[i - 1]?.value ?? 0 : null;
                  const stepRate =
                    prev && prev > 0
                      ? Math.round((step.value / prev) * 1000) / 10
                      : null;
                  return (
                    <div key={step.step} className="vault-funnel-step">
                      <span className="vault-funnel-n">{i + 1}</span>
                      <div>
                        <strong>{step.value}</strong>
                        <div className="vault-muted">
                          {step.step}
                          {stepRate !== null ? ` · ${stepRate}% من السابق` : ""}
                        </div>
                        <div className="vault-bars-track">
                          <i
                            style={{
                              width: `${Math.round((step.value / max) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {!!a.funnelRates?.length && (
                <ul className="vault-rate-list">
                  {a.funnelRates.map((row) => (
                    <li key={`${row.from}-${row.to}`}>
                      <span>
                        {row.from} → {row.to}
                      </span>
                      <strong>{pct(row.rate)}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {a && (
            <section className="vault-panel">
              <h2>النشاط والمستويات</h2>
              <ActivityChart rows={a.activity} />
              <div className="vault-split" style={{ marginTop: 20 }}>
                <div>
                  <h3>توزيع المستويات</h3>
                  <p className="vault-muted">
                    أين يقف اللاعبون بعد منح النقاط (كل ١٠ نقاط ≈ مستوى).
                  </p>
                  <BarList rows={a.levelBands ?? []} />
                </div>
                <div>
                  <h3>أعلى اللاعبين</h3>
                  <table>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>اللاعب</th>
                        <th>مستوى</th>
                      </tr>
                    </thead>
                    <tbody>
                      {a.topPlayers.length === 0 && (
                        <tr>
                          <td colSpan={3}>لا بيانات بعد.</td>
                        </tr>
                      )}
                      {a.topPlayers.map((row) => (
                        <tr key={`${row.rank}-${row.name}`}>
                          <td>{row.rank}</td>
                          <td>
                            <strong>{row.name}</strong>
                            <div className="vault-muted">
                              {row.games} معارك · {row.points} نقطة
                            </div>
                          </td>
                          <td>{row.level}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <h3>الإنجازات الأكثر شيوعاً</h3>
              <ul className="vault-achs">
                {a.achievements.length === 0 && (
                  <li className="vault-muted">لا إنجازات بعد.</li>
                )}
                {a.achievements.map((row) => (
                  <li key={row.id}>
                    <span>{ar.achievements[row.id] ?? row.id}</span>
                    <strong>{row.count}</strong>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="vault-panel">
            <div className="vault-panel-head">
              <div>
                <h2>السحب والاختيار</h2>
                <p className="vault-muted">
                  الوزن = نقاط التقدم. التواصل يظهر هنا فقط للإدارة.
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
                <span>سحبات سابقة</span>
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
            <h2>القطع الأكثر تقدماً</h2>
            <p className="vault-muted">
              أكثر القطع اختياراً داخل المعارك — مؤشر على ذوق اللاعبات.
            </p>
            <div className="vault-top">
              {stats.top.length === 0 && (
                <p className="vault-muted">لا أصوات بعد.</p>
              )}
              {stats.top.slice(0, 12).map((row) => (
                <article key={row.id}>
                  {row.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={row.image} alt="" />
                  ) : null}
                  <div>
                    <strong>{row.name}</strong>
                    <div className="vault-muted">{row.votes} اختيار</div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="vault-panel vault-raw">
            <div className="vault-panel-head">
              <div>
                <h2>تفاصيل إضافية</h2>
                <p className="vault-muted">
                  أرقام خام للمراجعة عند الحاجة — مخفية افتراضياً.
                </p>
              </div>
              <button
                type="button"
                className="vault-ghost"
                onClick={() => setShowRaw((v) => !v)}
              >
                {showRaw ? "إخفاء" : "إظهار"}
              </button>
            </div>
            {showRaw && (
              <>
                <p className="vault-raw-meta">
                  كتالوج {stats.catalog} · بطاقات تصويت {stats.ballots} · اختيارات{" "}
                  {stats.pickVotes} · جلسات {a?.sessions ?? "—"} · نقاط إجمالية{" "}
                  {a?.pointsTotal ?? "—"}
                </p>
                <h3>حسب النوع (بطاقات)</h3>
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
                <h3>أنشط الألعاب المرقّمة</h3>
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
                    {stats.modes.slice(0, 20).map((row) => (
                      <tr key={row.mode}>
                        <td>{row.label}</td>
                        <td>{row.ballots}</td>
                        <td>{row.players}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </section>
        </>
      )}
    </main>
  );
}
