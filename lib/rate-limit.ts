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

/**
 * Prefer platform client IP headers; if only X-Forwarded-For is present,
 * use the last hop (typically appended by the edge), not the first (client-settable).
 */
export function clientKey(req: Request, prefix: string) {
  const realIp =
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("cf-connecting-ip")?.trim() ||
    req.headers.get("true-client-ip")?.trim();
  if (realIp) return `${prefix}:${realIp}`;

  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const ip = parts[parts.length - 1];
    if (ip) return `${prefix}:${ip}`;
  }
  return `${prefix}:local`;
}
