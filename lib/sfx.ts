import { Howl } from "howler";

const files = {
  tap: "/sfx/tap.mp3",
  select: "/sfx/select.mp3",
  whoosh: "/sfx/whoosh.mp3",
  lock: "/sfx/lock.mp3",
  win: "/sfx/win.mp3",
} as const;

type Cue = keyof typeof files;

const bank = Object.fromEntries(
  Object.entries(files).map(([name, src]) => [
    name,
    new Howl({
      src: [src],
      volume: name === "win" ? 0.55 : 0.42,
      preload: true,
    }),
  ]),
) as Record<Cue, Howl>;

let muted = false;
const listeners = new Set<() => void>();

export function isMuted() {
  return muted;
}

export function subscribeMute(update: () => void) {
  listeners.add(update);
  return () => {
    listeners.delete(update);
  };
}

export function setMuted(value: boolean) {
  muted = value;
  try {
    localStorage.setItem("jewelry-mute", value ? "1" : "0");
  } catch {
    /* session only */
  }
  listeners.forEach((fn) => fn());
}

let hydrated = false;
export function loadMute() {
  if (hydrated || typeof window === "undefined") return muted;
  hydrated = true;
  try {
    muted = localStorage.getItem("jewelry-mute") === "1";
  } catch {
    muted = false;
  }
  return muted;
}

if (typeof window !== "undefined") loadMute();

export function play(cue: Cue) {
  if (muted) return;
  const sound = bank[cue];
  sound.stop();
  sound.play();
}
