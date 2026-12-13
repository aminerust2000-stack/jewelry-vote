import { createHash } from "node:crypto";
import { sql } from "@/lib/db";
import { MODE_COUNT, unpack, sizes, styles } from "@/lib/battles";
import pieces from "@/lib/pieces.json";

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
 * Admin access: httpOnly session cookie (secret-link UI) or Bearer ADMIN_PASSWORD.
 * No default password when published.
 */
export async function authorizeAdmin(req: Request) {
  const expected = adminPassword();
  const header = req.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (expected && match && match[1] === expected) return true;
  if (await sessionOk(cookieToken(req))) return true;
  // Local/dev without a secret: allow mocks for tooling only.
  if (!expected && !published) return true;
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
