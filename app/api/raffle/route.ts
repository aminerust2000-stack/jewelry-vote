import {
  loadProgress,
  normalizeEmail,
  normalizePhone,
  raffleJoinedFor,
  upsertRaffleEntry,
} from "@/lib/progress";
import {
  isPlayerId,
  readPlayerSecret,
  verifyPlayerSecret,
} from "@/lib/player-auth";
import { clientKey, rateLimit } from "@/lib/rate-limit";

/** Public status only — never returns stored email/phone. */
export async function GET(req: Request) {
  if (!(await rateLimit(clientKey(req, "raffle-get"), 60, 60_000))) {
    return new Response(null, { status: 429 });
  }
  const player = new URL(req.url).searchParams.get("player") ?? "";
  if (!isPlayerId(player)) {
    return Response.json({ error: "bad_player" }, { status: 400 });
  }
  const [progress, joined] = await Promise.all([
    loadProgress(player),
    raffleJoinedFor(player),
  ]);
  return Response.json(
    {
      progress,
      joined,
      points: progress.points,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (
    (site !== null && !["same-origin", "none"].includes(site)) ||
    req.headers.get("content-type") !== "application/json"
  ) {
    return new Response(null, { status: 403 });
  }
  if (!(await rateLimit(clientKey(req, "raffle-post"), 10, 60_000))) {
    return new Response(null, { status: 429 });
  }
  const body = ((await req.json().catch(() => null)) ?? {}) as Record<
    string,
    unknown
  >;
  const player = typeof body.player === "string" ? body.player : "";
  const secret = readPlayerSecret(req, body);
  if (!isPlayerId(player)) {
    return Response.json({ error: "bad_player" }, { status: 400 });
  }
  if (!(await verifyPlayerSecret(player, secret))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const email = normalizeEmail(body.email);
  const phone = normalizePhone(body.phone);
  if (body.email && !email) {
    return Response.json({ error: "bad_email" }, { status: 400 });
  }
  if (body.phone && !phone) {
    return Response.json({ error: "bad_phone" }, { status: 400 });
  }
  if (!email && !phone) {
    return Response.json({ error: "contact_required" }, { status: 400 });
  }
  const result = await upsertRaffleEntry(player, email, phone);
  if ("error" in result) {
    const status =
      result.error === "need_game"
        ? 403
        : result.error === "contact_taken"
          ? 409
          : 400;
    return Response.json({ error: result.error }, { status });
  }
  return Response.json(
    {
      ok: true,
      joined: true,
      points: result.progress.points,
      progress: result.progress,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
