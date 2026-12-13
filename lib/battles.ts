export const PER_ROUND = 3;
export const POOL_SIZE = 45;

export const battles = [
  { name: "Quick", rounds: 5 },
  { name: "Classic", rounds: 10 },
  { name: "Ultimate", rounds: 15 },
];

export const pool = Array.from({ length: POOL_SIZE }, (_, index) => index);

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

export function levels(mode: number) {
  return battles[mode]?.rounds ?? 0;
}

// Each round shows the same count of unique pieces. A battle never repeats one.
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

  const need = battle.rounds * PER_ROUND;
  if (need > pool.length) return null;
  const deck = shuffle(pool, seed).slice(0, need);
  const history: number[] = [];

  for (let round = 0; round < battle.rounds; round++) {
    const start = round * PER_ROUND;
    const field = deck.slice(start, start + PER_ROUND);
    if (field.length !== PER_ROUND) return null;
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
