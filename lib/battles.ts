export const categories = [
  { name: "Earrings", ids: [0, 1, 8, 9, 16, 17, 18, 19, 20, 21] },
  { name: "Necklaces", ids: [2, 3, 10, 11, 22, 23, 24, 25, 26, 27] },
  { name: "Rings", ids: [4, 5, 12, 13, 28, 29, 30, 31, 32, 33] },
  { name: "Bracelets", ids: [6, 7, 14, 15, 34, 35, 36, 37, 38, 39] },
  { name: "Wristwear", ids: [40, 41, 42, 43, 44, 45, 46, 47, 48, 49] },
];

export const PER_ROUND = 10;

export const battles = [
  { name: "Quick", rounds: 5 },
  { name: "Classic", rounds: 10 },
  { name: "Ultimate", rounds: 15 },
];

export const pool = categories.flatMap((category) => category.ids);

function shuffle(list: number[], seed: number) {
  const next = list.slice();
  let state = seed >>> 0;
  for (let i = next.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((state / 4294967296) * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

// Every battle round shows the same 10 pieces; only round count rises 5 → 10 → 15.
export function levels(mode: number) {
  return battles[mode]?.rounds ?? 0;
}

export function bracket(mode: number, picks: number[], seed: number) {
  const battle = battles[mode];
  if (
    !Number.isInteger(mode) ||
    !battle ||
    !Array.isArray(picks) ||
    !Number.isInteger(seed) ||
    picks.length > battle.rounds + 1
  )
    return null;

  const deck = shuffle(pool, seed);
  const history: number[] = [];
  let cursor = 0;

  const deal = () => {
    const field: number[] = [];
    let guard = 0;
    while (field.length < PER_ROUND && guard < pool.length * 3) {
      if (cursor >= deck.length) cursor = 0;
      const id = deck[cursor++];
      guard += 1;
      if (!field.includes(id)) field.push(id);
    }
    return field.length === PER_ROUND ? field : null;
  };

  for (let round = 0; round < battle.rounds; round++) {
    const field = deal();
    if (!field) return null;
    if (picks.length === round) {
      return {
        field,
        history,
        quota: 1,
        rounds: battle.rounds,
        phase: "round" as const,
      };
    }
    const pick = picks[round];
    if (!field.includes(pick)) return null;
    history.push(pick);
  }

  if (picks.length === battle.rounds) {
    return {
      field: history.slice(),
      history,
      quota: 1,
      rounds: battle.rounds,
      phase: "final" as const,
    };
  }

  const champion = picks[battle.rounds];
  if (!history.includes(champion) || picks.length !== battle.rounds + 1)
    return null;
  return {
    field: [champion],
    history,
    quota: 1,
    rounds: battle.rounds,
    phase: "done" as const,
  };
}
