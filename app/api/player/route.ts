import { connection } from "next/server";
import { issuePlayer } from "@/lib/player-auth";
import { clientKey, rateLimit } from "@/lib/rate-limit";

/** Issues a player id + hard-to-guess secret (secret shown once). */
export async function GET(req: Request) {
  await connection();
  if (!(await rateLimit(clientKey(req, "player-mint"), 8, 60 * 60_000))) {
    return new Response(null, { status: 429 });
  }
  const issued = await issuePlayer();
  return Response.json(issued, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
