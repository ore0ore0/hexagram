import test from "node:test";
import assert from "node:assert/strict";
import figures from "../src/data/hexagrams_i18n_public_with_yao_full64.json" with { type: "json" };
import {
  albumDays,
  changedLine,
  dailyCard,
  dailyPrefix,
  dailyTosses,
  figureFor,
  lineValue,
  localDay,
  previousDay,
  readingFor,
  saveDaily,
} from "../src/casting.ts";

test("the bottom-up three-coin method reaches all 64 figures in the documented orientation", () => {
  assert.deepEqual(
    Array.from({ length: 8 }, (_, i) => lineValue(i)),
    [6, 7, 7, 8, 7, 8, 8, 9],
  );
  assert.deepEqual([6, 7, 8, 9].map(changedLine), [7, 7, 8, 8]);
  const found = new Set();
  for (let bits = 0; bits < 64; bits++) {
    const lines = Array.from({ length: 6 }, (_, i) =>
      bits & (1 << i) ? 7 : 8,
    );
    found.add(figureFor(lines).figure.no);
  }
  assert.equal(found.size, 64);
  assert.equal(figureFor([7, 7, 7, 8, 8, 8]).figure.no, 11);
  assert.equal(figureFor([8, 8, 8, 7, 7, 7]).figure.no, 12);
  assert.equal(figureFor([7, 8, 7, 8, 7, 8]).figure.no, 63);
  assert.equal(figureFor([8, 7, 8, 7, 8, 7]).figure.no, 64);
  const change = readingFor([7, 7, 7, 7, 7, 7]);
  assert.deepEqual([change.main.figure.no, change.changed.figure.no], [1, 2]);
  assert.equal(change.moving.length, 6);
  assert.equal(readingFor([1, 1, 1, 1, 1, 1]).moving.length, 0);
  assert.throws(() => figureFor([7]));
});

test("all six readings of every figure have their own English and Korean text", () => {
  for (const field of ["yao_en", "yao_ko"]) {
    const lines = figures.flatMap((f) => f[field]);
    assert.ok(figures.every((f) => f[field].length === 6 && f.titleEn));
    assert.equal(new Set(lines).size, 384);
    if (field === "yao_ko") assert.ok(lines.every((s) => /[가-힣]/u.test(s)));
  }
});

test("the shared deal is reproducible and local dates include leap days and year boundaries", () => {
  const result = dailyTosses("2026-12-07");
  assert.deepEqual(result, [4, 3, 2, 4, 0, 6]);
  assert.deepEqual(dailyTosses("2026-12-07"), result);
  assert.notDeepEqual(dailyTosses("2026-12-08"), result);
  assert.equal(result.length, 6);
  assert.ok(result.every((m) => Number.isInteger(m) && m >= 0 && m < 8));
  assert.equal(previousDay("2024-03-01"), "2024-02-29");
  assert.equal(previousDay("2027-01-01"), "2026-12-31");
  assert.equal(localDay(new Date(2026, 11, 7, 0, 1)), "2026-12-07");
});

test("partial casts, completed casts, independent dates and reflections survive reopening and stale progress writes", () => {
  const data = new Map();
  globalThis.localStorage = {
    get length() {
      return data.size;
    },
    key: (i) => [...data.keys()][i],
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
  const a = "2026-12-07",
    b = "2026-12-08";
  saveDaily(a, 2);
  assert.deepEqual(albumDays(), []);
  assert.equal(dailyCard(a).count, 2);
  saveDaily(a, 6, "fit");
  saveDaily(a, 3);
  assert.deepEqual(dailyCard(a), { count: 6, reaction: "fit" });
  saveDaily(b, 6);
  saveDaily(a, 6, "thinking");
  data.set(dailyPrefix + "2026-02-30", JSON.stringify({ count: 6 }));
  data.set(dailyPrefix + "2026-12-09", "corrupt");
  assert.deepEqual(albumDays(), [b, a]);
  assert.equal(dailyCard(a).reaction, "thinking");
  assert.equal(dailyCard(b).reaction, undefined);
  localStorage.setItem = () => {
    throw new Error("No storage");
  };
  assert.equal(saveDaily("2026-12-10", 6), false);
  assert.ok(albumDays().includes("2026-12-10"));
});
