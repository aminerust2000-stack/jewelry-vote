type Bucket = { count: number; reset: number };

const buckets = new Map<string, Bucket>();

/** Simple in-memory limit: `max` hits per `windowMs` per key. */
export function rateLimit(key: string, max: number, windowMs: number) {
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

export function clientKey(req: Request, prefix: string) {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || "local";
  return `${prefix}:${ip}`;
}
