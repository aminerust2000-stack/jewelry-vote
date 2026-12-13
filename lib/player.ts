import { useSyncExternalStore } from "react";
import { MODE_COUNT, bracket, pack } from "./battles";
import { applyProgress } from "./progress-client";
import type { ProgressSnapshot } from "./progress-shared";


type Player = {
  key: string;
  seeds: number[];
  saved: number[];
  ballots: number[][];
  drafts: number[][];
  pending: number[];
};
const empty: Player = {
  key: "",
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
// The draw is cosmetic. Only the ballot ID needs secure randomness.
function seed() {
  return Math.floor(Math.random() * 2 ** 32);
}
function blank(): Player {
  return {
    key: globalThis.crypto?.randomUUID?.() ?? "",
    saved: [],
    pending: [],
    seeds: Array.from({ length: MODE_COUNT }, () => seed()),
    ballots: Array.from({ length: MODE_COUNT }, () => [] as number[]),
    drafts: Array.from({ length: MODE_COUNT }, () => [] as number[]),
  };
}
function migrate(value: Player): Player | null {
  if (
    value.ballots?.length === MODE_COUNT &&
    value.drafts?.length === MODE_COUNT &&
    value.seeds?.length === MODE_COUNT &&
    value.ballots.every((p, i) => bracket(i, p, value.seeds[i]))
  ) {
    return value;
  }
  const next = blank();
  next.key = typeof value.key === "string" ? value.key : next.key;
  next.saved = Array.isArray(value.saved) ? value.saved : [];

  // Old 15-mode saves: size×style without game index → game 0.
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

  // Oldest 3-mode mix-only saves.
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
  const player = snapshot();
  const ballots = player.ballots.slice();
  ballots[mode] = picks;
  const drafts = player.drafts.slice();
  drafts[mode] = selection;
  const seeds = player.seeds.slice();
  if (shuffle) seeds[mode] = seed();
  update({
    ...player,
    ballots,
    drafts,
    seeds,
    pending: [...new Set([...player.pending, mode])],
  });
}

// Serialize writes and retry the latest full ballot, including undo actions.
let sending: Promise<void> | undefined;
export function sync() {
  return (sending ??= flush().finally(() => {
    sending = undefined;
  }));
}
async function flush() {
  while (snapshot().pending.length) {
    if (!snapshot().key) {
      const response = await fetch("/api/player", { cache: "no-store" });
      if (!response.ok) throw new Error("Player ID unavailable");
      const key = await response.text();
      update({ ...snapshot(), key });
    }
    const {
      key,
      seeds,
      ballots,
      pending: [mode],
    } = snapshot();
    const res = await fetch("/api/votes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        player: key,
        mode,
        picks: ballots[mode],
        seed: seeds[mode],
      }),
      signal: AbortSignal.timeout(12000),
      keepalive: true,
    });
    if (!res.ok) throw new Error("Vote not synced");
    if (res.status === 200) {
      const body = (await res.json().catch(() => null)) as {
        progress?: ProgressSnapshot;
      } | null;
      if (body?.progress) applyProgress(body.progress);
    }
    const latest = snapshot();
    if (latest.ballots[mode] === ballots[mode]) {
      update({ ...latest, pending: latest.pending.filter((i) => i !== mode) });
    }
  }
}

