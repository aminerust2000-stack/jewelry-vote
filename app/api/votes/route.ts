import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import pieces from "@/lib/pieces.json";

function voter(req: NextRequest) {
  const id = req.cookies.get("ballot")?.value;
  return id && /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(id)
    ? id
    : undefined;
}

// Public poll: the random cookie identifies one browser's editable ballot.
export async function GET(req: NextRequest) {
  const id = voter(req) ?? crypto.randomUUID();
  const votes = await sql<{ round: number; pick: number | null }>(
    "select round,pick from ballots where voter=$1 order by round",
    [id],
  );
  const totals = await sql(
    "select pick,count(*)::int as count from ballots where pick is not null group by pick",
  );
  const response = NextResponse.json(
    { votes, totals },
    { headers: { "Cache-Control": "private, no-store" } },
  );
  response.cookies.set("ballot", id, {
    httpOnly: true,
    sameSite: "lax",
    secure: !!process.env.CURSOR_APP_ID,
    maxAge: 31536000,
    path: "/",
  });
  return response;
}

export async function POST(req: NextRequest) {
  const site = req.headers.get("sec-fetch-site");
  const id = voter(req);
  if (
    !id ||
    (site !== null && !["same-origin", "none"].includes(site)) ||
    req.headers.get("content-type") !== "application/json"
  )
    return new Response(null, { status: 403 });
  const { round, pick, undo } = (await req.json().catch(() => null)) ?? {};
  if (
    !Number.isInteger(round) ||
    round < 0 ||
    round >= pieces.length / 2 ||
    ![null, round * 2, round * 2 + 1].includes(pick)
  )
    return new Response(null, { status: 400 });
  if (undo === true) {
    await sql("delete from ballots where voter=$1 and round=$2", [id, round]);
  } else {
    await sql(
      `insert into ballots(voter,round,pick) values($1,$2,$3)
      on conflict(voter,round) do update set pick=excluded.pick`,
      [id, round, pick],
    );
  }
  return new Response(null, { status: 204 });
}
