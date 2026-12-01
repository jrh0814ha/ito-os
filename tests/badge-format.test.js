import test from "node:test";
import assert from "node:assert/strict";
import { formatBadgeCount } from "../js/lib/badge-format.js";

test("顯示一般數字", () => {
  assert.equal(formatBadgeCount(3), "3");
  assert.equal(formatBadgeCount(99), "99");
});

test("超過 99 顯示 99+", () => {
  assert.equal(formatBadgeCount(100), "99+");
  assert.equal(formatBadgeCount(5000), "99+");
});

test("零、負數、非數字回傳空字串", () => {
  assert.equal(formatBadgeCount(0), "");
  assert.equal(formatBadgeCount(-4), "");
  assert.equal(formatBadgeCount(NaN), "");
  assert.equal(formatBadgeCount(undefined), "");
});

test("數字字串與小數會被整理", () => {
  assert.equal(formatBadgeCount("7"), "7");
  assert.equal(formatBadgeCount(2.9), "2");
});
