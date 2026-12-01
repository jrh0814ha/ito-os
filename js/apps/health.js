import { hero, esc, parseDate, relTime, dateKey, refreshIcons } from "./common.js?v=5";

const META = {
  sleep_duration: { label: "睡眠", icon: "moon", unit: "小時" },
  mood: { label: "心情", icon: "smile", unit: "/10" },
  energy_level: { label: "精神", icon: "zap", unit: "/10" },
  steps: { label: "步數", icon: "footprints", unit: "步" },
  water_intake: { label: "飲水", icon: "droplet", unit: "ml" },
};
const metaOf = k => META[k] || { label: k, icon: "activity", unit: "" };
const valueOf = r => (r.value_numeric != null ? Number(r.value_numeric) : null);
const showValue = r => (valueOf(r) != null ? valueOf(r).toLocaleString("zh-TW") : r.value_text || "—");

function spark(values) {
  if (values.length < 2) return "";
  const w = 120, h = 34, min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const pts = values.map((v, i) => (i / (values.length - 1)) * w + "," + (h - 3 - ((v - min) / span) * (h - 6))).join(" ");
  return '<svg class="hl-spark" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + pts + '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

export function renderHealth(root, items, { now = new Date() } = {}) {
  const win = document.getElementById("appWindow");
  win.querySelectorAll(".app-chrome").forEach(el => el.remove());
  const rows = items.map(r => ({ ...r, d: parseDate(r.measured_at) })).sort((a, b) => (b.d || 0) - (a.d || 0));
  const metrics = [];
  for (const r of rows) if (!metrics.includes(r.metric)) metrics.push(r.metric);

  const tiles = metrics
    .map(k => {
      const list = rows.filter(r => r.metric === k);
      const m = metaOf(k);
      const nums = list.map(valueOf).filter(v => v != null).reverse().slice(-12);
      return '<article class="hl-tile" data-date="' + dateKey(list[0].measured_at) + '"><div class="hl-top"><i data-lucide="' + m.icon + '"></i><span>' + esc(m.label) + '</span></div><strong>' + esc(showValue(list[0])) + "<small>" + esc(list[0].unit === "hours" ? "小時" : list[0].unit === "steps" ? "步" : list[0].unit || m.unit) + "</small></strong>" + spark(nums) + "<em>" + esc(relTime(list[0].measured_at, now)) + "</em></article>";
    })
    .join("");

  root.innerHTML =
    '<div class="ap-page no-tabs">' + hero({ eyebrow: "HEALTH", title: "健康", note: "ITO 的身體與精神狀態，只留下日常節奏。" }) +
    (rows.length
      ? '<div class="hl-tiles">' + tiles + "</div>" +
        '<p class="ap-label">最近紀錄</p><div class="ap-group">' +
        rows.slice(0, 30).map(r => '<article class="ap-row" data-date="' + dateKey(r.measured_at) + '"><span class="hl-ico"><i data-lucide="' + metaOf(r.metric).icon + '"></i></span><div class="ap-main"><strong>' + esc(metaOf(r.metric).label) + " · " + esc(showValue(r)) + "</strong><span>" + esc(r.note || "") + '</span></div><span class="ap-meta"><span>' + esc(relTime(r.measured_at, now)) + "</span></span></article>").join("") +
        "</div>"
      : '<p class="ap-empty">還沒有健康紀錄。</p>') +
    "</div>";
  refreshIcons();
}
