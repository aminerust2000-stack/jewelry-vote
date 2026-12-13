import { randomInt } from "node:crypto";
import { sql } from "@/lib/db";
import { bracket, unpack } from "@/lib/battles";

function samePicks(a: number[], b: number[]) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** True when `next` is empty, identical, one round forward, or an undo to a round boundary. */
export function isValidBallotTransition(
  mode: number,
  prev: number[],
  next: number[],
  seed: number,
) {
  if (!Number.isInteger(seed) || !bracket(mode, next, seed)) return false;
  if (samePicks(prev, next)) return true;

  // Play again / clear.
  if (next.length === 0) return true;

  // Fresh start: only the first round may be submitted.
  if (prev.length === 0) {
    const opening = bracket(mode, [], seed);
    if (!opening || opening.field.length <= 1) return false;
    return next.length === opening.quota;
  }

  // Undo to an earlier complete-round prefix.
  if (next.length < prev.length) {
    return prev.slice(0, next.length).every((v, i) => v === next[i]);
  }

  // Advance exactly one round.
  if (!prev.every((v, i) => next[i] === v)) return false;
  const state = bracket(mode, prev, seed);
  if (!state || state.field.length === 1) return false;
  const added = next.slice(prev.length);
  if (added.length !== state.quota) return false;
  if (new Set(added).size !== state.quota) return false;
  return added.every((id) => state.field.includes(id));
}

export async function startPlaySession(
  player: string,
  mode: number,
  reset: boolean,
) {
  if (!unpack(mode)) return null;
  const seed = randomInt(0, 2 ** 32);
  if (reset) {
    await sql(
      `insert into play_sessions(player, mode, seed, picks)
       values ($1, $2, $3, '{}')
       on conflict (player, mode) do update
         set seed = excluded.seed,
             picks = '{}',
             updated_at = now()`,
      [player, mode, seed],
    );
    await sql(
      `insert into knockout_votes(player, mode, picks) values ($1, $2, '{}')
       on conflict (player, mode) do update set picks = '{}'`,
      [player, mode],
    );
    return { seed, picks: [] as number[] };
  }
  const [existing] = await sql<{ seed: string | number; picks: number[] }>(
    `select seed, picks from play_sessions where player = $1 and mode = $2`,
    [player, mode],
  );
  if (existing) {
    return { seed: Number(existing.seed), picks: existing.picks ?? [] };
  }
  await sql(
    `insert into play_sessions(player, mode, seed, picks)
     values ($1, $2, $3, '{}')`,
    [player, mode, seed],
  );
  return { seed, picks: [] as number[] };
}

export async function loadPlaySession(player: string, mode: number) {
  const [row] = await sql<{ seed: string | number; picks: number[] }>(
    `select seed, picks from play_sessions where player = $1 and mode = $2`,
    [player, mode],
  );
  if (!row) return null;
  return { seed: Number(row.seed), picks: row.picks ?? [] };
}

export async function savePlaySession(
  player: string,
  mode: number,
  seed: number,
  picks: number[],
) {
  await sql(
    `insert into play_sessions(player, mode, seed, picks)
     values ($1, $2, $3, $4::int[])
     on conflict (player, mode) do update
       set seed = excluded.seed,
           picks = excluded.picks,
           updated_at = now()`,
    [player, mode, seed, picks],
  );
}
