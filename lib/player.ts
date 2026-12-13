import { useSyncExternalStore } from "react";
import { validBallot } from "./battles";

type Player = {
  key: string;
  saved: number[];
  ballots: number[][];
  pending: number[];
};
const empty: Player = {
  key: "",
  saved: [],
  ballots: [[], [], []],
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
function snapshot() {
  if (current) return current;
  const fresh = { ...empty, key: crypto.randomUUID() };
  try {
    const value = JSON.parse(localStorage.getItem("jewelry-player") ?? "null");
    if (
      value?.ballots?.length === 3 &&
      value.ballots.every((p: number[], i: number) => validBallot(i, p))
    ) {
      return (current = value as Player);
    }
    fresh.saved = (localStorage.getItem("mainpunkt-saved") || "")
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
export function record(mode: number, picks: number[]) {
  const player = snapshot();
  const ballots = player.ballots.slice();
  ballots[mode] = picks;
  update({
    ...player,
    ballots,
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
    const {
      key,
      ballots,
      pending: [mode],
    } = snapshot();
    const res = await fetch("/api/votes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ player: key, mode, picks: ballots[mode] }),
      signal: AbortSignal.timeout(12000),
      keepalive: true,
    });
    if (!res.ok) throw new Error("Vote not synced");
    const latest = snapshot();
    if (latest.ballots[mode] === ballots[mode]) {
      update({ ...latest, pending: latest.pending.filter((i) => i !== mode) });
    }
  }
}
