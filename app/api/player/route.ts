import { randomUUID } from "node:crypto";
import { connection } from "next/server";

// HTTP webviews may not provide the secure-context Web Crypto API.
export async function GET() {
  await connection();
  return new Response(randomUUID(), {
    headers: { "Cache-Control": "private, no-store" },
  });
}
