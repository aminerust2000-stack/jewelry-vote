import { loadProgress, getRaffleEntry } from "@/lib/progress";
import { clientKey, rateLimit } from "@/lib/rate-limit";

const UUID =
  /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;

export async function GET(req: Request) {
  if (!rateLimit(clientKey(req, "progress"), 60, 60_000)) {
    return new Response(null, { status: 429 });
  }
  const player = new URL(req.url).searchParams.get("player") ?? "";
  if (!UUID.test(player)) {
    return Response.json({ error: "bad_player" }, { status: 400 });
  }
  const progress = await loadProgress(player);
  const raffle = await getRaffleEntry(player);
  return Response.json(
    {
      ...progress,
      raffle: raffle
        ? {
            email: raffle.email,
            phone: raffle.phone,
            points: raffle.points,
          }
        : null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
