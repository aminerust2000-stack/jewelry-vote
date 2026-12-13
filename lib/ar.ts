export const ar = {
  battles: "المعارك",
  leaderboard: "المتصدرون",
  saved: "المحفوظات",
  jewel: "معركة",
  battle: "الجواهر",
  intro:
    "كل جولة ٣ قطع مختلفة. ما في تكرار، والمستوى يزيد الجولات: ٥ ثم ١٠ ثم ١٥.",
  choose: "اختاري معركتك",
  pieces: "قطعة",
  rounds: "جولات",
  play: "ابدئي",
  resume: "كمّلي",
  results: "النتيجة",
  battleDone: "انتهت المعركة",
  round: "الجولة",
  undo: "تراجع",
  winnerTitle: "فائزتك",
  playAgain: "العبي من جديد",
  finalists: "النهائيات",
  crownTitle: "توجي الفائزة",
  keep: "أبقي على",
  of: "من",
  tapChampion: "اضغطي على اللي بتستاهل التاج.",
  tapSelect: "٣ قطع جديدة كل جولة — اختاري واحدة.",
  halfUp: "الأعداد الفردية تُقرَّب للأعلى.",
  selected: "مختارة",
  lock: "ثبّتي الاختيار",
  crown: "توّجي الفائزة",
  pickMore: "اختاري قطعة",
  more: "",
  collection: "مجموعتك",
  community: "أصوات المجتمع",
  savedTitle: "القطع المحفوظة",
  boardTitle: "لوحة المتصدرين",
  voteHelp: "كل مرة تتقدم فيها قطعة تكسب صوتاً.",
  emptySaved: "افتحي قطعة واضغطي الإشارة لحفظها هنا.",
  loading: "جاري تحميل الترتيب…",
  emptyBoard: "لا أصوات بعد. العبِي معركة لتبدئي الترتيب.",
  backBattles: "العودة للمعارك",
  opening: "جاري الفتح",
  reload: "إعادة التحميل",
  syncLocal: "تلعبين محلياً. لم تُزامن الأصوات بعد.",
  syncFail: "تعذر تحميل الترتيب.",
  retry: "أعيدي المحاولة",
  vote: "صوت",
  votes: "أصوات",
  remove: "إزالة",
  save: "حفظ",
  view: "عرض",
  mainpunkt: "عرض على ماينبونكت",
  mute: "كتم الصوت",
  unmute: "تشغيل الصوت",
  modes: ["سريعة", "كلاسيكية", "كبرى"] as const,
  material: {
    gold: "مذهب",
    rose: "مذهب وردي",
    silver: "فضة إسترلينية ٩٢٥",
  },
  kinds: {
    Earrings: "أقراط",
    Necklace: "قلادة",
    Ring: "خاتم",
    Bracelet: "سوار",
    Bangle: "إسورة",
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
