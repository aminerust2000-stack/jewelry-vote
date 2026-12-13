import { readAdminCookie, sessionValid } from "@/lib/admin-session";

export async function GET() {
  const ok = await sessionValid(await readAdminCookie());
  return Response.json(
    { ok },
    { headers: { "Cache-Control": "no-store" } },
  );
}
