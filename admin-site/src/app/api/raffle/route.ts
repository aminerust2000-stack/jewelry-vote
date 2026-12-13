import { requireIdentity } from "../../../../cursor/identity";

/**
 * Legacy admin-site no longer proxies with Bearer ADMIN_PASSWORD.
 * Use the same-site vault at /atelier-vault on the public game app.
 */
export async function GET(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  return Response.json(
    {
      error: "use_atelier_vault",
      message:
        "Admin APIs are session-cookie only. Open /atelier-vault on the game app.",
      vaultPath: "/atelier-vault",
      viewer: identity.name || identity.email || "admin",
    },
    { status: 410, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  return Response.json(
    {
      error: "use_atelier_vault",
      message:
        "Admin APIs are session-cookie only. Open /atelier-vault on the game app.",
      vaultPath: "/atelier-vault",
    },
    { status: 410, headers: { "Cache-Control": "no-store" } },
  );
}
