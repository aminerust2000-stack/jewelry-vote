import { checkPassword, createSession, sessionCookie } from "@/lib/admin";

export async function POST(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (site !== null && !["same-origin", "none"].includes(site)) {
    return new Response(null, { status: 403 });
  }
  if (req.headers.get("content-type") !== "application/json") {
    return new Response(null, { status: 415 });
  }
  const body = (await req.json().catch(() => null)) as {
    password?: string;
  } | null;
  if (
    !body ||
    typeof body.password !== "string" ||
    !checkPassword(body.password)
  ) {
    return Response.json({ ok: false }, { status: 401 });
  }
  const { token, expires } = await createSession();
  return Response.json(
    { ok: true },
    {
      status: 200,
      headers: {
        "Set-Cookie": sessionCookie(token, expires),
        "Cache-Control": "no-store",
      },
    },
  );
}
