import { hero, esc, avatar, relTime, dateKey, refreshIcons, mountTabs } from "./common.js?v=5";

const LABEL = { incoming: "來電", outgoing: "撥出", missed: "未接" };
const ICON = { incoming: "phone-incoming", outgoing: "phone-outgoing", missed: "phone-missed" };

function duration(sec) {
  const s = Number(sec || 0);
  if (s <= 0) return "";
  return s >= 60 ? Math.floor(s / 60) + " 分 " + (s % 60 ? (s % 60) + " 秒" : "") : s + " 秒";
}

function callRows(items, now) {
  if (!items.length) return '<p class="ap-empty">沒有通話紀錄。</p>';
  return '<div class="ap-group">' +
    items
      .map(c =>
        '<article class="ap-row ph-call' + (c.direction === "missed" ? " missed" : "") + '" data-date="' + dateKey(c.started_at) + '">' + avatar(c.contact_name) +
        '<div class="ap-main"><strong>' + esc(c.contact_name || "") + "</strong><span><i data-lucide=\"" + (ICON[c.direction] || "phone") + '"></i> ' +
        esc((LABEL[c.direction] || "") + (duration(c.duration_seconds) ? " · " + duration(c.duration_seconds) : "") + (c.call_type === "video" ? " · 視訊" : "")) +
        '</span></div><div class="ap-meta"><span>' + esc(relTime(c.started_at, now)) + "</span></div></article>"
      )
      .join("") +
    "</div>";
}

function contactRows(items) {
  if (!items.length) return '<p class="ap-empty">通訊錄是空的。</p>';
  return '<div class="ap-group">' +
    items
      .map(c =>
        '<article class="ap-row">' + avatar(c.name || c.title) +
        '<div class="ap-main"><strong>' + esc(c.name || c.title || "") + "</strong><span>" + esc(c.relationship || c.body || "") + "</span></div></article>"
      )
      .join("") +
    "</div>";
}

export function renderPhone(root, items, { now = new Date(), fetch } = {}) {
  const win = document.getElementById("appWindow");
  win.querySelectorAll(".app-chrome").forEach(el => el.remove());
  let filter = "all";
  let contacts = null;
  let tab = "recents";

  const draw = async () => {
    if (tab === "recents") {
      const list = filter === "missed" ? items.filter(c => c.direction === "missed") : items;
      root.innerHTML =
        '<div class="ap-page">' + hero({ eyebrow: "CALLS", title: "最近通話", note: items.length + " 通通話，其中 " + items.filter(c => c.direction === "missed").length + " 通未接。" }) + '<div class="ap-seg" role="group"><button type="button" data-ph-filter="all" aria-pressed="' + (filter === "all") + '">全部</button><button type="button" data-ph-filter="missed" aria-pressed="' + (filter === "missed") + '">未接</button></div>' +
        callRows(list, now) + "</div>";
    } else {
      if (!contacts) {
        root.innerHTML = '<div class="ap-page">' + hero({ eyebrow: "CONTACTS", title: "通訊錄" }) + '<p class="ap-empty">載入中…</p></div>';
        contacts = fetch ? await fetch("contacts") : [];
      }
      root.innerHTML = '<div class="ap-page">' + hero({ eyebrow: "CONTACTS", title: "通訊錄", note: contacts.length + " 位聯絡人。" }) + contactRows(contacts) + "</div>";
    }
    refreshIcons();
  };

  mountTabs(win, [{ key: "recents", label: "最近通話", icon: "history" }, { key: "contacts", label: "通訊錄", icon: "contact" }], key => { tab = key; root.scrollTop = 0; draw(); });
  root.addEventListener("click", e => {
    const f = e.target.closest("[data-ph-filter]");
    if (f) { filter = f.dataset.phFilter; draw(); }
  });
  draw();
}
