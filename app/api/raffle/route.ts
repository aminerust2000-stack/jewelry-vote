import {
  getRaffleEntry,
  loadProgress,
  normalizeEmail,
  normalizePhone,
  upsertRaffleEntry,
} from "@/lib/progress";
import { clientKey, rateLimit } from "@/lib/rate-limit";

const UUID =
  /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;

export async function GET(req: Request) {
  if (!rateLimit(clientKey(req, "raffle-get"), 60, 60_000)) {
    return new Response(null, { status: 429 });
  }
  const player = new URL(req.url).searchParams.get("player") ?? "";
  if (!UUID.test(player)) {
    return Response.json({ error: "bad_player" }, { status: 400 });
  }
  const [progress, entry] = await Promise.all([
    loadProgress(player),
    getRaffleEntry(player),
  ]);
  return Response.json(
    { progress, entry },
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
  if (!rateLimit(clientKey(req, "raffle-post"), 20, 60_000)) {
    return new Response(null, { status: 429 });
  }
  const body = (await req.json().catch(() => null)) ?? {};
  const player = typeof body.player === "string" ? body.player : "";
  if (!UUID.test(player)) {
    return Response.json({ error: "bad_player" }, { status: 400 });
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
    const status = result.error === "need_game" ? 403 : 400;
    return Response.json({ error: result.error }, { status });
  }
  return Response.json(result, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}
