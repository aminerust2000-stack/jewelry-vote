export const categories = [
  { name: "Earrings", ids: [0, 1, 8, 9, 16, 17, 18, 19, 20, 21] },
  { name: "Necklaces", ids: [2, 3, 10, 11, 22, 23, 24, 25, 26, 27] },
  { name: "Rings", ids: [4, 5, 12, 13, 28, 29, 30, 31, 32, 33] },
  { name: "Bracelets", ids: [6, 7, 14, 15, 34, 35, 36, 37, 38, 39] },
  { name: "Wristwear", ids: [40, 41, 42, 43, 44, 45, 46, 47, 48, 49] },
  { name: "Anklets", ids: [50, 51, 52, 53, 54, 55, 56, 57, 58, 59] },
];

export const battles = [
  { name: "Quick", groups: [0, 1] },
  { name: "Classic", groups: [2, 3, 0, 1] },
  { name: "Ultimate", groups: [1, 0, 4, 5, 2, 3] },
];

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
  if (picks.length > 64) return null;
  for (let i = field.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((seed / 4294967296) * (i + 1));
    [field[i], field[j]] = [field[j], field[i]];
  }
  const history: number[][] = [];
  let offset = 0;
  while (offset < picks.length) {
    if (field.length === 1) return null;
    const quota = Math.ceil(field.length / 2);
    const survivors = picks.slice(offset, offset + quota);
    if (
      new Set(survivors).size !== quota ||
      !survivors.every((id) => field.includes(id))
    )
      return null;
    history.push(survivors);
    offset += quota;
    field = survivors;
  }
  return { field, history, quota: Math.ceil(field.length / 2) };
}
