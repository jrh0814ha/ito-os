import { hero, esc, parseDate, dateKey, refreshIcons } from "./common.js?v=5";

const when = raw => { const d = parseDate(raw); return d ? d.getFullYear() + "/" + (d.getMonth() + 1) + "/" + d.getDate() : ""; };
const stars = n => Array.from({ length: 5 }, (_, i) => '<i data-lucide="star"' + (i < n ? ' class="on"' : "") + "></i>").join("");

export function renderPlaces(root, items) {
  const win = document.getElementById("appWindow");
  win.querySelectorAll(".app-chrome").forEach(el => el.remove());
  const places = [...items].sort((a, b) => (parseDate(b.visited_at) || 0) - (parseDate(a.visited_at) || 0));
  const geo = places.filter(p => p.latitude != null && p.longitude != null);
  let pins = "";
  if (geo.length) {
    const lat = geo.map(p => Number(p.latitude)), lng = geo.map(p => Number(p.longitude));
    const [la0, la1] = [Math.min(...lat), Math.max(...lat)], [ln0, ln1] = [Math.min(...lng), Math.max(...lng)];
    const sx = ln1 - ln0 || 1, sy = la1 - la0 || 1;
    pins = geo
      .map(p => '<button type="button" class="pl-pin" data-pl-pin="' + esc(p.id) + '" style="left:' + (12 + ((Number(p.longitude) - ln0) / sx) * 76) + "%;top:" + (14 + (1 - (Number(p.latitude) - la0) / sy) * 66) + '%" aria-label="' + esc(p.name || "") + '"><i data-lucide="map-pin"></i></button>')
      .join("");
  }

  root.innerHTML =
    '<div class="ap-page no-tabs">' + hero({ eyebrow: "PLACES", title: "足跡", note: places.length + " 個去過的地方。" }) +
    (geo.length ? '<div class="pl-map" aria-label="地點示意圖"><span class="pl-road a"></span><span class="pl-road b"></span><span class="pl-road c"></span><span class="pl-river"></span>' + pins + "</div>" : "") +
    (places.length
      ? '<div class="ap-group">' +
        places.map(p => '<article class="ap-row pl-row" data-pl-id="' + esc(p.id) + '" data-date="' + dateKey(p.visited_at) + '"><span class="pl-ico"><i data-lucide="map-pin"></i></span><div class="ap-main"><strong>' + esc(p.name || "") + "</strong><span>" + esc([p.category, p.address].filter(Boolean).join(" · ")) + "</span>" +
          (p.note ? '<p class="pl-note">' + esc(p.note) + "</p>" : "") +
          (p.rating ? '<div class="pl-stars">' + stars(Number(p.rating)) + "</div>" : "") + '</div><span class="ap-meta"><span>' + esc(when(p.visited_at)) + "</span></span></article>").join("") +
        "</div>"
      : '<p class="ap-empty">還沒有去過的地方。</p>') +
    "</div>";
  refreshIcons();

  root.addEventListener("click", e => {
    const pin = e.target.closest("[data-pl-pin]");
    const row = e.target.closest("[data-pl-id]");
    const id = pin ? pin.dataset.plPin : row ? row.dataset.plId : null;
    if (!id) return;
    root.querySelectorAll(".pl-pin").forEach(b => b.classList.toggle("sel", b.dataset.plPin === id));
    root.querySelectorAll(".pl-row").forEach(r => r.classList.toggle("sel", r.dataset.plId === id));
    if (pin) root.querySelector('.pl-row[data-pl-id="' + CSS.escape(id) + '"]')?.scrollIntoView({ block: "center", behavior: "smooth" });
  });
}
