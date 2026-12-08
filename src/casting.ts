import figures from "./data/hexagrams_i18n_public_with_yao_full64.json" with { type: "json" };

export type Lang = "en" | "ko";
export type Line = 6 | 7 | 8 | 9;
export type Figure = (typeof figures)[number];
export type Reaction = "fit" | "thinking" | "missed";
export type DailyCard = { count: number; reaction?: Reaction };
export const dailyPrefix = "hexagram.daily.1.";
const memory = new Map<string, DailyCard>();
const figureByPair = new Map(figures.map((figure) => [figure.key, figure]));
const trigrams = [
  { han: "坤", en: "Earth · receptivity", ko: "땅 · 포용" },
  { han: "震", en: "Thunder · movement", ko: "우레 · 움직임" },
  { han: "坎", en: "Water · depth", ko: "물 · 깊이" },
  { han: "兌", en: "Lake · exchange", ko: "못 · 교감" },
  { han: "艮", en: "Mountain · stillness", ko: "산 · 고요" },
  { han: "離", en: "Fire · clarity", ko: "불 · 밝음" },
  { han: "巽", en: "Wind · influence", ko: "바람 · 스며듦" },
  { han: "乾", en: "Heaven · creative force", ko: "하늘 · 창조" },
];
export const isYang = (line: Line) => line === 7 || line === 9;
export const isChanging = (line: Line) => line === 6 || line === 9;
export const changedLine = (line: Line): Line =>
  line === 6 ? 7 : line === 9 ? 8 : line;
export const faces = (mask: number) =>
  [0, 1, 2].map((bit) => (mask & (1 << bit)) !== 0);
export const lineValue = (mask: number): Line =>
  (6 + faces(mask).filter(Boolean).length) as Line;

export function figureFor(lines: Line[]) {
  if (lines.length !== 6) throw new RangeError("A figure has six lines.");
  const trigram = (offset: number) =>
    trigrams[
      Number(isYang(lines[offset])) +
        2 * Number(isYang(lines[offset + 1])) +
        4 * Number(isYang(lines[offset + 2]))
    ];
  const lower = trigram(0),
    upper = trigram(3);
  const figure = figureByPair.get(upper.han + "-" + lower.han);
  if (!figure) throw new Error("Missing upper and lower trigram pair.");
  return { figure, upper, lower };
}

export function localDay(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export const dayDate = (day: string) => new Date(day + "T12:00:00");
export function previousDay(day: string) {
  const date = dayDate(day);
  date.setDate(date.getDate() - 1);
  return localDay(date);
}
function hash(text: string) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
// Version 1 of the shared daily deal. Saved days use this sequence when reopened.
export function dailyTosses(day: string) {
  let seed = hash("hexagram.daily.1/" + day);
  return Array.from({ length: 6 }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed >>> 29;
  });
}
export const freeToss = () => crypto.getRandomValues(new Uint8Array(1))[0] & 7;
export function readingFor(masks: number[]) {
  const lines = masks.map(lineValue),
    main = figureFor(lines),
    changed = figureFor(lines.map(changedLine));
  const moving = lines
    .map((v, i) => (isChanging(v) ? i : -1))
    .filter((i) => i >= 0);
  const focus = hash(masks.join("")) % (moving.length || 6);
  return {
    lines,
    main,
    changed,
    moving,
    focus: moving.length ? moving[focus] : focus,
  };
}

function readStored(day: string): DailyCard {
  try {
    const parsed = JSON.parse(
      localStorage.getItem(dailyPrefix + day) ?? "null",
    );
    if (
      parsed &&
      Number.isInteger(parsed.count) &&
      parsed.count >= 0 &&
      parsed.count <= 6
    ) {
      const { reaction } = parsed;
      return parsed.count === 6 &&
        ["fit", "thinking", "missed"].includes(reaction)
        ? { count: 6, reaction }
        : { count: parsed.count };
    }
  } catch {
    /* A private browser can still use the tab's in-memory album. */
  }
  return { count: 0 };
}
export function dailyCard(day: string): DailyCard {
  const stored = readStored(day),
    pending = memory.get(day);
  return pending && pending.count >= stored.count ? pending : stored;
}
export function saveDaily(day: string, count: number, reaction?: Reaction) {
  const prior = dailyCard(day);
  const card: DailyCard = {
    ...prior,
    count: Math.min(6, Math.max(prior.count, count)),
  };
  if (card.count === 6 && reaction) card.reaction = reaction;
  try {
    localStorage.setItem(dailyPrefix + day, JSON.stringify(card));
    memory.delete(day);
    return true;
  } catch {
    memory.set(day, card);
    return false;
  }
}
export function albumDays() {
  const days = new Set(memory.keys());
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(dailyPrefix)) days.add(key.slice(dailyPrefix.length));
    }
  } catch {
    /* Include any dates held in this tab. */
  }
  return [...days]
    .filter(
      (day) =>
        /^\d{4}-\d{2}-\d{2}$/.test(day) &&
        localDay(dayDate(day)) === day &&
        dailyCard(day).count === 6,
    )
    .sort()
    .reverse();
}
export function initialLanguage(): Lang {
  try {
    const old = localStorage.getItem("hexa-lang");
    if (old === "ko" || old === "en") return old;
  } catch {
    /* Use the browser language. */
  }
  return navigator.language.toLowerCase().startsWith("ko") ? "ko" : "en";
}
