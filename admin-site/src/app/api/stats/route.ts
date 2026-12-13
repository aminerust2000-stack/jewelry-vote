import { requireIdentity } from "../../../../cursor/identity";

const GAME_API =
  process.env.GAME_API_URL?.trim() || "https://jewelry-vote.apps.grok.bot";

export async function GET(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  const password = process.env.ADMIN_PASSWORD?.trim() ?? "";
  if (!password) {
    // Local/sample fallback when the secret is not bound yet.
    return Response.json(
      {
        sample: true,
        catalog: 0,
        players: 0,
        ballots: 0,
        pickVotes: 0,
        top: [],
        modes: [],
        styles: [],
        viewer: identity.name || identity.email || "admin",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const res = await fetch(`${GAME_API}/api/admin/stats`, {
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
  const stats = await res.json();
  return Response.json(
    {
      ...stats,
      sample: false,
      viewer: identity.name || identity.email || "admin",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
