import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { sql } from "@/lib/db";

const UUID =
  /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;

export function isPlayerId(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

function hashSecret(secret: string) {
  return createHash("sha256").update(secret).digest("hex");
}

function safeEqualHex(a: string, b: string) {
  try {
    const ba = Buffer.from(a, "hex");
    const bb = Buffer.from(b, "hex");
    return ba.length === bb.length && timingSafeEqual(ba, bb);
  } catch {
    return false;
  }
}

/** Mint a player id + one-time secret (secret only returned at creation). */
export async function issuePlayer() {
  const player = randomUUID();
  const secret = randomBytes(32).toString("base64url");
  await sql(
    `insert into player_credentials(player, secret_hash) values ($1, $2)`,
    [player, hashSecret(secret)],
  );
  return { player, secret };
}

export async function verifyPlayerSecret(player: string, secret: unknown) {
  if (!isPlayerId(player) || typeof secret !== "string" || secret.length < 16) {
    return false;
  }
  const [row] = await sql<{ secret_hash: string }>(
    `select secret_hash from player_credentials where player = $1`,
    [player],
  );
  if (!row) return false;
  return safeEqualHex(row.secret_hash, hashSecret(secret));
}

export function readPlayerSecret(req: Request, body: Record<string, unknown>) {
  const header = req.headers.get("x-player-secret");
  if (header && header.trim()) return header.trim();
  return typeof body.secret === "string" ? body.secret : "";
}
