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
      volume: name === "win" ? 0.5 : 0.38,
      preload: true,
    }),
  ]),
) as Record<Cue, Howl>;

const vibe = new Howl({
  src: ["/sfx/vibe.mp3"],
  loop: true,
  volume: 0.16,
  preload: true,
  html5: true,
});

let muted = false;
let vibeOn = false;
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

function notify() {
  listeners.forEach((fn) => fn());
}

export function setMuted(value: boolean) {
  muted = value;
  try {
    localStorage.setItem("jewelry-mute", value ? "1" : "0");
  } catch {
    /* session only */
  }
  if (muted) {
    vibe.pause();
  } else if (vibeOn) {
    if (!vibe.playing()) vibe.play();
    vibe.fade(0, 0.16, 700);
  }
  notify();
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

export function warmVibe() {
  if (muted || vibeOn) return;
  vibeOn = true;
  const id = vibe.play();
  vibe.once(
    "play",
    () => {
      vibe.fade(0, 0.16, 1200);
    },
    id,
  );
}

export function play(cue: Cue) {
  warmVibe();
  if (muted) return;
  const sound = bank[cue];
  sound.stop();
  sound.play();
}
