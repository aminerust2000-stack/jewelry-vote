// Skip anklets and the Amazona bangle duplicate so every piece stays unique.
const earrings = [0, 1, 8, 9, 16, 17, 18, 19, 20, 21];
const necklaces = [2, 3, 10, 11, 22, 23, 24, 25, 26, 27];
const rings = [4, 5, 12, 13, 28, 29, 30, 31, 32, 33];
const bracelets = [6, 7, 14, 15, 34, 35, 36, 37, 38, 39, 49];
const bangles = [40, 41, 42, 43, 44, 45, 46, 47];

function mix(n: number) {
  return [
    ...earrings.slice(0, n),
    ...necklaces.slice(0, n),
    ...rings.slice(0, n),
    ...bracelets.slice(0, n),
    ...bangles.slice(0, n),
  ];
}

// Each battle mixes jewelry types so Fast isn't only one category.
export const battles = [
  { name: "Quick", ids: mix(4) },
  { name: "Classic", ids: mix(8) },
  { name: "Ultimate", ids: mix(11).slice(0, 49) },
];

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
  const battle = battles[mode];
  if (
    !Number.isInteger(mode) ||
    !battle ||
    !Array.isArray(picks) ||
    !Number.isInteger(seed)
  )
    return null;
  let field = [...battle.ids];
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
