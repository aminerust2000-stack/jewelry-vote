// Skip anklets and the Amazona bangle duplicate so every piece stays unique.
const earrings = [0, 1, 8, 9, 16, 17, 18, 19, 20, 21];
const necklaces = [2, 3, 10, 11, 22, 23, 24, 25, 26, 27];
const rings = [4, 5, 12, 13, 28, 29, 30, 31, 32, 33];
const bracelets = [6, 7, 14, 15, 34, 35, 36, 37, 38, 39, 49];
const bangles = [40, 41, 42, 43, 44, 45, 46, 47];
const allUnique = [
  ...earrings,
  ...necklaces,
  ...rings,
  ...bracelets,
  ...bangles,
];

function mix(n: number) {
  return [
    ...earrings.slice(0, n),
    ...necklaces.slice(0, n),
    ...rings.slice(0, n),
    ...bracelets.slice(0, n),
    ...bangles.slice(0, n),
  ];
}

export const sizes = [
  { name: "Quick", target: 20 },
  { name: "Classic", target: 40 },
  { name: "Ultimate", target: 49 },
] as const;

// Play modes after picking a size: mix or a single jewelry family.
export const styles = [
  {
    name: "Mix",
    pool: (size: number) =>
      size === 0 ? mix(4) : size === 1 ? mix(8) : allUnique,
  },
  {
    name: "Earrings",
    pool: (size: number) =>
      earrings.slice(0, Math.min(sizes[size].target, earrings.length)),
  },
  {
    name: "Necklaces",
    pool: (size: number) =>
      necklaces.slice(0, Math.min(sizes[size].target, necklaces.length)),
  },
  {
    name: "Rings",
    pool: (size: number) =>
      rings.slice(0, Math.min(sizes[size].target, rings.length)),
  },
  {
    name: "Wrist",
    pool: (size: number) => {
      const wrist = [...bracelets, ...bangles];
      return wrist.slice(0, Math.min(sizes[size].target, wrist.length));
    },
  },
] as const;

export const MODE_COUNT = sizes.length * styles.length;

/** @deprecated alias — size cards still use battles[].name for hashes */
export const battles = sizes;

export function pack(size: number, style: number) {
  return size * styles.length + style;
}

export function unpack(mode: number) {
  if (!Number.isInteger(mode) || mode < 0 || mode >= MODE_COUNT) return null;
  return {
    size: Math.floor(mode / styles.length),
    style: mode % styles.length,
  };
}

export function fieldIds(mode: number) {
  const parts = unpack(mode);
  if (!parts) return null;
  return styles[parts.style].pool(parts.size);
}

export function routeFor(size: number, style?: number) {
  const base = sizes[size]?.name;
  if (!base) return "#Battles";
  if (style === undefined) return `#${base}`;
  return `#${base}-${styles[style].name}`;
}

export function parseRoute(hash: string) {
  const value = hash.replace(/^#/, "");
  if (!value) return { tab: "Battles" as const };
  if (value === "Battles" || value === "Leaderboard" || value === "Saved") {
    return { tab: value };
  }
  for (let size = 0; size < sizes.length; size++) {
    const base = sizes[size].name;
    if (value === base) return { size };
    for (let style = 0; style < styles.length; style++) {
      if (value === `${base}-${styles[style].name}`) {
        return { size, style, mode: pack(size, style) };
      }
    }
  }
  return { tab: "Battles" as const };
}

// Keep about two thirds each round so bigger battles get more levels.
export function survivors(count: number) {
  if (count <= 1) return 1;
  return Math.max(1, Math.min(count - 1, Math.ceil((count * 2) / 3)));
}

export function levels(size: number) {
  let remaining = size;
  let rounds = 0;
  while (remaining > 1) {
    remaining = survivors(remaining);
    rounds += 1;
  }
  return rounds;
}

// Only complete rounds count. The player chooses every survivor.
export function bracket(mode: number, picks: number[], seed: number) {
  const ids = fieldIds(mode);
  if (!ids || !Array.isArray(picks) || !Number.isInteger(seed)) return null;
  let field = [...ids];
  if (picks.length > 120) return null;
  for (let i = field.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((seed / 4294967296) * (i + 1));
    [field[i], field[j]] = [field[j], field[i]];
  }
  const history: number[][] = [];
  let offset = 0;
  while (offset < picks.length) {
    if (field.length === 1) return null;
    const quota = survivors(field.length);
    const next = picks.slice(offset, offset + quota);
    if (new Set(next).size !== quota || !next.every((id) => field.includes(id)))
      return null;
    history.push(next);
    offset += quota;
    field = next;
  }
  return { field, history, quota: survivors(field.length) };
}
