import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { sql } from "@/lib/db";
import { adminPassword } from "@/lib/admin";

export const ADMIN_COOKIE = "jewelry_admin";
const SESSION_DAYS = 7;

const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function expectedAdminPassword() {
  return adminPassword();
}

function safeEqualString(a: string, b: string) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) {
    // Still run a compare to keep timing closer on length mismatches.
    timingSafeEqual(ba, ba);
    return false;
  }
  return timingSafeEqual(ba, bb);
}

/** Compare submitted password to ADMIN_PASSWORD (trimmed, timing-safe). */
export function passwordMatches(submitted: string) {
  const expected = expectedAdminPassword();
  if (!expected) {
    // Local only: no secret bound yet — refuse on published hosts.
    return !published && submitted.trim().length > 0;
  }
  return safeEqualString(submitted.trim(), expected);
}

export async function createAdminSession() {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashToken(token);
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await sql(
    `insert into admin_sessions(token_hash, expires_at) values ($1, $2)
     on conflict (token_hash) do update set expires_at = excluded.expires_at`,
    [tokenHash, expires.toISOString()],
  );
  return { token, expires };
}

export async function destroyAdminSession(token: string | undefined) {
  if (!token) return;
  await sql(`delete from admin_sessions where token_hash = $1`, [
    hashToken(token),
  ]);
}

export async function sessionValid(token: string | undefined) {
  if (!token) return false;
  const [row] = await sql<{ ok: number }>(
    `select 1::int as ok from admin_sessions
     where token_hash = $1 and expires_at > now()
     limit 1`,
    [hashToken(token)],
  );
  return Boolean(row);
}

export async function readAdminCookie() {
  const jar = await cookies();
  return jar.get(ADMIN_COOKIE)?.value;
}

export function sessionCookieOptions(expires: Date) {
  return {
    httpOnly: true,
    secure: published,
    sameSite: "strict" as const,
    path: "/",
    expires,
  };
}
