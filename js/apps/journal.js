import { hero, esc, parseDate, dateKey, refreshIcons } from "./common.js?v=5";

const WEEK = ["週日", "週一", "週二", "週三", "週四", "週五", "週六"];

export function renderJournal(root, items) {
  const win = document.getElementById("appWindow");
  win.querySelectorAll(".app-chrome").forEach(el => el.remove());
  const entries = items
    .map(e => ({ ...e, d: parseDate(e.entry_date || e.created_at) }))
    .sort((a, b) => (b.d || 0) - (a.d || 0));

  const groups = [];
  for (const e of entries) {
    const label = e.d ? e.d.getFullYear() + " 年 " + (e.d.getMonth() + 1) + " 月" : "未註明日期";
    let g = groups[groups.length - 1];
    if (!g || g.label !== label) { g = { label, items: [] }; groups.push(g); }
    g.items.push(e);
  }

  root.innerHTML =
    '<div class="ap-page no-tabs">' + hero({ eyebrow: "JOURNAL", title: "日記", note: entries.length + " 篇日記。不整理事件，只留下當時的想法。" }) +
    (groups.length
      ? groups
          .map(g =>
            '<section data-filter-group><p class="ap-label">' + esc(g.label) + "</p>" +
            g.items
              .map(e => {
                const long = String(e.content || "").length > 90;
                return '<article class="jn-card" data-date="' + dateKey(e.entry_date || e.created_at) + '"><header><div class="jn-date"><b>' + (e.d ? e.d.getDate() : "") + "</b><small>" + (e.d ? WEEK[e.d.getDay()] : "") + "</small></div>" +
                  '<div class="jn-head"><strong>' + esc(e.title || "未命名") + '</strong><span class="jn-tags">' +
                  (e.mood ? '<span class="ap-pill">' + esc(e.mood) + "</span>" : "") +
                  "</span></div></header>" +
                  '<p class="jn-text">' + esc(e.content || "").replace(/\n/g, "<br>") + "</p>" +
                  (long ? '<button type="button" class="jn-more" aria-expanded="false">展開</button>' : "") + "</article>";
              })
              .join("") +
            "</section>"
          )
          .join("")
      : '<p class="ap-empty">還沒有日記。</p>') +
    "</div>";
  refreshIcons();

  root.addEventListener("click", e => {
    const b = e.target.closest(".jn-more");
    if (!b) return;
    const card = b.closest(".jn-card");
    const open = !card.classList.contains("open");
    card.classList.toggle("open", open);
    b.setAttribute("aria-expanded", String(open));
    b.textContent = open ? "收合" : "展開";
  });
}
