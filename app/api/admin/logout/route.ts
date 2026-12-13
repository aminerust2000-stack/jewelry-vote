import {
  clearSessionCookie,
  destroySession,
  readAdminToken,
} from "@/lib/admin";

export async function POST(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (site !== null && !["same-origin", "none"].includes(site)) {
    return new Response(null, { status: 403 });
  }
  await destroySession(readAdminToken(req));
  return new Response(null, {
    status: 204,
    headers: {
      "Set-Cookie": clearSessionCookie(),
      "Cache-Control": "no-store",
    },
  });
}
