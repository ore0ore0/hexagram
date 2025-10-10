import React, { useEffect, useMemo, useState } from "react";
import DB from "./data/hexagrams_i18n_public_with_yao_full64.json";

type Coin = "H" | "T";
type LineVal = 6 | 7 | 8 | 9;

type Hexa = {
  no: number;
  key: string;
  nameHan: string;
  nameKo: string;
  nameKo_long: string;
  theme_en: string;
  theme_ko: string;
  judgment_en: string;
  judgment_ko: string;
  image_en: string;
  image_ko: string;
  yao_en: string[];
  yao_ko: string[];
  summary_en?: string;
  summary_ko?: string;
};

const DATA = DB as Hexa[];

type TossRecord = { coins: Coin[]; sum: number; line: LineVal };

const isYang = (v: LineVal) => v === 7 || v === 9;
const isChanging = (v: LineVal) => v === 6 || v === 9;
const toChanged = (v: LineVal): LineVal => (v === 6 ? 7 : v === 9 ? 8 : v);

type TrigramInfo = { han: string; hangeul: string; symbol: string };
const TRIGRAM_BY_BITS: Record<string, TrigramInfo> = {
  "111": { han: "乾", hangeul: "건", symbol: "☰" },
  "110": { han: "兌", hangeul: "태", symbol: "☱" },
  "101": { han: "離", hangeul: "리", symbol: "☲" },
  "100": { han: "震", hangeul: "진", symbol: "☳" },
  "011": { han: "巽", hangeul: "손", symbol: "☴" },
  "010": { han: "坎", hangeul: "감", symbol: "☵" },
  "001": { han: "艮", hangeul: "간", symbol: "☶" },
  "000": { han: "坤", hangeul: "곤", symbol: "☷" }
};

const TRIGRAM_MEANING = {
  "乾": { ko: "하늘, 창조, 건(健)", en: "Heaven, creativity, vigor" },
  "坤": { ko: "땅, 포용, 순(順)", en: "Earth, receptivity, yielding" },
  "坎": { ko: "물, 험난, 감(陷)", en: "Water, danger, depth" },
  "離": { ko: "불, 밝음, 붙음", en: "Fire, clarity, adherence" },
  "震": { ko: "우레, 동함, 진동", en: "Thunder, arousal, shock" },
  "巽": { ko: "바람, 스밈, 순응", en: "Wind, penetration, compliance" },
  "艮": { ko: "산, 멈춤, 그침", en: "Mountain, stillness, stopping" },
  "兌": { ko: "못, 기쁨, 교감", en: "Lake, joy, exchange" }
} as const;

function normalizeKey(s: string) {
  return (s || "")
    .replace(/[\s–—\-]/g, "") // remove spaces/dashes
    .replace(/為/g, "-")       // tolerate "乾為天" style
    .trim();
}
function makePair(a: string, b: string) {
  return normalizeKey(`${a}-${b}`);
}

function triKeyFrom3(vals: LineVal[]): string {
  const b0 = isYang(vals[0]) ? 1 : 0;
  const b1 = isYang(vals[1]) ? 1 : 0;
  const b2 = isYang(vals[2]) ? 1 : 0;
  return `${b0}${b1}${b2}`;
}

function getPairFromLines(lines: LineVal[]): { upper: string; lower: string } | null {
  if (!lines || lines.length < 6) return null;
  const lower3 = lines.slice(0, 3);
  const upper3 = lines.slice(3, 6);
  const lowerTri = TRIGRAM_BY_BITS[triKeyFrom3(lower3)];
  const upperTri = TRIGRAM_BY_BITS[triKeyFrom3(upper3)];
  if (!lowerTri || !upperTri) return null;
  return { upper: upperTri.han, lower: lowerTri.han };
}

function lookup(lines: LineVal[]) {
  const pair = getPairFromLines(lines);
  if (!pair) return null;

  const want = makePair(pair.upper, pair.lower);
  const wantRev = makePair(pair.lower, pair.upper);

  // exact/normalized key
  let found = DATA.find(d => normalizeKey(d.key) === want);
  if (found) return found;

  // reverse order fallback
  found = DATA.find(d => normalizeKey(d.key) === wantRev);
  if (found) return found;

  // keys like "乾坤" (no separator)
  found = DATA.find(d => {
    const k = normalizeKey(d.key);
    return k === pair.upper + pair.lower || k === pair.lower + pair.upper;
  });
  return found ?? null;
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-xs">
      {children}
    </span>
  );
}

function CoinFace({ face, animate }: { face: Coin; animate?: boolean }) {
  return (
    <div className={`w-6 h-6 rounded-full grid place-items-center border border-slate-700 bg-slate-900 ${animate ? "coin-spin" : ""}`}>
      <span className="text-xs font-semibold">{face}</span>
    </div>
  );
}

function LineGlyph({ v, highlight }: { v: LineVal | null; highlight?: boolean }) {
  if (v === null) {
    return (
      <div className="flex items-center gap-2 opacity-30">
        <div className="font-mono">* * * *</div>
        <div className="text-xs">&nbsp;</div>
      </div>
    );
  }
  const isY = v === 7 || v === 9;
  const isC = v === 6 || v === 9;
  return (
    <div className={`flex items-center gap-2 ${highlight ? "text-emerald-400" : ""}`}>
      <div className="font-mono text-lg">
        {isY ? "━━━" : "━ ━"}
        {isC ? (isY ? " ✕" : " ○") : ""}
      </div>
      <div className="opacity-70 text-xs">{v}</div>
    </div>
  );
}

function SectionCard({ title, right, children }:{ title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold">{title}</h2>
        {right}
      </div>
      {children}
    </div>
  );
}

const TrigramMeaningBox = ({ upperHan, lowerHan, lang }:{ upperHan:string; lowerHan:string; lang:"ko"|"en" }) => {
  const upper = TRIGRAM_MEANING[upperHan as keyof typeof TRIGRAM_MEANING];
  const lower = TRIGRAM_MEANING[lowerHan as keyof typeof TRIGRAM_MEANING];
  if (!upper || !lower) return null;
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3">
      <div className="text-xs opacity-80 mb-2">{lang==="ko" ? "팔괘 의미" : "Trigram meanings"}</div>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-2">
          <div className="font-semibold mb-1">{upperHan} {lang==="ko" ? "(상괘)" : "(Upper)"} </div>
          <div className="opacity-90">{lang==="ko" ? upper.ko : upper.en}</div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-2">
          <div className="font-semibold mb-1">{lowerHan} {lang==="ko" ? "(하괘)" : "(Lower)"} </div>
          <div className="opacity-90">{lang==="ko" ? lower.ko : lower.en}</div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [lines, setLines] = useState<LineVal[]>([]);
  const [tossHistory, setTossHistory] = useState<TossRecord[]>([]);
  const [isFlipping, setIsFlipping] = useState(false);
  const [lang, setLang] = useState<"ko" | "en">("ko");

  useEffect(() => {
    const saved = localStorage.getItem("hexa-lang") as "ko" | "en" | null;
    if (saved) setLang(saved);
  }, []);
  useEffect(() => {
    localStorage.setItem("hexa-lang", lang);
  }, [lang]);

  const canToss = lines.length < 6;

  const changedLines = useMemo<LineVal[] | null>(() => {
    if (lines.length !== 6) return null;
    return lines.map(toChanged) as LineVal[];
  }, [lines]);

  const pairMain = useMemo(() => getPairFromLines(lines), [lines]);
  const hexMain = useMemo(() => lookup(lines), [lines]);
  const hexChanged = useMemo(() => (changedLines ? lookup(changedLines) : null), [changedLines]);
  const pairChanged = useMemo(() => (changedLines ? getPairFromLines(changedLines) : null), [changedLines]);

  const changingIdx = useMemo(() => {
    if (lines.length !== 6) return [];
    return lines.map((v, i) => (isChanging(v) ? i : -1)).filter((i) => i >= 0);
  }, [lines]);

  async function tossOnce() {
    if (!canToss) return;
    setIsFlipping(true);
    await new Promise(res => setTimeout(res, 380));
    const coins: Coin[] = [0, 1, 2].map(() => (Math.random() < 0.5 ? "H" : "T"));
    const sum = coins.reduce((a, c) => a + (c === "H" ? 3 : 2), 0);
    const line = (sum === 6 ? 6 : sum === 7 ? 7 : sum === 8 ? 8 : 9) as LineVal;
    setLines((prev) => [...prev, line]);
    setTossHistory((prev) => [...prev, { coins, sum, line }]);
    setIsFlipping(false);
  }

  function reset() {
    setLines([]);
    setTossHistory([]);
  }

  const progress = Math.floor((lines.length / 6) * 100);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 to-black text-slate-100 p-4 md:p-8">
      <style>{`
        @keyframes spin { 0% { transform: rotateY(0deg); } 100% { transform: rotateY(720deg);} }
        .coin-spin { animation: spin 0.38s ease-in-out; }
      `}</style>

      <div className="max-w-7xl mx-auto space-y-8">
        <header className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl md:text-2xl font-bold">척전법 주역 점괘 생성기</h1>
            <p className="text-xs opacity-70">{lang==="ko" ? "동전 6번 던져 본괘/변화괘, 팔괘 의미, 효 해석을 확인하세요." : "Toss six coins to see primary/changed hexagrams, trigram meanings, and line readings."}</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setLang("ko")} className={`px-3 py-2 rounded-lg border ${lang==="ko" ? "bg-emerald-600 border-emerald-500" : "bg-slate-800 border-slate-700"}`} aria-pressed={lang==="ko"}>한국어</button>
            <button onClick={() => setLang("en")} className={`px-3 py-2 rounded-lg border ${lang==="en" ? "bg-emerald-600 border-emerald-500" : "bg-slate-800 border-slate-700"}`} aria-pressed={lang==="en"}>English</button>
            <button onClick={reset} className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700" aria-label="초기화">{lang==="ko" ? "초기화" : "Reset"}</button>
          </div>
        </header>

        {/* Toss controls */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={tossOnce} disabled={!canToss} className="px-4 py-2 rounded-lg bg-indigo-600 disabled:opacity-50">
                {lang === "ko" ? "동전 던지기" : "Toss"} {lines.length}/6
              </button>
              <div className="flex items-center gap-2">
                {[0,1,2].map(i => <div key={i} className={`w-6 h-6 rounded-full grid place-items-center border border-slate-700 bg-slate-900 ${isFlipping ? "coin-spin" : ""}`}><span className="text-xs font-semibold">{tossHistory.at(-1)?.coins[i] ?? "H"}</span></div>)}
              </div>
            </div>
            <div className="text-xs opacity-80">{lang==="ko" ? "완료율" : "Progress"}: {progress}%</div>
          </div>
          <div className="mt-3 h-2 bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-600" style={{width: `${progress}%`}}/>
          </div>
        </div>

        {/* Main layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Primary */}
          <SectionCard
            title={lang==="ko" ? "본괘" : "Primary"}
            right={hexMain && (<Badge>No.{hexMain.no} {hexMain.nameHan} / {lang==="ko" ? hexMain.nameKo_long : hexMain.key}</Badge>)}
          >
            <HexagramPanel
              lines={lines}
              tossHistory={tossHistory}
              hex={hexMain}
              pair={pairMain}
              lang={lang}
              changingIdx={changingIdx}
            />
          </SectionCard>

          {/* Right: Changed */}
          <SectionCard
            title={lang==="ko" ? "변화괘" : "Changed"}
            right={hexChanged && (<Badge>No.{hexChanged.no} {hexChanged.nameHan} / {lang==="ko" ? hexChanged.nameKo_long : hexChanged.key}</Badge>)}
          >
            <HexagramPanel
              lines={changedLines ?? []}
              tossHistory={[]}
              hex={hexChanged}
              pair={pairChanged}
              lang={lang}
              changingIdx={[]}
            />
          </SectionCard>

          {/* Sidebar summary */}
          <div className="lg:col-span-1 space-y-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4 sticky top-6">
              <h3 className="font-semibold mb-2">{lang==="ko" ? "요약" : "Summary"}</h3>
              {hexMain ? (
                <>
                  <div className="text-sm">
                    <div className="opacity-80">{lang==="ko" ? "본괘" : "Primary"}</div>
                    <div className="font-medium">No.{hexMain.no} {hexMain.nameHan} / {lang==="ko" ? hexMain.nameKo_long : hexMain.key}</div>
                    <div className="text-xs opacity-90 mt-1">{lang==="ko" ? (hexMain.summary_ko ?? hexMain.theme_ko) : (hexMain.summary_en ?? hexMain.theme_en)}</div>
                  </div>
                  <hr className="my-3 border-slate-800" />
                  {hexChanged ? (
                    <div className="text-sm">
                      <div className="opacity-80">{lang==="ko" ? "변화괘" : "Changed"}</div>
                      <div className="font-medium">No.{hexChanged.no} {hexChanged.nameHan} / {lang==="ko" ? hexChanged.nameKo_long : hexChanged.key}</div>
                      <div className="text-xs opacity-90 mt-1">{lang==="ko" ? (hexChanged.summary_ko ?? hexChanged.theme_ko) : (hexChanged.summary_en ?? hexChanged.theme_en)}</div>
                    </div>
                  ) : (
                    <div className="text-xs opacity-70">{lang==="ko" ? "동전을 더 던지면 변화괘가 계산됩니다." : "Toss more to compute the changed hexagram."}</div>
                  )}
                </>
              ) : (
                <div className="text-xs opacity-70">{lang==="ko" ? "효를 모두 얻으면 요약이 표시됩니다." : "Summary appears after all six lines."}</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function HexagramPanel({
  lines, tossHistory, hex, pair, lang, changingIdx
}:{
  lines: LineVal[];
  tossHistory: TossRecord[];
  hex: Hexa | null;
  pair: { upper: string; lower: string } | null;
  lang: "ko"|"en";
  changingIdx: number[];
}) {
  const [tab, setTab] = useState<"overview"|"lines">("overview");
  const has6 = lines.length === 6;

  return (
    <div className="space-y-3">
      <div className="grid grid-rows-6 gap-1 border border-slate-800 rounded-xl p-3 bg-slate-950/40">
        {[...Array(6)].map((_, idx) => {
          const i = 5 - idx;
          const v = typeof lines[i] === "number" ? (lines[i] as LineVal) : null;
          const h = v !== null && changingIdx.includes(i);
          return (
            <div key={idx} className="flex justify-between items-center">
              <LineGlyph v={v} highlight={h} />
              <div className="flex items-center gap-1">
                {tossHistory[i] ? (
                  <div className="flex items-center gap-1">
                    {tossHistory[i].coins.map((c, ci) => <Badge key={ci}>{c}</Badge>)}
                  </div>
                ) : <span className="text-xs opacity-50">&nbsp;</span>}
              </div>
            </div>
          );
        })}
      </div>

      {has6 && pair && (
        <TrigramMeaningBox upperHan={pair.upper} lowerHan={pair.lower} lang={lang} />
      )}

      <div className="flex items-center gap-2">
        <button onClick={() => setTab("overview")} className={`px-3 py-1.5 rounded-lg border ${tab==="overview" ? "bg-slate-800 border-slate-700" : "border-transparent hover:border-slate-700"}`}>
          {lang==="ko" ? "개요" : "Overview"}
        </button>
        <button onClick={() => setTab("lines")} className={`px-3 py-1.5 rounded-lg border ${tab==="lines" ? "bg-slate-800 border-slate-700" : "border-transparent hover:border-slate-700"}`}>
          {lang==="ko" ? "효 해석" : "Line readings"}
        </button>
      </div>

      {tab === "overview" ? (
        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3">
          {hex ? (
            <>
              <div className="text-sm font-medium">
                <span className="mr-2">No.{hex.no}</span>
                {hex.nameHan}
                <span className="opacity-80"> / {lang==="ko" ? hex.nameKo_long : hex.key}</span>
              </div>
              <div className="text-xs mt-1 opacity-90">{lang==="ko" ? (hex.summary_ko ?? hex.image_ko) : (hex.summary_en ?? hex.image_en)}</div>
              <div className="text-xs mt-1 opacity-90">{lang==="ko" ? hex.judgment_ko : hex.judgment_en}</div>
            </>
          ) : has6 && pair ? (
            <div className="text-xs opacity-80">
              {lang==="ko" ? (
                <>데이터 키와 매칭되지 않았습니다. (상괘 {pair.upper} / 하괘 {pair.lower})</>
              ) : (
                <>Hexagram not found by key. (Upper {pair.upper} / Lower {pair.lower})</>
              )}
            </div>
          ) : (
            <div className="text-xs opacity-70">{lang==="ko" ? "효를 더 얻으면 내용이 채워집니다." : "Finish all lines to see details."}</div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3">
          {hex ? (
            <ul className="space-y-1 text-sm">
              {(lang==="ko" ? hex.yao_ko : hex.yao_en).map((t, i) => {
                const labelKO = ["초효","이효","삼효","사효","오효","상효"][i];
                const labelEN = ["Line 1","Line 2","Line 3","Line 4","Line 5","Line 6"][i];
                const isChange = changingIdx.includes(i);
                return (
                  <li key={i} className={`rounded-lg px-3 py-2 border ${isChange ? "border-emerald-600 bg-emerald-600/10" : "border-slate-800 bg-slate-900/30"}`}>
                    <span className="font-medium mr-2">{lang==="ko" ? labelKO : labelEN}</span>
                    <span className="opacity-90">{t}</span>
                  </li>
                );
              })}
            </ul>
          ) : has6 ? (
            <div className="text-xs opacity-80">{lang==="ko" ? "효 해석 데이터를 찾을 수 없습니다." : "No line readings for this key."}</div>
          ) : (
            <div className="text-xs opacity-70">{lang==="ko" ? "효를 더 얻으면 효 해석이 표시됩니다." : "Finish all lines to see line readings."}</div>
          )}
        </div>
      )}
    </div>
  );
}
