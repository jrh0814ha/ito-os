import test from "node:test";
import assert from "node:assert/strict";
import { resolveTheme } from "../js/lib/theme-logic.js";

test("明確指定時忽略系統設定", () => {
  assert.equal(resolveTheme("dark", false), "dark");
  assert.equal(resolveTheme("light", true), "light");
});

test("自動時跟隨系統", () => {
  assert.equal(resolveTheme("auto", true), "dark");
  assert.equal(resolveTheme("auto", false), "light");
});

test("沒有偏好或值不合法時視為自動", () => {
  assert.equal(resolveTheme(null, true), "dark");
  assert.equal(resolveTheme(undefined, false), "light");
  assert.equal(resolveTheme("garbage", true), "dark");
});
