import { sql } from "@/lib/db";

type Bucket = { count: number; reset: number };

const buckets = new Map<string, Bucket>();

function memoryLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.reset <= now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  if (current.count >= max) return false;
  current.count += 1;
  return true;
}

/**
 * Prefer Postgres counters so limits hold across instances.
 * Falls back to memory if the DB is unavailable (local edge cases).
 */
export async function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  try {
    const resetAt = new Date(now + windowMs).toISOString();
    const [row] = await sql<{ count: number; reset_at: Date }>(
      `insert into rate_limits(key, count, reset_at)
       values ($1, 1, $2::timestamptz)
       on conflict (key) do update
         set count = case
               when rate_limits.reset_at <= now() then 1
               else rate_limits.count + 1
             end,
             reset_at = case
               when rate_limits.reset_at <= now() then excluded.reset_at
               else rate_limits.reset_at
             end
       returning count, reset_at`,
      [key, resetAt],
    );
    return (row?.count ?? 1) <= max;
  } catch {
    return memoryLimit(key, max, windowMs);
  }
}

export function clientKey(req: Request, prefix: string) {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || "local";
  return `${prefix}:${ip}`;
}
