export const categories = [
  { name: "Earrings", ids: [0, 1, 8, 9, 16, 17, 18, 19, 20, 21] },
  { name: "Necklaces", ids: [2, 3, 10, 11, 22, 23, 24, 25, 26, 27] },
  { name: "Rings", ids: [4, 5, 12, 13, 28, 29, 30, 31, 32, 33] },
  { name: "Bracelets", ids: [6, 7, 14, 15, 34, 35, 36, 37, 38, 39] },
  { name: "Wristwear", ids: [40, 41, 42, 43, 44, 45, 46, 47, 48, 49] },
  { name: "Anklets", ids: [50, 51, 52, 53, 54, 55, 56, 57, 58, 59] },
];

export const battles = [
  { name: "Quick", cover: 0, groups: [0, 1] },
  { name: "Classic", cover: 12, groups: [2, 3, 0, 1] },
  { name: "Ultimate", cover: 24, groups: [1, 0, 4, 5, 2, 3] },
];

export function validBallot(mode: number, picks: number[]) {
  const groups = battles[mode]?.groups;
  return (
    Number.isInteger(mode) &&
    !!groups &&
    Array.isArray(picks) &&
    picks.length <= groups.length + 1 &&
    picks.every((pick, index) =>
      index === groups.length
        ? picks.slice(0, index).includes(pick)
        : categories[groups[index]].ids.includes(pick),
    )
  );
}
