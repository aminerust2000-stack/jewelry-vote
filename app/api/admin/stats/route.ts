import { loadAnalytics, readSession } from "@/lib/admin";

export async function GET(req: Request) {
  if (!(await readSession(req))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const stats = await loadAnalytics();
  return Response.json(stats, { headers: { "Cache-Control": "no-store" } });
}
