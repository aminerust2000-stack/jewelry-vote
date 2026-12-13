import { sql } from "@/lib/db";
import { MODE_COUNT, unpack, sizes, styles } from "@/lib/battles";
import pieces from "@/lib/pieces.json";

const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";

export function adminPassword() {
  return process.env.ADMIN_PASSWORD?.trim() ?? "";
}

/** Bearer ADMIN_PASSWORD for the private admin site. No default password. */
export function authorizeAdmin(req: Request) {
  const expected = adminPassword();
  if (!expected) {
    // Local/dev without a secret: allow so the private admin can use mocks.
    // Published game never accepts admin calls without ADMIN_PASSWORD.
    return !published;
  }
  const header = req.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  return Boolean(match && match[1] === expected);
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
  };
}
