import { hero, esc, parseDate, timeText, dateKey, refreshIcons } from "./common.js?v=5";
import { dayLabel } from "../lib/photo-groups.js?v=3";


export function renderTimeline(root, items, { now = new Date() } = {}) {
  const win = document.getElementById("appWindow");
  win.querySelectorAll(".app-chrome").forEach(el => el.remove());
  const events = items.map(e => ({ ...e, d: parseDate(e.occurred_at) })).sort((a, b) => (b.d || 0) - (a.d || 0));
  const groups = [];
  for (const e of events) {
    const label = e.d ? dayLabel(e.d, now) : "未註明日期";
    let g = groups[groups.length - 1];
    if (!g || g.label !== label) { g = { label, items: [] }; groups.push(g); }
    g.items.push(e);
  }
  root.innerHTML =
    '<div class="ap-page no-tabs">' + hero({ eyebrow: "TIMELINE", title: "時間線", note: events.length + " 則事件，橫跨 " + groups.length + " 天。只記錄事件發生的時間、地點與參與者。" }) +
    (groups.length
      ? groups.map(g =>
          '<section data-filter-group class="tl-day"><p class="ap-label">' + esc(g.label) + '</p><div class="tl-track">' +
          g.items.map(e => '<article class="tl-item" data-date="' + dateKey(e.occurred_at) + '"><span class="tl-dot"></span><div class="tl-time">' + esc(timeText(e.occurred_at)) + '</div><div class="tl-copy"><strong>' + esc(e.title || "") + "</strong>" +
            (e.body ? "<p>" + esc(e.body) + "</p>" : "") +
            '<div class="tl-meta">' + (e.location_label ? '<span class="ap-pill">' + esc(e.location_label) + "</span>" : "") + "</div></div></article>").join("") +
          "</div></section>").join("")
      : '<p class="ap-empty">還沒有事件。</p>') + "</div>";
  refreshIcons();
}
