export const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const pad = n => String(n).padStart(2, "0");

export function refreshIcons() {
  window.lucide?.createIcons({ attrs: { "stroke-width": 1.6, "stroke-linecap": "round", "stroke-linejoin": "round" } });
}

export function toneOf(name) {
  let h = 0;
  for (const ch of String(name || "?")) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return h % 6;
}

export function dateKey(raw) {
  const d = parseDate(raw);
  return d ? d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) : "";
}

export const initialOf = name => String(name || "?").trim().slice(0, 1) || "?";

export function avatar(name, cls = "") {
  return '<span class="ap-avatar ' + cls + '" data-tone="' + toneOf(name) + '">' + esc(initialOf(name)) + "</span>";
}

const WEEK = ["週日", "週一", "週二", "週三", "週四", "週五", "週六"];

export function parseDate(raw) {
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function timeText(raw) {
  const d = parseDate(raw);
  return d ? pad(d.getHours()) + ":" + pad(d.getMinutes()) : "";
}

export function relTime(raw, now = new Date()) {
  const d = parseDate(raw);
  if (!d) return "";
  const day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate());
  const diff = Math.round((day(now) - day(d)) / 86400000);
  if (diff === 0) return timeText(raw);
  if (diff === 1) return "昨天";
  if (diff > 1 && diff < 7) return WEEK[d.getDay()];
  return (d.getMonth() + 1) + "/" + d.getDate();
}

export function mountTabs(win, tabs, onChange, activeKey = tabs[0].key) {
  const nav = document.createElement("nav");
  nav.className = "ap-tabs app-chrome";
  nav.innerHTML = tabs
    .map(t => '<button type="button" data-ap-tab="' + t.key + '" aria-pressed="' + (t.key === activeKey) + '"><i data-lucide="' + t.icon + '"></i><span>' + esc(t.label) + "</span></button>")
    .join("");
  nav.addEventListener("click", e => {
    const b = e.target.closest("[data-ap-tab]");
    if (!b) return;
    for (const x of nav.querySelectorAll("[data-ap-tab]")) x.setAttribute("aria-pressed", String(x === b));
    onChange(b.dataset.apTab);
  });
  win.append(nav);
  refreshIcons();
  return nav;
}

export function clearChrome() {
  document.getElementById("appWindow")?.querySelectorAll(".app-chrome,.ph-chrome").forEach(el => el.remove());
}

export function hero({ eyebrow = "", title = "", stats = [], note = "", big = null } = {}) {
  return '<header class="ap-hero">' + heroHead({ eyebrow, title }, true) + heroBody({ stats, note, big }) + "</header>";
}

export function heroHead({ eyebrow = "", title = "" } = {}, open = false) {
  return (open ? "" : '<header class="ap-hero head">') + '<div class="ap-headline"><div class="ap-eyebrow">' + esc(eyebrow) + "</div><h2>" + esc(title) + "</h2></div>" + (open ? "" : "</header>");
}

export function heroBody({ stats = [], note = "", big = null } = {}) {
  const statHtml = stats.length
    ? '<div class="ap-stats">' + stats.map(s => {
        const v = String(s.value);
        return '<div class="ap-stat"><b' + (v.length > 5 ? ' class="sm"' : "") + ">" + esc(v) + "</b><small>" + esc(s.label) + "</small></div>";
      }).join("") + "</div>"
    : "";
  return (big ? '<div class="ap-big"><b>' + esc(big.main) + "</b><span>" + big.side + "</span></div>" : "") + statHtml + (note ? '<p class="ap-note">' + esc(note) + "</p>" : "");
}
