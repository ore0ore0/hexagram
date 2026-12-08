import { useEffect, useRef, useState } from "react";
import {
  albumDays,
  changedLine,
  dailyCard,
  dailyPrefix,
  dailyTosses,
  dayDate,
  faces,
  figureFor,
  freeToss,
  initialLanguage,
  isChanging,
  isYang,
  lineValue,
  localDay,
  previousDay,
  readingFor,
  saveDaily,
  type Lang,
  type Line,
  type Reaction,
} from "./casting";

type Mode = "daily" | "free" | "album";
const reactionNames = {
  fit: { en: "It fit", ko: "잘 맞았어요" },
  thinking: { en: "Still thinking", ko: "생각 중이에요" },
  missed: { en: "Missed the mark", ko: "빗나갔어요" },
};
const formatDay = (day: string, lang: Lang) =>
  new Intl.DateTimeFormat(lang === "ko" ? "ko-KR" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(dayDate(day));

function Lines({ values, lang }: { values: Line[]; lang: Lang }) {
  const ko = lang === "ko";
  return (
    <ol
      className="hex-lines"
      reversed
      aria-label={ko ? "위에서 아래로 본 효" : "Lines shown from top to bottom"}
    >
      {[5, 4, 3, 2, 1, 0].map((i) => {
        const v = values[i];
        return (
          <li
            key={i}
            data-empty={!v}
            data-split={v && !isYang(v)}
            data-moving={v && isChanging(v)}
          >
            <span className="line-index">{i + 1}</span>
            <span className="line-bars" aria-hidden="true">
              <i />
              <i />
            </span>
            <span className="line-number">
              {v ? String(v) + (isChanging(v) ? " ✧" : "") : "·"}
            </span>
            <span className="sr-only">
              {v
                ? (isYang(v) ? (ko ? "양효" : "yang") : ko ? "음효" : "yin") +
                  (isChanging(v) ? (ko ? " 변효" : " changing") : "")
                : ko
                  ? "아직 던지지 않음"
                  : "uncast"}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
function Coins({
  mask,
  roll,
  lang,
}: {
  mask: number | undefined;
  roll: number;
  lang: Lang;
}) {
  const ko = lang === "ko",
    toss = mask === undefined ? null : faces(mask);
  const name = (head: boolean) =>
    head ? (ko ? "앞면" : "Heads") : ko ? "뒷면" : "Tails";
  return (
    <div
      className="coins"
      role="img"
      aria-label={
        toss
          ? toss.map(name).join(" · ")
          : ko
            ? "점괘를 위한 동전 세 닢"
            : "Three casting coins"
      }
    >
      {[0, 1, 2].map((i) => (
        <div
          className={
            "coin" +
            (toss && !toss[i] ? " tails" : "") +
            (roll ? " just-tossed" : "")
          }
          key={i + "-" + roll}
          aria-hidden="true"
        >
          <span>{toss ? (toss[i] ? "三" : "二") : "易"}</span>
          <i />
          <small>{toss ? name(toss[i]) : ko ? "주역" : "YI JING"}</small>
        </div>
      ))}
    </div>
  );
}
function FigureDetails({
  lines,
  lang,
  changed = false,
}: {
  lines: Line[];
  lang: Lang;
  changed?: boolean;
}) {
  const ko = lang === "ko",
    { figure, upper, lower } = figureFor(lines);
  return (
    <details className="reading-detail">
      <summary>
        {changed
          ? ko
            ? "변화괘"
            : "Resulting figure"
          : ko
            ? "본괘와 여섯 효"
            : "Primary figure and all six lines"}
        <span>
          {figure.nameHan} · {figure.no}
        </span>
      </summary>
      <div className="detail-body">
        <h3>{ko ? figure.nameKo_long : figure.titleEn}</h3>
        <Lines values={lines} lang={lang} />
        <p>
          {ko ? figure.image_ko : figure.image_en}{" "}
          {ko ? figure.judgment_ko : figure.judgment_en}
        </p>
        <dl className="trigrams">
          <div>
            <dt>{ko ? "상괘" : "Upper trigram"}</dt>
            <dd>
              {upper.han} · {upper[lang]}
            </dd>
          </div>
          <div>
            <dt>{ko ? "하괘" : "Lower trigram"}</dt>
            <dd>
              {lower.han} · {lower[lang]}
            </dd>
          </div>
        </dl>
        <ol className="line-readings">
          {(ko ? figure.yao_ko : figure.yao_en).map((text, i) => (
            <li key={i} data-moving={isChanging(lines[i])}>
              <b>
                {ko ? i + 1 + "효" : "Line " + (i + 1)}
                {isChanging(lines[i]) && (ko ? " · 변효" : " · Changing")}
              </b>
              {text}
            </li>
          ))}
        </ol>
      </div>
    </details>
  );
}
function Reading({
  masks,
  lang,
  headingRef,
}: {
  masks: number[];
  lang: Lang;
  headingRef: React.Ref<HTMLHeadingElement>;
}) {
  const ko = lang === "ko",
    { main, lines, focus, moving } = readingFor(masks),
    figure = main.figure;
  return (
    <article className="reading" aria-label={ko ? "점괘 풀이" : "Your reading"}>
      <div className="oracle-face">
        <div className="figure-id">
          <span>{figure.nameHan}</span>
          <small>{ko ? "제" + figure.no + "괘" : "Figure " + figure.no}</small>
        </div>
        <div>
          <h2 tabIndex={-1} ref={headingRef}>
            {ko ? figure.nameKo_long : figure.titleEn}
          </h2>
          <p className="saying">
            {(ko ? figure.yao_ko : figure.yao_en)[focus]}
          </p>
          <small>
            {moving.length
              ? ko
                ? "변효에서 고른 한마디"
                : "From a changing line"
              : ko
                ? "오늘 되새길 한 효"
                : "A line to consider"}{" "}
            · {ko ? focus + 1 + "효" : "Line " + (focus + 1)}
          </small>
        </div>
      </div>
      <FigureDetails lines={lines} lang={lang} />
      {moving.length ? (
        <FigureDetails lines={lines.map(changedLine)} lang={lang} changed />
      ) : (
        <p className="steady">
          {ko
            ? "변효가 없어 본괘가 그대로 이어져요."
            : "No lines change in this cast. The primary figure holds."}
        </p>
      )}
      <details className="reading-detail">
        <summary>
          {ko ? "동전 기록" : "Toss history"}
          <span>{ko ? "아래에서 위로" : "Bottom to top"}</span>
        </summary>
        <ol className="toss-log">
          {masks.map((m, i) => (
            <li key={i}>
              <span>{ko ? i + 1 + "효" : "Line " + (i + 1)}</span>
              <span>
                {faces(m)
                  .map((h) => (h ? (ko ? "앞" : "H") : ko ? "뒤" : "T"))
                  .join(" · ")}
              </span>
              <b>{lineValue(m)}</b>
            </li>
          ))}
        </ol>
      </details>
    </article>
  );
}

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLanguage),
    [mode, setMode] = useState<Mode>("daily");
  const [day, setDay] = useState(() => localDay()),
    [selected, setSelected] = useState<string | null>(null);
  const [free, setFree] = useState<number[]>([]),
    [roll, setRoll] = useState(0),
    [, refresh] = useState(0),
    [durable, setDurable] = useState(true);
  const resultFocus = useRef(false),
    heading = useRef<HTMLHeadingElement>(null);
  const ko = lang === "ko",
    days = albumDays(),
    current = dailyCard(day),
    albumDay = selected && days.includes(selected) ? selected : days[0];
  const shownDay = mode === "album" ? albumDay : day;
  const masks =
    mode === "free"
      ? free
      : mode === "album"
        ? albumDay
          ? dailyTosses(albumDay)
          : []
        : dailyTosses(day).slice(0, current.count);
  const complete = masks.length === 6,
    yesterday = previousDay(day),
    past = dailyCard(yesterday);
  const distinct = new Set(
    days.map((d) => readingFor(dailyTosses(d)).main.figure.no),
  ).size;
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = ko
      ? "헥사그램 · 오늘의 점괘"
      : "Hexagram · The Daily Reading";
    try {
      localStorage.setItem("hexa-lang", lang);
    } catch {
      /* Language still works in this tab. */
    }
  }, [lang]);
  useEffect(() => {
    let timer: number;
    function clock() {
      const now = new Date();
      setDay(localDay(now));
      const midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);
      clearTimeout(timer);
      timer = window.setTimeout(clock, midnight.getTime() - now.getTime());
    }
    function sync(e: StorageEvent) {
      if (!e.key || e.key.startsWith(dailyPrefix)) refresh((n) => n + 1);
      if (e.key === "hexa-lang" && (e.newValue === "ko" || e.newValue === "en"))
        setLang(e.newValue);
      clock();
    }
    clock();
    window.addEventListener("storage", sync);
    window.addEventListener("focus", clock);
    document.addEventListener("visibilitychange", clock);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", clock);
      document.removeEventListener("visibilitychange", clock);
    };
  }, []);
  useEffect(() => {
    if (resultFocus.current && complete) {
      heading.current?.focus();
      resultFocus.current = false;
    }
  }, [complete, mode]);
  function write(date: string, count: number, reaction?: Reaction) {
    setDurable(saveDaily(date, count, reaction));
    refresh((n) => n + 1);
  }
  function cast(all: boolean) {
    let count = masks.length;
    if (mode === "daily") {
      const now = localDay();
      setDay(now);
      count = dailyCard(now).count;
      if (count === 6) return;
      write(now, all ? 6 : count + 1);
    } else if (mode === "free") {
      if (count === 6) return;
      const more = Array.from({ length: all ? 6 - count : 1 }, freeToss);
      setFree((prev) => [...prev, ...more].slice(0, 6));
    } else return;
    resultFocus.current = all || count === 5;
    setRoll((x) => x + 1);
  }
  function switchMode(next: Mode) {
    setMode(next);
    setRoll(0);
    resultFocus.current = false;
  }
  function newFree() {
    setFree([]);
    setRoll(0);
    setMode("free");
  }
  function openDay(date: string) {
    setSelected(date);
    switchMode("album");
  }
  function reflection(date: string) {
    const card = dailyCard(date);
    return (
      <div className="reflection">
        <strong>
          {ko
            ? "하루를 돌아보니 어땠나요?"
            : "Looking back, did it fit your day?"}
        </strong>
        <div
          className="reaction-buttons"
          role="group"
          aria-label={ko ? "내 감상" : "Your reflection"}
        >
          {(Object.keys(reactionNames) as Reaction[]).map((key) => (
            <button
              key={key}
              aria-pressed={card.reaction === key}
              onClick={() => write(date, 6, key)}
            >
              {reactionNames[key][lang]}
            </button>
          ))}
        </div>
      </div>
    );
  }
  const title =
    mode === "daily"
      ? ko
        ? "오늘의 점괘"
        : "The daily reading"
      : mode === "free"
        ? ko
          ? "자유 점괘"
          : "The free cast"
        : ko
          ? "나의 점괘첩"
          : "Your reading album";
  return (
    <main className="oracle-shell">
      <header className="mast">
        <div className="brand">
          <i className="brand-seal" aria-hidden="true">
            易
          </i>
          <span>{ko ? "헥사그램" : "Hexagram"}</span>
        </div>
        <div className="languages" aria-label={ko ? "언어" : "Language"}>
          <button lang="ko" aria-pressed={ko} onClick={() => setLang("ko")}>
            한국어
          </button>
          <button lang="en" aria-pressed={!ko} onClick={() => setLang("en")}>
            English
          </button>
        </div>
      </header>
      <nav
        className="table-nav"
        aria-label={ko ? "점괘 메뉴" : "Reading tables"}
      >
        {(["daily", "free", "album"] as Mode[]).map((m, i) => (
          <button
            key={m}
            aria-pressed={m === mode}
            onClick={() => switchMode(m)}
          >
            {
              (ko
                ? ["오늘의 점괘", "자유 점괘", "점괘첩"]
                : ["Daily table", "Free cast", "My album"])[i]
            }
          </button>
        ))}
      </nav>
      <div className="page-heading">
        <div>
          <p className="eyebrow">
            {mode === "free"
              ? ko
                ? "동전 세 닢 · 여섯 효"
                : "Three coins · six lines"
              : mode === "album"
                ? ko
                  ? "이 기기에 모은 기록"
                  : "Collected on this device"
                : formatDay(day, lang)}
          </p>
          <h1>{title}</h1>
        </div>
        {mode !== "free" && (
          <span className="collection-count">
            {ko ? "수집한 괘" : "Figures collected"} <b>{distinct} / 64</b>
          </span>
        )}
      </div>
      {mode === "album" &&
        (days.length ? (
          <div
            className="album-list"
            aria-label={ko ? "저장된 점괘" : "Saved readings"}
          >
            {days.map((d) => {
              const f = readingFor(dailyTosses(d)).main.figure;
              return (
                <button
                  key={d}
                  aria-pressed={d === albumDay}
                  onClick={() => setSelected(d)}
                >
                  <span>{formatDay(d, lang)}</span>
                  <b>
                    {f.nameHan} · {ko ? f.nameKo_long : f.titleEn}
                  </b>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="empty-album">
            <h2>
              {ko ? "첫 장이 비어 있어요." : "Your first page is waiting."}
            </h2>
            <p>
              {ko
                ? "오늘의 점괘를 완성하면 이곳에 기록돼요."
                : "Finish a daily reading and it will appear here."}
            </p>
            <button className="primary" onClick={() => switchMode("daily")}>
              {ko ? "오늘의 점괘 열기" : "Open the daily table"}
            </button>
          </div>
        ))}
      {mode !== "album" && !complete && (
        <section className="casting-table">
          <div className="cast-left">
            <p className="eyebrow">{ko ? "척전법" : "Three-coin oracle"}</p>
            <h2>
              {ko
                ? "마음에 질문을 하나 떠올려 보세요."
                : "Bring one question to the table."}
            </h2>
            <p>
              {mode === "daily"
                ? ko
                  ? "오늘은 누구나 같은 괘를 받아요. 자정이 지나면 새로운 괘가 펼쳐져요."
                  : "Everyone shares today’s six tosses. A new reading arrives tomorrow."
                : ko
                  ? "동전 세 닢을 여섯 번 던져 나만의 괘를 만들어요."
                  : "Toss three fresh coins for each of the six lines."}
            </p>
            <Coins mask={masks.at(-1)} roll={roll} lang={lang} />
            <div className="cast-actions">
              <button className="primary" onClick={() => cast(false)}>
                {ko ? "동전 세 닢 던지기" : "Toss three coins"}
              </button>
              <button className="secondary" onClick={() => cast(true)}>
                {ko ? "한 번에 펼치기" : "Finish this cast"}
              </button>
            </div>
          </div>
          <aside className="cast-diagram">
            <div className="diagram-label">
              <b>{ko ? "괘가 그려지는 중" : "Your figure"}</b>
              <span role="status">{masks.length} / 6</span>
            </div>
            <Lines values={masks.map(lineValue)} lang={lang} />
            <small>
              {ko
                ? "초효부터 위로 쌓아 올려요."
                : "The first line starts at the bottom."}
            </small>
          </aside>
        </section>
      )}
      {complete && (
        <>
          <Reading masks={masks} lang={lang} headingRef={heading} />
          <div className="return-strip">
            {mode === "daily" ? (
              <>
                <p>
                  {ko
                    ? "오늘의 괘를 점괘첩에 담았어요. 내일 다시 열어 오늘과 얼마나 맞았는지 돌아보세요."
                    : "Today’s reading is in your album. Come back tomorrow to see how it fits in hindsight."}
                </p>
                <button className="secondary" onClick={() => openDay(day)}>
                  {ko ? "점괘첩에서 보기" : "View in my album"}
                </button>
              </>
            ) : mode === "free" ? (
              <button className="primary" onClick={newFree}>
                {ko ? "새로 던지기" : "Start a new cast"}
              </button>
            ) : (
              shownDay && reflection(shownDay)
            )}
          </div>
        </>
      )}
      {mode === "free" && !complete && free.length > 0 && (
        <button className="text-button" onClick={newFree}>
          {ko ? "처음부터 다시 던지기" : "Start this cast over"}
        </button>
      )}
      {mode === "daily" && past.count === 6 && (
        <section className="yesterday">
          <p className="eyebrow">
            {ko ? "어제의 점괘" : "Yesterday’s reading"}
          </p>
          <button className="text-button" onClick={() => openDay(yesterday)}>
            {formatDay(yesterday, lang)} · {ko ? "다시 읽기" : "Read it again"}
          </button>
          {reflection(yesterday)}
        </section>
      )}
      {!durable && (
        <p role="status" className="storage-note">
          {ko
            ? "기기에 저장할 수 없어 이 탭에서만 기록이 유지돼요."
            : "Device storage is unavailable. This album lasts for this tab."}
        </p>
      )}
      <footer>
        <details>
          <summary>
            {ko ? "동전과 풀이에 관하여" : "About the coins and readings"}
          </summary>
          <p>
            {ko
              ? "앞면은 3, 뒷면은 2로 세요. 합이 6이나 9면 음양이 바뀌는 변효예요. 여섯 효를 아래에서 위로 읽어요. 오늘의 점괘는 기기의 현지 자정에 바뀌어요."
              : "Heads count as three, tails as two. A total of six or nine changes polarity. Read the six lines from bottom to top. The daily table changes at local midnight."}
          </p>
          <p>
            {ko
              ? "효 풀이는 주역 원문과 제임스 레그의 1882년 영역본을 바탕으로 현대의 독자를 위해 새로 쓴 글이에요."
              : "The line readings are contemporary reflections on the Zhouyi and James Legge’s 1882 edition."}{" "}
            <a href="https://zh.wikisource.org/wiki/周易">周易</a> ·{" "}
            <a href="https://en.wikisource.org/wiki/Sacred_Books_of_the_East/Volume_16">
              Legge
            </a>
          </p>
        </details>
      </footer>
    </main>
  );
}
