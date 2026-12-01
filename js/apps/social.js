import { hero, esc, avatar, toneOf, parseDate, dateKey, relTime, refreshIcons } from "./common.js?v=5";

const HOUR = 3600000;

function ago(raw, now) {
  const d = parseDate(raw);
  if (!d) return "";
  const diff = now - d;
  if (diff < HOUR) return Math.max(1, Math.round(diff / 60000)) + " 分鐘前";
  if (diff < 24 * HOUR) return Math.round(diff / HOUR) + " 小時前";
  if (diff < 7 * 24 * HOUR) return Math.round(diff / (24 * HOUR)) + " 天前";
  return (d.getMonth() + 1) + "月" + d.getDate() + "日";
}

function cardText(content) {
  const text = String(content || "").trim();
  const first = text.split(/[\n。！？!?]/)[0] || text;
  return first.length > 46 ? first.slice(0, 46) + "…" : first;
}

export async function renderSocial(root, items, { now = new Date(), db, fetch, userId } = {}) {
  const win = document.getElementById("appWindow");
  win.querySelectorAll(".app-chrome").forEach(el => el.remove());
  root.innerHTML = '<div class="ap-page no-tabs">' + hero({ eyebrow: "SOCIAL", title: "朋友圈" }) + '<p class="ap-empty">載入中…</p></div>';

  const [likeRows, commentRows] = await Promise.all([
    fetch ? fetch("social_likes", 500).catch(() => []) : [],
    fetch ? fetch("social_comments", 500).catch(() => []) : [],
  ]);
  if (!root.isConnected) return;

  const liked = new Set(likeRows.map(r => String(r.post_id)));
  const commentsBy = new Map();
  for (const c of commentRows) {
    const k = String(c.post_id);
    if (!commentsBy.has(k)) commentsBy.set(k, []);
    commentsBy.get(k).push(c);
  }
  for (const list of commentsBy.values()) list.sort((a, b) => new Date(a.commented_at) - new Date(b.commented_at));

  const authors = [...new Set(items.map(p => p.author_name).filter(Boolean))];
  const stories = authors.length
    ? '<div class="sc-stories">' + authors.map(n => '<div class="sc-story"><span class="sc-ring">' + avatar(n) + "</span><small>" + esc(n) + "</small></div>").join("") + "</div>"
    : "";

  const posts = items
    .map(p => {
      const id = String(p.id);
      const tone = toneOf(p.author_name);
      const likes = Number(p.like_count || 0);
      const comments = commentsBy.get(id) || [];
      const on = liked.has(id);
      return '<article class="sc-post" data-post="' + esc(id) + '" data-date="' + dateKey(p.posted_at) + '">' +
        '<header class="sc-head">' + avatar(p.author_name) +
        '<div class="sc-who"><strong>' + esc(p.author_name || "") + "</strong><small>" + esc(ago(p.posted_at, now)) + '</small></div><i data-lucide="ellipsis"></i></header>' +
        '<div class="sc-card" data-tone="' + tone + '"><p>' + esc(cardText(p.content)) + "</p></div>" +
        '<div class="sc-actions"><button type="button" class="sc-like" aria-pressed="' + on + '" aria-label="喜歡" data-likes="' + likes + '"><i data-lucide="heart"></i></button>' +
        '<button type="button" class="sc-comment-btn" aria-label="查看留言" data-sc-open="' + esc(id) + '"><i data-lucide="message-circle"></i></button><span class="sc-act"><i data-lucide="send"></i></span></div>' +
        '<p class="sc-likes"><strong>' + (likes + (on ? 1 : 0)) + "</strong> 個讚</p>" +
        '<p class="sc-caption"><strong>' + esc(p.author_name || "") + "</strong> " + esc(p.content || "") + "</p>" +
        (comments.length
          ? '<button type="button" class="sc-comments" data-sc-open="' + esc(id) + '">查看全部 ' + comments.length + " 則留言</button>" +
            comments.slice(-2).map(c => '<p class="sc-preview"><strong>' + esc(c.author_name || "") + "</strong> " + esc(c.content || "") + "</p>").join("")
          : "") +
        "</article>";
    })
    .join("");

  root.innerHTML =
    '<div class="ap-page no-tabs">' +
    hero({ eyebrow: "SOCIAL", title: "朋友圈", note: items.length + " 則貼文，來自 " + authors.length + " 位朋友。" }) + stories +
    (items.length ? '<div class="sc-feed">' + posts + "</div>" : '<p class="ap-empty">還沒有貼文。</p>') + "</div>";

  const sheet = document.createElement("div");
  sheet.className = "th-sheet sc-sheet app-chrome";
  sheet.dataset.open = "false";
  sheet.setAttribute("aria-hidden", "true");
  sheet.innerHTML = '<div class="th-backdrop" data-th-close></div><section class="th-panel" role="dialog" aria-modal="true" aria-label="留言"><div class="th-grab" aria-hidden="true"></div><header><span></span><h3>留言</h3><button type="button" data-th-close aria-label="關閉"><i data-lucide="x"></i></button></header><div class="th-body"></div></section>';
  win.append(sheet);
  refreshIcons();

  const openComments = id => {
    const list = commentsBy.get(String(id)) || [];
    sheet.querySelector(".th-body").innerHTML = list.length
      ? '<div class="ap-group">' + list.map(c => '<article class="ap-row sc-cm">' + avatar(c.author_name) + '<div class="ap-main"><strong>' + esc(c.author_name || "") + " <small>" + esc(relTime(c.commented_at, now)) + '</small></strong><p class="th-text sc-cm-text">' + esc(c.content || "") + "</p></div></article>").join("") + "</div>"
      : '<p class="ap-empty">還沒有留言。</p>';
    sheet.dataset.open = "true";
    sheet.setAttribute("aria-hidden", "false");
    sheet.querySelector(".th-body").scrollTop = 0;
  };
  const closeComments = () => { sheet.dataset.open = "false"; sheet.setAttribute("aria-hidden", "true"); };
  sheet.addEventListener("click", e => { if (e.target.closest("[data-th-close]")) closeComments(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && sheet.isConnected) closeComments(); });
  let y = null;
  sheet.querySelector(".th-panel").addEventListener("pointerdown", e => { y = e.target.closest(".th-grab,header") ? e.clientY : null; });
  sheet.querySelector(".th-panel").addEventListener("pointerup", e => { if (y !== null && e.clientY - y > 60) closeComments(); y = null; });

  const paint = (btn, on) => {
    btn.setAttribute("aria-pressed", String(on));
    btn.closest(".sc-post").querySelector(".sc-likes strong").textContent = String(Number(btn.dataset.likes || 0) + (on ? 1 : 0));
  };

  root.addEventListener("click", async e => {
    const open = e.target.closest("[data-sc-open]");
    if (open) { openComments(open.dataset.scOpen); return; }
    const btn = e.target.closest(".sc-like");
    if (!btn || btn.dataset.busy) return;
    const id = btn.closest(".sc-post").dataset.post;
    const on = btn.getAttribute("aria-pressed") !== "true";
    btn.dataset.busy = "1";
    paint(btn, on);
    try {
      const res = on
        ? await db.from("ito_social_likes").insert({ owner_id: userId, post_id: id })
        : await db.from("ito_social_likes").delete().eq("post_id", id);
      if (res.error) throw res.error;
    } catch (err) {
      console.warn("social like", err);
      paint(btn, !on);
    } finally {
      delete btn.dataset.busy;
    }
  });
}
