import { requireIdentity } from "../../../../cursor/identity";

const GAME_API =
  process.env.GAME_API_URL?.trim() || "https://jewelry-vote.apps.grok.bot";

export async function GET(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  const password = process.env.ADMIN_PASSWORD?.trim() ?? "";
  if (!password) {
    return Response.json(
      {
        sample: true,
        entrants: 0,
        totalWeight: 0,
        entries: [],
        draws: [],
        viewer: identity.name || identity.email || "admin",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const res = await fetch(`${GAME_API}/api/admin/raffle`, {
    headers: {
      Authorization: `Bearer ${password}`,
      "Cache-Control": "no-store",
    },
    cache: "no-store",
  });
  if (!res.ok) {
    return Response.json(
      { error: "upstream", status: res.status },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
  const data = await res.json();
  return Response.json(
    {
      ...data,
      sample: false,
      viewer: identity.name || identity.email || "admin",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  const password = process.env.ADMIN_PASSWORD?.trim() ?? "";
  if (!password) {
    return Response.json(
      { error: "admin_password_unset" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const body = (await request.json().catch(() => null)) ?? {};
  const res = await fetch(`${GAME_API}/api/admin/raffle`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${password}`,
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
    body: JSON.stringify({
      action: "draw",
      drawnBy: identity.name || identity.email || "admin",
      ...body,
    }),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return Response.json(data, {
      status: res.status,
      headers: { "Cache-Control": "no-store" },
    });
  }
  return Response.json(data, { headers: { "Cache-Control": "no-store" } });
}
