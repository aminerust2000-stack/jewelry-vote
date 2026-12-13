import { authorizeAdmin, adminPassword } from "@/lib/admin";
import { drawRaffleWinner, listRaffleAdmin } from "@/lib/progress";
import { clientKey, rateLimit } from "@/lib/rate-limit";

async function gate(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (site !== null && !["same-origin", "none"].includes(site)) {
    return new Response(null, { status: 403 });
  }
  if (!(await rateLimit(clientKey(req, "admin-raffle"), 20, 60_000))) {
    return new Response(null, { status: 429 });
  }
  if (!adminPassword() && (process.env.CURSOR_APP_ID?.trim() ?? "") !== "") {
    return Response.json(
      { error: "admin_password_unset" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!(await authorizeAdmin(req))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  return null;
}

export async function GET(req: Request) {
  const blocked = await gate(req);
  if (blocked) return blocked;
  const data = await listRaffleAdmin();
  return Response.json(data, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const blocked = await gate(req);
  if (blocked) return blocked;
  const body = (await req.json().catch(() => null)) ?? {};
  if (body.action !== "draw") {
    return Response.json({ error: "bad_action" }, { status: 400 });
  }
  const drawnBy =
    typeof body.drawnBy === "string" ? body.drawnBy.slice(0, 120) : null;
  const result = await drawRaffleWinner(drawnBy);
  if ("error" in result) {
    return Response.json({ error: result.error }, { status: 400 });
  }
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
