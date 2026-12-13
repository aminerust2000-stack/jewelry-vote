/**
 * Deterministic public display names from a player UUID.
 * No email, phone, or raw id — safe for leaderboards.
 */
const ADJECTIVES = [
  "لامعة",
  "هادئة",
  "جريئة",
  "رقيقة",
  "مشرقة",
  "أنيقة",
  "دافئة",
  "صافية",
  "نادره",
  "مرحة",
  "واثقة",
  "حالمة",
] as const;

const GEMS = [
  "ياقوتة",
  "زمردة",
  "لؤلؤة",
  "ماسة",
  "عقيقة",
  "فيروزة",
  "مرجانة",
  "كهرمانة",
  "جمشت",
  "بلورة",
  "نجمة",
  "هالة",
] as const;

function hashUuid(player: string) {
  let h = 2166136261;
  for (let i = 0; i < player.length; i++) {
    h ^= player.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function displayNameFor(player: string) {
  const h = hashUuid(player.toLowerCase());
  const adj = ADJECTIVES[h % ADJECTIVES.length];
  const gem = GEMS[Math.floor(h / ADJECTIVES.length) % GEMS.length];
  const num = (h % 9000) + 1000;
  return `${adj} ${gem} ${num}`;
}
