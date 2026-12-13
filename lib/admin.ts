import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { sql } from "@/lib/db";
import { MODE_COUNT, unpack, sizes, styles } from "@/lib/battles";
import pieces from "@/lib/pieces.json";

const COOKIE = "jv_admin";
const DAY_MS = 24 * 60 * 60 * 1000;

function password() {
  return process.env.ADMIN_PASSWORD?.trim() || "admin";
}

export function adminConfigured() {
  return (process.env.ADMIN_PASSWORD?.trim() ?? "") !== "";
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function checkPassword(value: string) {
  return safeEqual(value, password());
}

export async function createSession() {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + 7 * DAY_MS);
  await sql(
    `insert into admin_sessions(token_hash, expires_at) values ($1, $2)`,
    [hashToken(token), expires.toISOString()],
  );
  return { token, expires };
}

export async function destroySession(token: string | undefined) {
  if (!token) return;
  await sql(`delete from admin_sessions where token_hash = $1`, [
    hashToken(token),
  ]);
}

export function readAdminToken(req: Request) {
  const cookie = req.headers.get("cookie") ?? "";
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  return match?.[1];
}

export async function readSession(req: Request) {
  const value = readAdminToken(req);
  if (!value) return false;
  const rows = await sql<{ token_hash: string }>(
    `select token_hash from admin_sessions
     where token_hash = $1 and expires_at > now()`,
    [hashToken(value)],
  );
  return rows.length > 0;
}

export function sessionCookie(token: string, expires: Date) {
  const secure = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Expires=${expires.toUTCString()}${secure ? "; Secure" : ""}`;
}

export function clearSessionCookie() {
  const secure = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure ? "; Secure" : ""}`;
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
    sample: !adminConfigured(),
    catalog: pieces.length,
    modeSlots: MODE_COUNT,
    players: players?.count ?? 0,
    ballots: ballots?.count ?? 0,
    pickVotes: pickVotes?.count ?? 0,
    top: top.map((row) => ({
      id: row.pick,
      name: pieces[row.pick]?.name ?? `#${row.pick}`,
      image: pieces[row.pick]?.image ?? "",
      votes: row.count,
    })),
    modes: modes.slice(0, 40),
    styles: styleTotals,
  };
}
