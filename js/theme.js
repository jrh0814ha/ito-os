import { resolveTheme } from "./lib/theme-logic.js?v=3";

const STORAGE_KEY = "ito-os:theme";
const MODES = ["auto", "light", "dark"];

function readMode() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return MODES.includes(value) ? value : "dark";
  } catch {
    return "dark";
  }
}

function writeMode(mode) {
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch (e) {
    console.warn("theme storage", e);
  }
}

let mode = "dark";
const systemQuery = window.matchMedia("(prefers-color-scheme: dark)");

function apply() {
  document.documentElement.dataset.theme = resolveTheme(mode, systemQuery.matches);
  for (const m of MODES) {
    const button = document.getElementById("theme" + m[0].toUpperCase() + m.slice(1));
    if (button) button.setAttribute("aria-pressed", String(m === mode));
  }
}

export function getThemeMode() {
  return mode;
}

export function setThemeMode(next) {
  mode = MODES.includes(next) ? next : "auto";
  writeMode(mode);
  apply();
}

export function initTheme() {
  mode = readMode();
  apply();
  systemQuery.addEventListener("change", apply);
  for (const m of MODES) {
    const button = document.getElementById("theme" + m[0].toUpperCase() + m.slice(1));
    if (button) button.addEventListener("click", () => setThemeMode(m));
  }
}
