import test from "node:test";
import assert from "node:assert/strict";
import { dayLabel, groupPhotosByDay } from "../js/lib/photo-groups.js";

const now = new Date(2026, 11, 1, 14, 30);

test("今天與昨天", () => {
  assert.equal(dayLabel(new Date(2026, 11, 1, 8, 0), now), "今天");
  assert.equal(dayLabel(new Date(2026, 10, 30, 23, 59), now), "昨天");
});

test("同年顯示月日與星期", () => {
  assert.equal(dayLabel(new Date(2026, 10, 29, 12, 0), now), "11月29日 週日");
  assert.equal(dayLabel(new Date(2026, 10, 23, 12, 0), now), "11月23日 週一");
});

test("跨年加上年份", () => {
  assert.equal(dayLabel(new Date(2025, 11, 31, 12, 0), now), "2025年12月31日 週三");
});

test("依日期分組且新到舊", () => {
  const rows = [
    { id: "a", taken_at: new Date(2026, 10, 30, 9, 0).toISOString() },
    { id: "b", taken_at: new Date(2026, 11, 1, 8, 0).toISOString() },
    { id: "c", taken_at: new Date(2026, 11, 1, 12, 0).toISOString() },
    { id: "d", taken_at: new Date(2026, 10, 29, 20, 0).toISOString() },
  ];
  const groups = groupPhotosByDay(rows, now);
  assert.deepEqual(groups.map(g => g.key), ["2026-12-01", "2026-11-30", "2026-11-29"]);
  assert.deepEqual(groups.map(g => g.label), ["今天", "昨天", "11月29日 週日"]);
  assert.deepEqual(groups[0].items.map(r => r.id), ["c", "b"]);
});

test("沒有 taken_at 時用 created_at，兩者都沒有放到最後", () => {
  const rows = [
    { id: "x" },
    { id: "y", created_at: new Date(2026, 11, 1, 10, 0).toISOString() },
    { id: "z", taken_at: new Date(2026, 10, 30, 10, 0).toISOString() },
  ];
  const groups = groupPhotosByDay(rows, now);
  assert.deepEqual(groups.map(g => g.key), ["2026-12-01", "2026-11-30", "unknown"]);
  assert.equal(groups[2].label, "未註明日期");
  assert.deepEqual(groups[2].items.map(r => r.id), ["x"]);
});

test("空陣列回傳空陣列", () => {
  assert.deepEqual(groupPhotosByDay([], now), []);
});
