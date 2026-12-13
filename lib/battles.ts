export const categories = [
  { name: "Earrings", ids: [0, 1, 8, 9, 16, 17, 18, 19, 20, 21] },
  { name: "Necklaces", ids: [2, 3, 10, 11, 22, 23, 24, 25, 26, 27] },
  { name: "Rings", ids: [4, 5, 12, 13, 28, 29, 30, 31, 32, 33] },
  { name: "Bracelets", ids: [6, 7, 14, 15, 34, 35, 36, 37, 38, 39] },
  // Skip duplicate Amazona entry (48) so every piece stays unique.
  { name: "Wristwear", ids: [40, 41, 42, 43, 44, 45, 46, 47, 49] },
];

export const battles = [
  { name: "Quick", groups: [0, 1] },
  { name: "Classic", groups: [2, 3, 0, 1] },
  { name: "Ultimate", groups: [1, 0, 4, 2, 3] },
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
  let field = battle.groups.flatMap((i) => categories[i].ids);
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
