import { hero, heroBody, esc, pad, parseDate, toneOf, dateKey, refreshIcons } from "./common.js?v=5";
import { dayLabel } from "../lib/photo-groups.js?v=3";

const ICONS = [
  [/餐|飲|食|咖啡|茶/, "utensils"],
  [/書|收藏|閱讀/, "book-open"],
  [/攝影|相機|底片|影像/, "camera"],
  [/交通|捷運|公車|車|油/, "train-front"],
  [/購物|服飾|衣/, "shopping-bag"],
  [/娛樂|電影|展|音樂|遊戲/, "clapperboard"],
  [/醫|藥|健康/, "heart-pulse"],
  [/住|房|租|水電|生活/, "house"],
  [/薪|收入|獎金/, "banknote"],
];
const iconOf = cat => (ICONS.find(([re]) => re.test(cat || "")) || [0, "circle-dollar-sign"])[1];
const money = (n, cur) => (cur && cur !== "TWD" ? cur + " " : "NT$ ") + Math.abs(n).toLocaleString("zh-TW", { maximumFractionDigits: 2 });
const signed = t => (t.transaction_type === "income" ? 1 : t.transaction_type === "expense" ? -1 : 0) * Number(t.amount || 0);
const monthKey = d => d.getFullYear() + "-" + pad(d.getMonth() + 1);

export function renderWallet(root, items, { now = new Date() } = {}) {
  const win = document.getElementById("appWindow");
  win.querySelectorAll(".app-chrome").forEach(el => el.remove());
  const txs = items.map(t => ({ ...t, d: parseDate(t.occurred_at) })).filter(t => t.d);
  const months = [...new Set(txs.map(t => monthKey(t.d)))].sort().reverse();
  if (!months.length) months.push(monthKey(now));
  let m = 0;
  let view = "list";

  const draw = () => {
    const key = months[m];
    const list = txs.filter(t => monthKey(t.d) === key).sort((a, b) => b.d - a.d);
    const income = list.filter(t => t.transaction_type === "income").reduce((s, t) => s + Number(t.amount || 0), 0);
    const expense = list.filter(t => t.transaction_type === "expense").reduce((s, t) => s + Number(t.amount || 0), 0);
    const [yy, mm] = key.split("-");

    let body;
    if (!list.length) {
      body = '<p class="ap-empty">這個月沒有帳目。</p>';
    } else if (view === "list") {
      const days = [];
      for (const t of list) {
        const k = t.d.toDateString();
        let g = days[days.length - 1];
        if (!g || g.k !== k) { g = { k, d: t.d, items: [] }; days.push(g); }
        g.items.push(t);
      }
      body = days
        .map(g => {
          const total = g.items.reduce((s, t) => s + signed(t), 0);
          return '<section data-filter-group><div class="wl-day"><span>' + esc(dayLabel(g.d, now)) + '</span><span>' + (total < 0 ? "−" : total > 0 ? "+" : "") + Math.abs(total).toLocaleString("zh-TW") + '</span></div><div class="ap-group">' +
            g.items
              .map(t =>
                '<article class="ap-row wl-tx" data-date="' + dateKey(t.occurred_at) + '"><span class="wl-ico" data-tone="' + toneOf(t.category) + '"><i data-lucide="' + iconOf(t.category) + '"></i></span>' +
                '<div class="ap-main"><strong>' + esc(t.title || "") + "</strong><span>" + esc([t.category, t.merchant, t.payment_method].filter(Boolean).join(" · ")) + "</span></div>" +
                '<div class="wl-amt ' + t.transaction_type + '">' + (t.transaction_type === "income" ? "+" : t.transaction_type === "expense" ? "−" : "") + esc(money(Number(t.amount || 0), t.currency)) + "</div></article>"
              )
              .join("") +
            "</div></section>";
        })
        .join("");
    } else {
      const byCat = new Map();
      for (const t of list.filter(t => t.transaction_type === "expense")) byCat.set(t.category || "未分類", (byCat.get(t.category || "未分類") || 0) + Number(t.amount || 0));
      const rows = [...byCat.entries()].sort((a, b) => b[1] - a[1]);
      const sum = rows.reduce((s, [, v]) => s + v, 0) || 1;
      let acc = 0;
      const stops = rows.map(([, v], i) => { const from = acc; acc += (v / sum) * 100; return "var(--tone-" + (i % 6) + "-fg) " + from.toFixed(2) + "% " + acc.toFixed(2) + "%"; }).join(",");
      body = rows.length
        ? '<div class="wl-donut"><div class="wl-ring" style="background:conic-gradient(' + stops + ')"><div><small>支出</small><strong>' + esc(money(sum, "TWD")) + "</strong></div></div></div>" +
          '<div class="ap-group">' + rows.map(([c, v], i) =>
            '<article class="ap-row"><span class="wl-ico" data-tone="' + (i % 6) + '"><i data-lucide="' + iconOf(c) + '"></i></span><div class="ap-main"><strong>' + esc(c) + "</strong><span>" + Math.round((v / sum) * 100) + "%</span></div><div class=\"wl-amt\">" + esc(money(v, "TWD")) + "</div></article>").join("") + "</div>"
        : '<p class="ap-empty">這個月沒有支出。</p>';
    }

    root.innerHTML =
      '<div class="ap-page no-tabs">' + hero({ eyebrow: "WALLET", title: "錢包", note: "本月結餘 " + (income - expense < 0 ? "−" : "") + money(income - expense, "TWD") + "，收入 +" + money(income, "TWD") + "、支出 −" + money(expense, "TWD") + "。" }) +
      '<div class="wl-month"><button type="button" data-wl-month="1" aria-label="上一個月"' + (m >= months.length - 1 ? " disabled" : "") + '><i data-lucide="chevron-left"></i></button><strong>' + yy + " 年 " + Number(mm) + ' 月</strong><button type="button" data-wl-month="-1" aria-label="下一個月"' + (m <= 0 ? " disabled" : "") + '><i data-lucide="chevron-right"></i></button></div>' +
      
      '<div class="ap-seg" role="group"><button type="button" data-wl-view="list" aria-pressed="' + (view === "list") + '">明細</button><button type="button" data-wl-view="cat" aria-pressed="' + (view === "cat") + '">分類</button></div>' +
      body + "</div>";
    refreshIcons();
  };

  root.addEventListener("click", e => {
    const mo = e.target.closest("[data-wl-month]");
    if (mo && !mo.disabled) { m = Math.max(0, Math.min(months.length - 1, m + Number(mo.dataset.wlMonth))); draw(); return; }
    const v = e.target.closest("[data-wl-view]");
    if (v) { view = v.dataset.wlView; draw(); }
  });
  draw();
}
