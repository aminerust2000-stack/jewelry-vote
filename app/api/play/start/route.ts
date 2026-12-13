import { isPlayerId, readPlayerSecret, verifyPlayerSecret } from "@/lib/player-auth";
import { startPlaySession } from "@/lib/play-session";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { unpack } from "@/lib/battles";

export async function POST(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (
    (site !== null && !["same-origin", "none"].includes(site)) ||
    req.headers.get("content-type") !== "application/json"
  ) {
    return new Response(null, { status: 403 });
  }
  if (!(await rateLimit(clientKey(req, "play-start"), 60, 60_000))) {
    return new Response(null, { status: 429 });
  }
  const body = ((await req.json().catch(() => null)) ?? {}) as Record<
    string,
    unknown
  >;
  const player = typeof body.player === "string" ? body.player : "";
  const mode = body.mode;
  const reset = body.reset === true;
  const secret = readPlayerSecret(req, body);
  if (!isPlayerId(player) || !Number.isInteger(mode) || !unpack(mode as number)) {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  if (!(await verifyPlayerSecret(player, secret))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const session = await startPlaySession(player, mode as number, reset);
  if (session === null) {
    return Response.json({ error: "bad_mode" }, { status: 400 });
  }
  return Response.json(session, {
    headers: { "Cache-Control": "no-store" },
  });
}
