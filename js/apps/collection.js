import { hero, esc, toneOf, parseDate, dateKey, refreshIcons } from "./common.js?v=5";

const when = raw => { const d = parseDate(raw); return d ? d.getFullYear() + "/" + (d.getMonth() + 1) + "/" + d.getDate() : ""; };

export function renderCollection(root, items) {
  const win = document.getElementById("appWindow");
  win.querySelectorAll(".app-chrome").forEach(el => el.remove());
  const cats = [...new Set(items.map(i => i.category).filter(Boolean))];
  let cat = "";
  let openId = null;

  const draw = () => {
    if (openId !== null) {
      const it = items.find(x => String(x.id) === String(openId));
      root.innerHTML =
        '<div class="ap-page no-tabs"><button type="button" class="ap-back" data-co-back><i data-lucide="chevron-left"></i><span>收藏</span></button>' +
        '<div class="co-detail"><div class="co-cover big" data-tone="' + toneOf(it.category || it.title) + '"><span>' + esc(it.title) + "</span></div><h2>" + esc(it.title) + "</h2><p class=\"co-by\">" + esc([it.creator, it.category, when(it.acquired_at)].filter(Boolean).join(" · ")) + "</p>" +
        (it.description ? '<p class="co-desc">' + esc(it.description) + "</p>" : "") + "</div></div>";
    } else {
      const shown = cat ? items.filter(i => i.category === cat) : items;
      root.innerHTML =
        '<div class="ap-page no-tabs">' + hero({ eyebrow: "COLLECTION", title: "收藏", note: items.length + " 件收藏，" + cats.length + " 個分類。留下喜歡的書、電影、物件與聲音。" }) +
        (cats.length ? '<div class="co-chips"><button type="button" data-co-cat="" aria-pressed="' + (cat === "") + '">全部</button>' + cats.map(c => '<button type="button" data-co-cat="' + esc(c) + '" aria-pressed="' + (cat === c) + '">' + esc(c) + "</button>").join("") + "</div>" : "") +
        (shown.length
          ? '<div class="co-grid">' + shown.map(i => '<article class="co-item" role="button" tabindex="0" data-co-open="' + esc(i.id) + '" data-date="' + dateKey(i.acquired_at || i.created_at) + '"><div class="co-cover" data-tone="' + toneOf(i.category || i.title) + '"><span>' + esc(i.title) + "</span></div><strong>" + esc(i.title) + "</strong><small>" + esc(i.creator || i.category || "") + "</small></article>").join("") + "</div>"
          : '<p class="ap-empty">還沒有收藏。</p>') + "</div>";
    }
    root.scrollTop = 0;
    refreshIcons();
  };

  root.addEventListener("click", e => {
    const c = e.target.closest("[data-co-cat]");
    if (c) { cat = c.dataset.coCat; draw(); return; }
    const o = e.target.closest("[data-co-open]");
    if (o) { openId = o.dataset.coOpen; draw(); return; }
    if (e.target.closest("[data-co-back]")) { openId = null; draw(); }
  });
  root.addEventListener("keydown", e => {
    const o = e.target.closest("[data-co-open]");
    if (o && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openId = o.dataset.coOpen; draw(); }
  });
  draw();
}
