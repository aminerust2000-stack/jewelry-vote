import { createHash } from "node:crypto";
import { sql } from "@/lib/db";
import { MODE_COUNT, unpack, sizes, styles } from "@/lib/battles";
import { displayNameFor } from "@/lib/display-name";
import { levelFor } from "@/lib/progress-shared";
import pieces from "@/lib/pieces.json";

const SIZE_LABELS = ["سريعة", "كلاسيكية", "كبرى"] as const;
const STYLE_LABELS = ["خلطة", "أقراط", "قلائد", "خواتم", "أساور"] as const;

const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
const ADMIN_COOKIE = "jewelry_admin";

export function adminPassword() {
  return process.env.ADMIN_PASSWORD?.trim() ?? "";
}

function cookieToken(req: Request) {
  const raw = req.headers.get("cookie") ?? "";
  const match = raw.match(new RegExp(`(?:^|;\\s*)${ADMIN_COOKIE}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : "";
}

async function sessionOk(token: string) {
  if (!token) return false;
  const hash = createHash("sha256").update(token).digest("hex");
  const [row] = await sql<{ ok: number }>(
    `select 1::int as ok from admin_sessions
     where token_hash = $1 and expires_at > now()
     limit 1`,
    [hash],
  );
  return Boolean(row);
}

/**
 * Admin access on the public app: httpOnly session cookie only.
 * Raw ADMIN_PASSWORD is never accepted as a Bearer token from the internet.
 */
export async function authorizeAdmin(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (site !== null && !["same-origin", "none"].includes(site)) {
    return false;
  }
  if (await sessionOk(cookieToken(req))) return true;
  // Local/dev without a secret: allow mocks for tooling only.
  if (!adminPassword() && !published) return true;
  return false;
}

export async function loadAnalytics() {
  const [players] = await sql<{ count: number }>(
    `select count(distinct player)::int as count from knockout_votes`,
  );
  const [ballots] = await sql<{ count: number }>(
    `select count(*)::int as count from knockout_votes`,
  );
  const [pickVotes] = await sql<{ count: number }>(
    `select coalesce(sum(cardinality(picks)), 0)::int as count from knockout_votes`,
  );
  const top = await sql<{ pick: number; count: number }>(
    `select pick, count(*)::int as count
     from knockout_votes cross join lateral unnest(picks) as choices(pick)
     group by pick
     order by count desc
     limit 20`,
  );
  const byMode = await sql<{ mode: number; ballots: number; players: number }>(
    `select mode,
            count(*)::int as ballots,
            count(distinct player)::int as players
     from knockout_votes
     group by mode
     order by ballots desc`,
  );

  const modes = byMode.map((row) => {
    const parts = unpack(row.mode);
    return {
      mode: row.mode,
      ballots: row.ballots,
      players: row.players,
      label: parts
        ? `${sizes[parts.size].name} · ${styles[parts.style].name} · G${parts.game + 1}`
        : `mode ${row.mode}`,
      size: parts?.size ?? null,
      style: parts?.style ?? null,
      game: parts?.game ?? null,
    };
  });

  const styleTotals = styles.map((style, styleIndex) => {
    const rows = modes.filter((m) => m.style === styleIndex);
    return {
      style: style.name,
      ballots: rows.reduce((n, r) => n + r.ballots, 0),
      players: rows.reduce((n, r) => n + r.players, 0),
    };
  });

  const [accounts] = await sql<{ count: number }>(
    `select count(*)::int as count from player_credentials`,
  );
  const [progressPlayers] = await sql<{ count: number }>(
    `select count(*)::int as count from player_progress where games_completed > 0`,
  );
  const [gamesDone] = await sql<{ count: number }>(
    `select coalesce(sum(games_completed), 0)::int as count from player_progress`,
  );
  const [pointsSum] = await sql<{
    total: number;
    avg: number;
  }>(
    `select coalesce(sum(points), 0)::int as total,
            coalesce(round(avg(points)), 0)::int as avg
     from player_progress
     where games_completed > 0`,
  );
  const [completions] = await sql<{ count: number }>(
    `select count(*)::int as count from game_completions`,
  );
  const [completionsToday] = await sql<{ count: number }>(
    `select count(*)::int as count from game_completions
     where completed_at >= date_trunc('day', now())`,
  );
  const [completionsWeek] = await sql<{ count: number }>(
    `select count(*)::int as count from game_completions
     where completed_at >= now() - interval '7 days'`,
  );
  const [sessions] = await sql<{ count: number }>(
    `select count(*)::int as count from play_sessions`,
  );
  const [activeSessions] = await sql<{ count: number }>(
    `select count(*)::int as count from play_sessions where cardinality(picks) > 0`,
  );
  const [raffleCount] = await sql<{ count: number }>(
    `select count(*)::int as count from raffle_entries`,
  );

  const bySizeRows = await sql<{ size: number; count: number }>(
    `select size, count(*)::int as count
     from game_completions
     group by size
     order by size`,
  );
  const byStyleRows = await sql<{ style: number; count: number }>(
    `select style, count(*)::int as count
     from game_completions
     group by style
     order by style`,
  );
  const activity = await sql<{ day: string | Date; count: number }>(
    `select date_trunc('day', completed_at)::date as day,
            count(*)::int as count
     from game_completions
     where completed_at >= now() - interval '13 days'
     group by date_trunc('day', completed_at)::date
     order by 1`,
  );
  const topPlayers = await sql<{
    player: string;
    points: number;
    games_completed: number;
  }>(
    `select player, points, games_completed
     from player_progress
     where games_completed > 0
     order by points desc, games_completed desc
     limit 15`,
  );
  const achievementRows = await sql<{ id: string; count: number }>(
    `select unnest(achievements) as id, count(*)::int as count
     from player_progress
     group by 1
     order by count desc`,
  );

  const sizeMap = new Map(bySizeRows.map((r) => [r.size, r.count]));
  const styleMap = new Map(byStyleRows.map((r) => [r.style, r.count]));
  const totalCompletions = completions?.count ?? 0;
  const progressCount = progressPlayers?.count ?? 0;
  const raffleEntrants = raffleCount?.count ?? 0;
  const accountCount = accounts?.count ?? 0;
  const sessionCount = sessions?.count ?? 0;
  const activeSessionCount = activeSessions?.count ?? 0;

  const levelRows = await sql<{ band: string; count: number }>(
    `select case
       when points < 10 then '1'
       when points < 30 then '2–3'
       when points < 60 then '4–6'
       else '7+'
     end as band,
     count(*)::int as count
     from player_progress
     where games_completed > 0
     group by 1
     order by min(points)`,
  );

  const topSize = [...sizeMap.entries()].sort((a, b) => b[1] - a[1])[0];
  const topStyle = [...styleMap.entries()].sort((a, b) => b[1] - a[1])[0];
  const avgGames =
    progressCount > 0
      ? Math.round(((gamesDone?.count ?? 0) / progressCount) * 10) / 10
      : 0;
  const finishRate =
    sessionCount > 0
      ? Math.round((totalCompletions / sessionCount) * 1000) / 10
      : 0;
  const abandonShare =
    sessionCount > 0
      ? Math.round((activeSessionCount / sessionCount) * 1000) / 10
      : 0;
  const accountToPlay =
    accountCount > 0
      ? Math.round((progressCount / accountCount) * 1000) / 10
      : 0;
  const playToRaffle =
    progressCount > 0
      ? Math.round((raffleEntrants / progressCount) * 1000) / 10
      : 0;

  // Fill missing days in the last 14-day window for a stable chart.
  const activityMap = new Map(
    activity.map((r) => {
      const day =
        typeof r.day === "string"
          ? r.day.slice(0, 10)
          : r.day.toISOString().slice(0, 10);
      return [day, r.count] as const;
    }),
  );
  const activitySeries: { day: string; count: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setUTCHours(0, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    activitySeries.push({ day: key, count: activityMap.get(key) ?? 0 });
  }

  return {
    catalog: pieces.length,
    modeSlots: MODE_COUNT,
    players: players?.count ?? 0,
    ballots: ballots?.count ?? 0,
    pickVotes: pickVotes?.count ?? 0,
    top: top.map((row) => ({
      id: row.pick,
      name: pieces[row.pick]?.name ?? `#${row.pick}`,
      image: pieces[row.pick]?.image
        ? `https://jewelry-vote.apps.grok.bot${pieces[row.pick].image}`
        : "",
      votes: row.count,
    })),
    modes: modes.slice(0, 40),
    styles: styleTotals,
    analytics: {
      accounts: accountCount,
      progressPlayers: progressCount,
      gamesCompleted: gamesDone?.count ?? 0,
      completionEvents: totalCompletions,
      completionsToday: completionsToday?.count ?? 0,
      completionsWeek: completionsWeek?.count ?? 0,
      pointsTotal: pointsSum?.total ?? 0,
      pointsAvg: pointsSum?.avg ?? 0,
      sessions: sessionCount,
      activeSessions: activeSessionCount,
      raffleEntrants,
      raffleRate: playToRaffle,
      avgGamesPerPlayer: avgGames,
      finishRate,
      abandonShare,
      accountToPlay,
      funnel: [
        { step: "حسابات", value: accountCount },
        { step: "جلسات لعب", value: sessionCount },
        { step: "معارك مكتملة", value: totalCompletions },
        { step: "دخلوا السحب", value: raffleEntrants },
      ],
      funnelRates: [
        {
          from: "حسابات",
          to: "لعبوا فعلاً",
          rate: accountToPlay,
        },
        {
          from: "جلسات",
          to: "أنهوا معركة",
          rate: finishRate,
        },
        {
          from: "أنهوا",
          to: "دخلوا السحب",
          rate: playToRaffle,
        },
      ],
      bySize: SIZE_LABELS.map((label, size) => ({
        label,
        count: sizeMap.get(size) ?? 0,
        share:
          totalCompletions > 0
            ? Math.round(((sizeMap.get(size) ?? 0) / totalCompletions) * 1000) /
              10
            : 0,
      })),
      byStyle: STYLE_LABELS.map((label, style) => ({
        label,
        count: styleMap.get(style) ?? 0,
        share:
          totalCompletions > 0
            ? Math.round(
                ((styleMap.get(style) ?? 0) / totalCompletions) * 1000,
              ) / 10
            : 0,
      })),
      preference: {
        sizeLabel: topSize ? SIZE_LABELS[topSize[0]] : null,
        sizeShare:
          topSize && totalCompletions > 0
            ? Math.round((topSize[1] / totalCompletions) * 1000) / 10
            : 0,
        styleLabel: topStyle ? STYLE_LABELS[topStyle[0]] : null,
        styleShare:
          topStyle && totalCompletions > 0
            ? Math.round((topStyle[1] / totalCompletions) * 1000) / 10
            : 0,
      },
      levelBands: levelRows.map((row) => ({
        label: `مستوى ${row.band}`,
        count: row.count,
      })),
      activity: activitySeries,
      topPlayers: topPlayers.map((row, i) => ({
        rank: i + 1,
        name: displayNameFor(row.player),
        points: row.points,
        games: row.games_completed,
        level: levelFor(row.points, row.games_completed),
      })),
      achievements: achievementRows.map((row) => ({
        id: row.id,
        count: row.count,
      })),
    },
  };
}
