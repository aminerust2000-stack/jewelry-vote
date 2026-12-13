import {
  createAdminSession,
  passwordMatches,
  sessionCookieOptions,
  ADMIN_COOKIE,
} from "@/lib/admin-session";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (
    (site !== null && !["same-origin", "none"].includes(site)) ||
    req.headers.get("content-type") !== "application/json"
  ) {
    return new Response(null, { status: 403 });
  }
  if (!(await rateLimit(clientKey(req, "admin-login"), 5, 15 * 60_000))) {
    return Response.json({ error: "rate" }, { status: 429 });
  }
  const body = (await req.json().catch(() => null)) ?? {};
  const password = typeof body.password === "string" ? body.password : "";
  if (!passwordMatches(password)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const { token, expires } = await createAdminSession();
  const opts = sessionCookieOptions(expires);
  const res = Response.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } },
  );
  res.headers.append(
    "Set-Cookie",
    `${ADMIN_COOKIE}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Strict; ${
      opts.secure ? "Secure; " : ""
    }Expires=${expires.toUTCString()}`,
  );
  return res;
}
