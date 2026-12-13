import {
  ADMIN_COOKIE,
  destroyAdminSession,
  readAdminCookie,
} from "@/lib/admin-session";

export async function POST(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (site !== null && !["same-origin", "none"].includes(site)) {
    return new Response(null, { status: 403 });
  }
  const token = await readAdminCookie();
  await destroyAdminSession(token);
  const res = Response.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } },
  );
  res.headers.append(
    "Set-Cookie",
    `${ADMIN_COOKIE}=; HttpOnly; Path=/; SameSite=Strict; Max-Age=0`,
  );
  return res;
}
