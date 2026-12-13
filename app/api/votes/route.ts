import { sql } from "@/lib/db";
import { bracket } from "@/lib/battles";
import { maybeAwardCompletion } from "@/lib/progress";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export async function GET() {
  const totals = await sql(`select pick, count(*)::int as count
    from knockout_votes cross join lateral unnest(picks) as choices(pick)
    group by pick`);
  return Response.json(totals, { headers: { "Cache-Control": "no-store" } });
}

// Anonymous public game. A random per-browser key lets a retry replace
// the same ballot without requiring third-party cookies or exposing votes.
export async function POST(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (
    (site !== null && !["same-origin", "none"].includes(site)) ||
    req.headers.get("content-type") !== "application/json"
  )
    return new Response(null, { status: 403 });
  if (!rateLimit(clientKey(req, "vote"), 60, 60_000)) {
    return new Response(null, { status: 429 });
  }
  const { player, mode, picks, seed } =
    (await req.json().catch(() => null)) ?? {};
  if (
    typeof player !== "string" ||
    !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(player) ||
    !bracket(mode, picks, seed)
  )
    return new Response(null, { status: 400 });

  const [existing] = await sql<{ picks: number[] }>(
    `select picks from knockout_votes where player = $1 and mode = $2`,
    [player, mode],
  );

  await sql(
    `insert into knockout_votes(player,mode,picks) values ($1,$2,$3::int[])
    on conflict(player,mode) do update set picks=excluded.picks`,
    [player, mode, picks],
  );

  const progress = await maybeAwardCompletion(
    player,
    mode,
    picks,
    seed,
    existing?.picks ?? null,
  );
  if (progress?.awarded) {
    return Response.json(
      { progress },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }
  return new Response(null, { status: 204 });
}
