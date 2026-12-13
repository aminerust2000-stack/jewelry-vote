import { randomInt } from "node:crypto";
import { sql } from "@/lib/db";
import { bracket } from "@/lib/battles";
import {
  isPlayerId,
  readPlayerSecret,
  verifyPlayerSecret,
} from "@/lib/player-auth";
import {
  isValidBallotTransition,
  loadPlaySession,
  savePlaySession,
} from "@/lib/play-session";
import { maybeAwardCompletion } from "@/lib/progress";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export async function GET(req: Request) {
  if (!(await rateLimit(clientKey(req, "votes-get"), 60, 60_000))) {
    return new Response(null, { status: 429 });
  }
  const totals = await sql(`select pick, count(*)::int as count
    from knockout_votes cross join lateral unnest(picks) as choices(pick)
    group by pick`);
  return Response.json(totals, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (
    (site !== null && !["same-origin", "none"].includes(site)) ||
    req.headers.get("content-type") !== "application/json"
  )
    return new Response(null, { status: 403 });
  if (!(await rateLimit(clientKey(req, "vote"), 90, 60_000))) {
    return new Response(null, { status: 429 });
  }

  const body = ((await req.json().catch(() => null)) ?? {}) as Record<
    string,
    unknown
  >;
  const player = typeof body.player === "string" ? body.player : "";
  const mode = body.mode;
  const picks = body.picks;
  const secret = readPlayerSecret(req, body);

  if (
    !isPlayerId(player) ||
    !Number.isInteger(mode) ||
    !Array.isArray(picks) ||
    !picks.every((n) => Number.isInteger(n))
  ) {
    return new Response(null, { status: 400 });
  }
  if (!(await verifyPlayerSecret(player, secret))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const session = await loadPlaySession(player, mode as number);
  if (!session) {
    return Response.json(
      { error: "need_start" },
      { status: 409, headers: { "Cache-Control": "no-store" } },
    );
  }

  const seed = session.seed;
  const next = picks as number[];
  if (!isValidBallotTransition(mode as number, session.picks, next, seed)) {
    return Response.json(
      { error: "invalid_transition", seed },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!bracket(mode as number, next, seed)) {
    return new Response(null, { status: 400 });
  }

  // Play-again clears the ballot and rotates the server seed.
  let storeSeed = seed;
  if (next.length === 0 && session.picks.length > 0) {
    storeSeed = randomInt(0, 2 ** 32);
  }

  const previous = session.picks;
  await savePlaySession(player, mode as number, storeSeed, next);
  await sql(
    `insert into knockout_votes(player,mode,picks) values ($1,$2,$3::int[])
    on conflict(player,mode) do update set picks=excluded.picks`,
    [player, mode, next],
  );

  const progress = await maybeAwardCompletion(
    player,
    mode as number,
    next,
    seed,
    previous,
  );

  return Response.json(
    {
      seed: storeSeed,
      // Always sync the snapshot after a completion path so the chip/level update.
      ...(progress ? { progress } : {}),
    },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
