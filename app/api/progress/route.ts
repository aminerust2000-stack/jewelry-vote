import { loadProgress, raffleJoinedFor } from "@/lib/progress";
import { displayNameFor } from "@/lib/display-name";
import { clientKey, rateLimit } from "@/lib/rate-limit";

const UUID =
  /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;

/** Public progress only — never returns raffle email/phone. */
export async function GET(req: Request) {
  if (!(await rateLimit(clientKey(req, "progress"), 60, 60_000))) {
    return new Response(null, { status: 429 });
  }
  const player = new URL(req.url).searchParams.get("player") ?? "";
  if (!UUID.test(player)) {
    return Response.json({ error: "bad_player" }, { status: 400 });
  }
  const progress = await loadProgress(player);
  const raffleJoined = await raffleJoinedFor(player);
  return Response.json(
    {
      ...progress,
      displayName: displayNameFor(player),
      raffleJoined,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
