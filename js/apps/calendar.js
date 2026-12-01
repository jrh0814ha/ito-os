import { hero, esc, pad, parseDate, timeText, refreshIcons } from "./common.js?v=5";

const WEEK = ["日", "一", "二", "三", "四", "五", "六"];
const keyOf = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());

export function renderCalendar(root, items, { now = new Date() } = {}) {
  const win = document.getElementById("appWindow");
  win.querySelectorAll(".app-chrome").forEach(el => el.remove());
  const events = items.map(e => ({ ...e, d: parseDate(e.occurred_at) })).filter(e => e.d);
  const byDay = new Map();
  for (const e of events) {
    const k = keyOf(e.d);
    if (!byDay.has(k)) byDay.set(k, []);
    byDay.get(k).push(e);
  }
  for (const list of byDay.values()) list.sort((a, b) => a.d - b.d);

  let year = now.getFullYear();
  let month = now.getMonth();
  let selected = keyOf(now);
  const inMonth = events.some(e => e.d.getFullYear() === year && e.d.getMonth() === month);
  if (!inMonth && events.length) {
    const latest = events.reduce((a, b) => (b.d > a.d ? b : a));
    year = latest.d.getFullYear();
    month = latest.d.getMonth();
    selected = keyOf(latest.d);
  }

  const draw = () => {
    const first = new Date(year, month, 1).getDay();
    const days = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < Math.ceil((first + days) / 7) * 7; i++) {
      const day = i - first + 1;
      if (day < 1 || day > days) { cells.push('<span class="cl-blank"></span>'); continue; }
      const k = year + "-" + pad(month + 1) + "-" + pad(day);
      cells.push('<button type="button" class="cl-cell' + (k === keyOf(now) ? " today" : "") + (k === selected ? " sel" : "") + '" data-cl-day="' + k + '"><span>' + day + "</span>" + (byDay.has(k) ? '<i class="cl-dot"></i>' : "") + "</button>");
    }
    const agenda = byDay.get(selected) || [];
    const [sy, sm, sd] = selected.split("-").map(Number);
    root.innerHTML =
      '<div class="ap-page no-tabs">' + hero({ eyebrow: "CALENDAR", title: "行事曆", note: "今天是 " + (now.getMonth() + 1) + " 月 " + now.getDate() + " 日，星期" + WEEK[now.getDay()] + "。本月有 " + events.filter(e => e.d.getFullYear() === year && e.d.getMonth() === month).length + " 則行程。" }) +
      '<div class="cl-head"><strong>' + year + " 年 " + (month + 1) + ' 月</strong><div><button type="button" data-cl-month="-1" aria-label="上個月"><i data-lucide="chevron-left"></i></button><button type="button" data-cl-today aria-label="回到今天" class="cl-today-btn">今天</button><button type="button" data-cl-month="1" aria-label="下個月"><i data-lucide="chevron-right"></i></button></div></div>' +
      '<div class="cl-week">' + WEEK.map(w => "<span>" + w + "</span>").join("") + "</div>" +
      '<div class="cl-grid">' + cells.join("") + "</div>" +
      '<p class="ap-label">' + sm + "月" + sd + "日 · 週" + WEEK[new Date(sy, sm - 1, sd).getDay()] + "</p>" +
      (agenda.length
        ? '<div class="ap-group">' +
          agenda.map(e => '<article class="ap-row cl-ev"><div class="cl-time">' + esc(timeText(e.occurred_at) || "全天") + '</div><div class="ap-main"><strong>' + esc(e.title || "") + "</strong><span>" + esc([e.location_label, e.body].filter(Boolean).join(" · ")) + "</span></div></article>").join("") +
          "</div>"
        : '<p class="ap-empty cl-none">這一天沒有行程。</p>') +
      "</div>";
    refreshIcons();
  };

  root.addEventListener("click", e => {
    const mo = e.target.closest("[data-cl-month]");
    if (mo) {
      const d = new Date(year, month + Number(mo.dataset.clMonth), 1);
      year = d.getFullYear(); month = d.getMonth();
      draw();
      return;
    }
    if (e.target.closest("[data-cl-today]")) { year = now.getFullYear(); month = now.getMonth(); selected = keyOf(now); draw(); return; }
    const day = e.target.closest("[data-cl-day]");
    if (day) { selected = day.dataset.clDay; draw(); }
  });
  draw();
}
