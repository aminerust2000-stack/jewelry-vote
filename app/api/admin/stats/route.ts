import { authorizeAdmin, loadAnalytics, adminPassword } from "@/lib/admin";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export async function GET(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  // Browser navigations from other sites are blocked; server-to-server is "none"/missing.
  if (site !== null && !["same-origin", "none"].includes(site)) {
    return new Response(null, { status: 403 });
  }
  if (!rateLimit(clientKey(req, "admin-stats"), 30, 60_000)) {
    return new Response(null, { status: 429 });
  }
  if (!adminPassword() && (process.env.CURSOR_APP_ID?.trim() ?? "") !== "") {
    return Response.json(
      { error: "admin_password_unset" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!authorizeAdmin(req)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const stats = await loadAnalytics();
  return Response.json(stats, { headers: { "Cache-Control": "no-store" } });
}
