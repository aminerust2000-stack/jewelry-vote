import { sql } from "@/lib/db";
import { displayNameFor } from "@/lib/display-name";
import { levelFor } from "@/lib/progress-shared";
import { clientKey, rateLimit } from "@/lib/rate-limit";

/** Public player board: generated names + points only. No UUID/contact. */
export async function GET(req: Request) {
  if (!(await rateLimit(clientKey(req, "ranks"), 60, 60_000))) {
    return new Response(null, { status: 429 });
  }
  const rows = await sql<{
    player: string;
    points: number;
    games_completed: number;
  }>(
    `select player, points, games_completed
     from player_progress
     where games_completed > 0
     order by points desc, games_completed desc, updated_at asc
     limit 40`,
  );
  return Response.json(
    {
      players: rows.map((row, index) => ({
        rank: index + 1,
        name: displayNameFor(row.player),
        points: row.points,
        level: levelFor(row.points, row.games_completed),
        games: row.games_completed,
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
