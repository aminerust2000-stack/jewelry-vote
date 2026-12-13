export const ar = {
  battles: "الساحة",
  leaderboard: "الترند",
  saved: "مفضلاتي",
  jewel: "جواهر",
  battle: "فاير",
  intro: "نصّها… نصّها… لحد ما تبقى قطعة وحدة تخطف القلب.",
  choose: "اختاري فيبي اليوم",
  pieces: "قطعة",
  rounds: "جولات",
  play: "يلا نبدأ",
  resume: "كمّلي الڤايب",
  results: "شوّفي التتويج",
  battleDone: "خلصنا على فايز",
  round: "راوند",
  undo: "رجّعي خطوة",
  winnerTitle: "كوين اليوم",
  playAgain: "راوند ثاني؟",
  finalists: "الفاينل ليست",
  crownTitle: "مين الكوين؟",
  keep: "خلّي",
  of: "من",
  tapChampion: "اضغطي على اللي بتاخد الكراون.",
  tapSelect: "اضغطي للسيليكت أو تشيلّيها.",
  halfUp: "لو العدد فردي نقرّب لفوق شوي.",
  selected: "على الليست",
  lock: "ثبّتي السكواد",
  crown: "توّجي الكوين",
  pickMore: "باقِي",
  more: "اختيارات",
  collection: "خزنتي الخاصة",
  community: "ترند الناس",
  savedTitle: "مفضلاتي",
  boardTitle: "لوحة الترند",
  voteHelp: "كل مرة قطعة تعدّي، تاخد هارت منك.",
  emptySaved: "اضغطي البوك مارك على أي قطعة وتوكليها هنا.",
  loading: "الترند يسخن…",
  emptyBoard: "لسه فاضي. ابدئي راوند وحرّكي الترند.",
  backBattles: "ارجعي للساحة",
  opening: "عم نفتح",
  reload: "ريفريش",
  syncLocal: "اللعب شغّال أوفلاين، التصويت لسه ما وصل.",
  syncFail: "الترند معلّق شوي.",
  retry: "جرّبي تاني",
  vote: "هارت",
  votes: "هارتس",
  remove: "شيلي",
  save: "احفظي",
  view: "كبّري",
  mainpunkt: "شوفِيها على ماينبونكت",
  mute: "سكّتي الصوت",
  unmute: "رجّعي الصوت",
  modes: ["سبريت", "كلاسيك", "التيميت"] as const,
  material: {
    gold: "ذهبي فخم",
    rose: "روز جولد",
    silver: "فضة ٩٢٥ لامعة",
  },
  kinds: {
    Earrings: "أقراط",
    Necklace: "قلادة",
    Ring: "خاتم",
    Bracelet: "سوار",
    Bangle: "إسورة",
    Anklet: "خلخال",
  } as Record<string, string>,
};

export function pieceLabel(name: string) {
  const parts = name.split(" ");
  const kind = parts.pop()!;
  return `${parts.join(" ")} · ${ar.kinds[kind] ?? kind}`;
}

export function materialLabel(material: string) {
  if (material.includes("Rose"))
    return `${ar.material.rose} · ${ar.material.silver}`;
  if (material.includes("Gold"))
    return `${ar.material.gold} · ${ar.material.silver}`;
  return ar.material.silver;
}
