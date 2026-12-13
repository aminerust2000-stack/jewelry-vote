import { useSyncExternalStore } from "react";
import { MODE_COUNT, bracket, pack } from "./battles";
import { applyProgress } from "./progress-client";
import type { ProgressSnapshot } from "./progress-shared";

type Player = {
  key: string;
  secret: string;
  seeds: number[];
  saved: number[];
  ballots: number[][];
  drafts: number[][];
  pending: number[];
};
const empty: Player = {
  key: "",
  secret: "",
  seeds: Array.from({ length: MODE_COUNT }, () => 0),
  saved: [],
  ballots: Array.from({ length: MODE_COUNT }, () => []),
  drafts: Array.from({ length: MODE_COUNT }, () => []),
  pending: [],
};
let current: Player | undefined;
const subscribers = new Set<() => void>();
function subscribe(fn: () => void) {
  subscribers.add(fn);
  return () => {
    subscribers.delete(fn);
  };
}
function seed() {
  return Math.floor(Math.random() * 2 ** 32);
}
function blank(): Player {
  return {
    key: "",
    secret: "",
    saved: [],
    pending: [],
    seeds: Array.from({ length: MODE_COUNT }, () => seed()),
    ballots: Array.from({ length: MODE_COUNT }, () => [] as number[]),
    drafts: Array.from({ length: MODE_COUNT }, () => [] as number[]),
  };
}
function migrate(value: Player & { secret?: string }): Player | null {
  // Legacy saves without a server secret must re-register.
  if (typeof value.secret !== "string" || value.secret.length < 16) {
    const next = blank();
    next.saved = Array.isArray(value.saved) ? value.saved : [];
    return next;
  }
  if (
    value.ballots?.length === MODE_COUNT &&
    value.drafts?.length === MODE_COUNT &&
    value.seeds?.length === MODE_COUNT &&
    value.ballots.every((p, i) => bracket(i, p, value.seeds[i]))
  ) {
    return value as Player;
  }
  const next = blank();
  next.key = typeof value.key === "string" ? value.key : "";
  next.secret = value.secret;
  next.saved = Array.isArray(value.saved) ? value.saved : [];

  if (
    value.ballots?.length === 15 &&
    value.drafts?.length === 15 &&
    value.seeds?.length === 15
  ) {
    for (let size = 0; size < 3; size++) {
      for (let style = 0; style < 5; style++) {
        const old = size * 5 + style;
        const mode = pack(size, style, 0);
        next.ballots[mode] = value.ballots[old] ?? [];
        next.drafts[mode] = value.drafts[old] ?? [];
        next.seeds[mode] = value.seeds[old] ?? seed();
      }
    }
    next.pending = (value.pending ?? [])
      .filter((i) => Number.isInteger(i) && i >= 0 && i < 15)
      .map((i) => pack(Math.floor(i / 5), i % 5, 0));
    if (next.ballots.every((p, i) => bracket(i, p, next.seeds[i]))) return next;
  }

  if (
    value.ballots?.length === 3 &&
    value.drafts?.length === 3 &&
    value.seeds?.length === 3
  ) {
    for (let size = 0; size < 3; size++) {
      const mode = pack(size, 0, 0);
      next.ballots[mode] = value.ballots[size];
      next.drafts[mode] = value.drafts[size];
      next.seeds[mode] = value.seeds[size];
    }
    next.pending = (value.pending ?? [])
      .filter((i) => Number.isInteger(i) && i >= 0 && i < 3)
      .map((i) => pack(i, 0, 0));
    if (next.ballots.every((p, i) => bracket(i, p, next.seeds[i]))) return next;
  }
  return null;
}
function snapshot() {
  if (current) return current;
  const fresh = blank();
  try {
    const value = JSON.parse(localStorage.getItem("jewelry-player") ?? "null");
    const migrated = value ? migrate(value as Player) : null;
    if (migrated) return (current = migrated);
    fresh.saved =
      value?.saved ??
      (localStorage.getItem("mainpunkt-saved") || "")
        .split(",")
        .filter(Boolean)
        .map(Number);
  } catch {
    /* Restricted storage: keep playing in this tab. */
  }
  return (current = fresh);
}
function update(next: Player) {
  current = next;
  try {
    localStorage.setItem("jewelry-player", JSON.stringify(next));
  } catch {
    /* Session only */
  }
  subscribers.forEach((fn) => fn());
}
export function usePlayer() {
  return useSyncExternalStore(subscribe, snapshot, () => empty);
}
export function toggleSaved(id: number) {
  const player = snapshot();
  const saved = player.saved.includes(id)
    ? player.saved.filter((i) => i !== id)
    : [...player.saved, id];
  update({ ...player, saved });
}
export function draft(mode: number, ids: number[]) {
  const player = snapshot();
  const drafts = player.drafts.slice();
  drafts[mode] = ids;
  update({ ...player, drafts });
}
export function record(
  mode: number,
  picks: number[],
  shuffle = false,
  selection: number[] = [],
) {
  // Play-again must flush the crowned ballot before wiping it, or the server
  // never sees the finish and levels/points never award.
  if (shuffle) {
    void replayMode(mode);
    return;
  }
  const player = snapshot();
  const ballots = player.ballots.slice();
  ballots[mode] = picks;
  const drafts = player.drafts.slice();
  drafts[mode] = selection;
  update({
    ...player,
    ballots,
    drafts,
    pending: [...new Set([...player.pending, mode])],
  });
  void sync();
}

/** Sync the current ballot (including a crown), then start a fresh seed. */
async function replayMode(mode: number) {
  try {
    await sync();
  } catch {
    /* Still reset locally so the player can continue; pending stays queued. */
  }
  const player = snapshot();
  const ballots = player.ballots.slice();
  ballots[mode] = [];
  const drafts = player.drafts.slice();
  drafts[mode] = [];
  update({
    ...player,
    ballots,
    drafts,
    pending: [...new Set([...player.pending, mode])],
  });
  await ensurePlaySession(mode, true);
  await sync();
}

async function ensureCredentials() {
  const player = snapshot();
  if (player.key && player.secret) return player;
  const response = await fetch("/api/player", { cache: "no-store" });
  if (!response.ok) throw new Error("Player ID unavailable");
  const data = (await response.json()) as { player?: string; secret?: string };
  if (!data.player || !data.secret) throw new Error("Player ID unavailable");
  const next = { ...snapshot(), key: data.player, secret: data.secret };
  update(next);
  return next;
}

/** Bind this browser to a server-owned seed before picks are made. */
export async function ensurePlaySession(mode: number, reset = false) {
  const { key, secret } = await ensureCredentials();
  const res = await fetch("/api/play/start", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Player-Secret": secret,
    },
    body: JSON.stringify({ player: key, mode, reset, secret }),
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error("Play session unavailable");
  const body = (await res.json()) as { seed?: number; picks?: number[] };
  if (!Number.isInteger(body.seed)) throw new Error("Play session unavailable");
  const player = snapshot();
  const seeds = player.seeds.slice();
  seeds[mode] = body.seed as number;
  const ballots = player.ballots.slice();
  const drafts = player.drafts.slice();
  const serverPicks = Array.isArray(body.picks) ? body.picks : [];
  if (
    reset ||
    !bracket(mode, serverPicks, body.seed as number) ||
    !bracket(mode, ballots[mode] ?? [], body.seed as number) ||
    (ballots[mode]?.length ?? 0) !== serverPicks.length
  ) {
    ballots[mode] = serverPicks;
    drafts[mode] = [];
  }
  update({ ...player, seeds, ballots, drafts });
  return body.seed as number;
}

let sending: Promise<void> | undefined;
export function sync(): Promise<void> {
  // Coalesce in-flight flushes, then always re-check pending so a crown that
  // lands as the previous pass finishes is not dropped.
  if (sending) {
    return sending.then(() =>
      snapshot().pending.length ? sync() : undefined,
    );
  }
  const pass = flush().finally(() => {
    sending = undefined;
  });
  sending = pass;
  return pass.then(() =>
    snapshot().pending.length ? sync() : undefined,
  );
}
async function flush() {
  while (snapshot().pending.length) {
    await ensureCredentials();
    const {
      key,
      secret,
      seeds,
      ballots,
      pending: [mode],
    } = snapshot();
    const res = await fetch("/api/votes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Player-Secret": secret,
      },
      body: JSON.stringify({
        player: key,
        secret,
        mode,
        picks: ballots[mode],
        seed: seeds[mode],
      }),
      signal: AbortSignal.timeout(12000),
      keepalive: true,
    });
    if (res.status === 409) {
      await ensurePlaySession(mode, false);
      continue;
    }
    if (!res.ok) throw new Error("Vote not synced");
    const body = (await res.json().catch(() => null)) as {
      progress?: ProgressSnapshot;
      seed?: number;
    } | null;
    if (body?.progress) applyProgress(body.progress);
    const latest = snapshot();
    const seedsNext = latest.seeds.slice();
    if (Number.isInteger(body?.seed)) seedsNext[mode] = body!.seed as number;
    if (latest.ballots[mode] === ballots[mode]) {
      update({
        ...latest,
        seeds: seedsNext,
        pending: latest.pending.filter((i) => i !== mode),
      });
    } else if (Number.isInteger(body?.seed)) {
      update({ ...latest, seeds: seedsNext });
    }
  }
}
