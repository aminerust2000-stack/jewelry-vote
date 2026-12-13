const earrings = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21,
  22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40,
  41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59,
  60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78,
  79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97,
  98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113,
  114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128,
  129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143,
  144, 145, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158,
  159, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173,
  174, 175, 176, 177, 178, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188,
  189, 190, 191, 192, 193, 194, 195, 196,
];
const necklaces = [
  197, 198, 199, 200, 201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211,
  212, 213, 214, 215, 216, 217, 218, 219, 220, 221, 222, 223, 224, 225, 226,
  227, 228, 229, 230, 231, 232, 233, 234, 235, 236, 237, 238, 239, 240, 241,
  242, 243, 244, 245, 246, 247, 248, 249, 250, 251, 252, 253, 254, 255, 256,
  257, 258, 259, 260, 261, 262, 263, 264, 265, 266, 267, 268, 269, 270, 271,
  272, 273, 274, 275, 276, 277, 278, 279, 280, 281, 282, 283, 284, 285, 286,
  287, 288, 289, 290, 291, 292, 293, 294, 295, 297, 298, 299, 300, 301, 302,
  303, 304, 305, 306, 307, 308, 309, 310, 311, 312, 313, 314, 315, 316, 317,
  318, 319, 320, 321, 322, 323, 324, 325, 326, 327, 328, 329, 330, 331, 332,
  333, 334, 335, 336, 337, 338, 339, 340, 341, 342, 343, 344, 345, 346, 347,
  348, 349, 350, 351, 352, 353, 354, 355, 356, 357, 358, 359, 360, 361, 362,
  363, 364, 365, 366, 367, 368, 369, 370, 371, 372, 373, 374, 375, 376, 377,
  378, 379, 380, 381, 382, 383, 384, 385, 386, 387, 388, 389, 390, 391, 392,
  393, 394, 395, 396, 397, 398, 399, 400, 401, 402, 403, 404, 405, 406, 407,
  408, 409, 410, 411, 412, 413, 414, 415, 416, 417, 418, 419, 420, 421, 422,
  423, 424, 425, 426, 427, 428, 429, 430, 431, 432, 433, 434, 435, 436, 437,
  438, 439, 440, 441, 442, 443, 444, 445, 446, 447, 448, 449, 450, 451, 452,
  453, 454, 455, 456,
];
const rings = [
  457, 458, 459, 460, 461, 462, 463, 464, 465, 466, 467, 468, 469, 470, 471,
  472, 473, 474, 475, 476, 477, 478, 479, 480, 481, 482, 483, 484, 485, 486,
  487, 488, 489, 490, 491, 492, 493, 494, 495, 496, 497, 498, 499, 500, 501,
  502, 503, 504, 505, 506, 507, 508, 509, 510, 511, 512, 513, 514, 515, 516,
  517, 518, 519, 520, 521, 522, 523, 524, 525, 526, 527, 528, 529, 530, 531,
  532, 533, 534, 535, 536, 537, 538, 539, 540, 541, 542, 543, 544, 545, 546,
  547, 548, 549, 550, 551,
];
const wrist = [
  296, 552, 553, 554, 555, 556, 557, 558, 559, 560, 561, 562, 563, 564, 565,
  566, 567, 568, 569, 570, 571, 572, 573, 574, 575, 576, 577, 578, 579, 580,
  581, 582, 583, 584, 585, 586, 587, 588, 589, 590, 591, 592, 593, 594, 595,
  596, 597, 598, 599, 600, 601, 602, 603, 604, 605, 606, 607, 608, 609, 610,
  611, 612, 613, 614, 615, 616, 617, 618, 619, 620, 621, 622, 623, 624, 625,
  626, 627, 628, 629, 630, 631, 632, 633, 634, 635, 636, 637, 638, 639, 640,
  641, 642, 643, 644, 645, 646, 647, 648, 649, 650, 651, 652, 653, 654, 655,
  656, 657, 658, 659, 660, 661, 662,
];
const allUnique = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21,
  22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40,
  41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59,
  60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78,
  79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97,
  98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113,
  114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128,
  129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143,
  144, 145, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158,
  159, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173,
  174, 175, 176, 177, 178, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188,
  189, 190, 191, 192, 193, 194, 195, 196, 197, 198, 199, 200, 201, 202, 203,
  204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 215, 216, 217, 218,
  219, 220, 221, 222, 223, 224, 225, 226, 227, 228, 229, 230, 231, 232, 233,
  234, 235, 236, 237, 238, 239, 240, 241, 242, 243, 244, 245, 246, 247, 248,
  249, 250, 251, 252, 253, 254, 255, 256, 257, 258, 259, 260, 261, 262, 263,
  264, 265, 266, 267, 268, 269, 270, 271, 272, 273, 274, 275, 276, 277, 278,
  279, 280, 281, 282, 283, 284, 285, 286, 287, 288, 289, 290, 291, 292, 293,
  294, 295, 297, 298, 299, 300, 301, 302, 303, 304, 305, 306, 307, 308, 309,
  310, 311, 312, 313, 314, 315, 316, 317, 318, 319, 320, 321, 322, 323, 324,
  325, 326, 327, 328, 329, 330, 331, 332, 333, 334, 335, 336, 337, 338, 339,
  340, 341, 342, 343, 344, 345, 346, 347, 348, 349, 350, 351, 352, 353, 354,
  355, 356, 357, 358, 359, 360, 361, 362, 363, 364, 365, 366, 367, 368, 369,
  370, 371, 372, 373, 374, 375, 376, 377, 378, 379, 380, 381, 382, 383, 384,
  385, 386, 387, 388, 389, 390, 391, 392, 393, 394, 395, 396, 397, 398, 399,
  400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410, 411, 412, 413, 414,
  415, 416, 417, 418, 419, 420, 421, 422, 423, 424, 425, 426, 427, 428, 429,
  430, 431, 432, 433, 434, 435, 436, 437, 438, 439, 440, 441, 442, 443, 444,
  445, 446, 447, 448, 449, 450, 451, 452, 453, 454, 455, 456, 457, 458, 459,
  460, 461, 462, 463, 464, 465, 466, 467, 468, 469, 470, 471, 472, 473, 474,
  475, 476, 477, 478, 479, 480, 481, 482, 483, 484, 485, 486, 487, 488, 489,
  490, 491, 492, 493, 494, 495, 496, 497, 498, 499, 500, 501, 502, 503, 504,
  505, 506, 507, 508, 509, 510, 511, 512, 513, 514, 515, 516, 517, 518, 519,
  520, 521, 522, 523, 524, 525, 526, 527, 528, 529, 530, 531, 532, 533, 534,
  535, 536, 537, 538, 539, 540, 541, 542, 543, 544, 545, 546, 547, 548, 549,
  550, 551, 296, 552, 553, 554, 555, 556, 557, 558, 559, 560, 561, 562, 563,
  564, 565, 566, 567, 568, 569, 570, 571, 572, 573, 574, 575, 576, 577, 578,
  579, 580, 581, 582, 583, 584, 585, 586, 587, 588, 589, 590, 591, 592, 593,
  594, 595, 596, 597, 598, 599, 600, 601, 602, 603, 604, 605, 606, 607, 608,
  609, 610, 611, 612, 613, 614, 615, 616, 617, 618, 619, 620, 621, 622, 623,
  624, 625, 626, 627, 628, 629, 630, 631, 632, 633, 634, 635, 636, 637, 638,
  639, 640, 641, 642, 643, 644, 645, 646, 647, 648, 649, 650, 651, 652, 653,
  654, 655, 656, 657, 658, 659, 660, 661, 662,
];

// Every numbered game shows 20 products (same as before Game 1…N).
// Size only changes how many you keep each round → more rounds on bigger sizes.
export const sizes = [
  { name: "Quick", target: 20, keep: 2 / 3 },
  { name: "Classic", target: 20, keep: 3 / 4 },
  { name: "Ultimate", target: 20, keep: 5 / 6 },
] as const;

export const styles = [
  { name: "Mix", ids: allUnique },
  { name: "Earrings", ids: earrings },
  { name: "Necklaces", ids: necklaces },
  { name: "Rings", ids: rings },
  { name: "Wrist", ids: wrist },
] as const;

/** Max non-overlapping games for the largest style/size combo. */
export const MAX_GAMES = 50;
export const MODE_COUNT = sizes.length * styles.length * MAX_GAMES;

/** @deprecated alias — size cards still use battles[].name for hashes */
export const battles = sizes;

export function pack(size: number, style: number, game = 0) {
  return (size * styles.length + style) * MAX_GAMES + game;
}

export function unpack(mode: number) {
  if (!Number.isInteger(mode) || mode < 0 || mode >= MODE_COUNT) return null;
  const game = mode % MAX_GAMES;
  const rest = Math.floor(mode / MAX_GAMES);
  return {
    size: Math.floor(rest / styles.length),
    style: rest % styles.length,
    game,
  };
}

// Only full-size batches so every Game 1…N has the same piece count and rounds.
function batches(ids: readonly number[], target: number) {
  const out: number[][] = [];
  for (let i = 0; i + target <= ids.length; i += target) {
    out.push(ids.slice(i, i + target));
  }
  return out;
}

export function gamesFor(size: number, style: number) {
  if (
    !Number.isInteger(size) ||
    !Number.isInteger(style) ||
    size < 0 ||
    size >= sizes.length ||
    style < 0 ||
    style >= styles.length
  )
    return [];
  return batches(styles[style].ids, sizes[size].target);
}

export function fieldIds(mode: number) {
  const parts = unpack(mode);
  if (!parts) return null;
  const list = gamesFor(parts.size, parts.style);
  return list[parts.game] ?? null;
}

export function routeFor(size: number, style?: number, game?: number) {
  const base = sizes[size]?.name;
  if (!base) return "#Battles";
  if (style === undefined) return `#${base}`;
  const styleName = styles[style].name;
  if (game === undefined) return `#${base}-${styleName}`;
  return `#${base}-${styleName}-G${game + 1}`;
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
      const prefix = `${base}-${styles[style].name}`;
      if (value === prefix) return { size, style };
      const match = value.match(new RegExp(`^${prefix}-G(\\d+)$`));
      if (match) {
        const game = Number(match[1]) - 1;
        if (
          Number.isInteger(game) &&
          game >= 0 &&
          game < gamesFor(size, style).length
        ) {
          return { size, style, game, mode: pack(size, style, game) };
        }
      }
    }
  }
  return { tab: "Battles" as const };
}

export function survivors(count: number, size = 0) {
  if (count <= 1) return 1;
  const keep = sizes[size]?.keep ?? 2 / 3;
  return Math.max(1, Math.min(count - 1, Math.ceil(count * keep)));
}

export function levels(count: number, size = 0) {
  let remaining = count;
  let rounds = 0;
  while (remaining > 1) {
    remaining = survivors(remaining, size);
    rounds += 1;
  }
  return rounds;
}

// Only complete rounds count. The player chooses every survivor.
export function bracket(mode: number, picks: number[], seed: number) {
  const parts = unpack(mode);
  const ids = fieldIds(mode);
  if (!parts || !ids || !Array.isArray(picks) || !Number.isInteger(seed))
    return null;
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
    const quota = survivors(field.length, parts.size);
    const next = picks.slice(offset, offset + quota);
    if (new Set(next).size !== quota || !next.every((id) => field.includes(id)))
      return null;
    history.push(next);
    offset += quota;
    field = next;
  }
  return {
    field,
    history,
    quota: survivors(field.length, parts.size),
  };
}
