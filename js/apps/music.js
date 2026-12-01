import { hero, esc, pad, refreshIcons } from "./common.js?v=5";

const mmss = s => {
  const n = Math.max(0, Math.round(Number(s) || 0));
  return Math.floor(n / 60) + ":" + pad(n % 60);
};

export function renderMusic(root, items) {
  const win = document.getElementById("appWindow");
  win.querySelectorAll(".app-chrome").forEach(el => el.remove());
  const tracks = [...items].sort((a, b) => (a.track_order ?? 0) - (b.track_order ?? 0));
  if (!tracks.length) {
    root.innerHTML = '<div class="ap-page no-tabs"><h2 class="ap-title">音樂</h2><p class="ap-empty">目前沒有音樂紀錄。</p></div>';
    return;
  }
  const lists = new Map();
  for (const t of tracks) {
    const name = t.playlist?.title || "收藏曲目";
    if (!lists.has(name)) lists.set(name, []);
    lists.get(name).push(t);
  }
  let current = 0;
  let playing = false;
  let elapsed = 0;

  root.innerHTML =
    '<div class="ap-page">' + hero({ eyebrow: "MUSIC", title: "音樂", note: tracks.length + " 首曲目，共 " + Math.round(tracks.reduce((s, t) => s + (Number(t.duration_seconds) || 0), 0) / 60) + " 分鐘。" }) +
    [...lists.entries()]
      .map(([name, list]) =>
        '<section data-filter-group><p class="ap-label">' + esc(name) + '</p><div class="ap-group">' +
        list.map(t => '<article class="ap-row mu-row" role="button" tabindex="0" data-mu-track="' + tracks.indexOf(t) + '"><span class="mu-no">' + pad(tracks.indexOf(t) + 1) + '</span><div class="ap-main"><strong>' + esc(t.title) + "</strong><span>" + esc([t.artist, t.album].filter(Boolean).join(" · ")) + '</span></div><span class="ap-meta"><span>' + mmss(t.duration_seconds) + "</span></span></article>").join("") +
        "</div></section>"
      )
      .join("") +
    "</div>";

  const mini = document.createElement("div");
  mini.className = "mu-mini app-chrome";
  mini.innerHTML = '<button type="button" class="mu-mini-open" aria-label="展開播放器"><span class="mu-disc mu-disc-sm"></span><div class="mu-mini-text"><strong></strong><span></span></div></button><button type="button" class="mu-toggle" aria-label="播放或暫停"><i data-lucide="play"></i></button>';
  const full = document.createElement("div");
  full.className = "mu-full app-chrome";
  full.setAttribute("aria-hidden", "true");
  full.innerHTML =
    '<header><button type="button" class="mu-down" aria-label="收合"><i data-lucide="chevron-down"></i></button><span>正在播放</span><span class="mu-spacer"></span></header>' +
    '<div class="mu-art"><span class="mu-disc"></span></div><div class="mu-info"><strong></strong><span></span></div>' +
    '<div class="mu-bar"><i></i></div><div class="mu-times"><span>0:00</span><span>0:00</span></div>' +
    '<div class="mu-ctrl"><button type="button" data-mu="prev" aria-label="上一首"><i data-lucide="skip-back"></i></button><button type="button" class="mu-toggle big" aria-label="播放或暫停"><i data-lucide="play"></i></button><button type="button" data-mu="next" aria-label="下一首"><i data-lucide="skip-forward"></i></button></div>';
  win.append(mini, full);
  refreshIcons();

  const setIcon = () => {
    for (const b of win.querySelectorAll(".mu-toggle")) b.innerHTML = '<i data-lucide="' + (playing ? "pause" : "play") + '"></i>';
    win.querySelectorAll(".mu-disc").forEach(d => d.classList.toggle("spin", playing));
    refreshIcons();
  };
  const show = () => {
    const t = tracks[current];
    mini.querySelector("strong").textContent = t.title;
    mini.querySelector(".mu-mini-text span").textContent = t.artist || "";
    full.querySelector(".mu-info strong").textContent = t.title;
    full.querySelector(".mu-info span").textContent = [t.artist, t.album].filter(Boolean).join(" · ");
    full.querySelector(".mu-times span:last-child").textContent = mmss(t.duration_seconds);
    for (const r of root.querySelectorAll(".mu-row")) r.classList.toggle("now", Number(r.dataset.muTrack) === current);
    update();
  };
  const update = () => {
    const total = Number(tracks[current].duration_seconds) || 0;
    full.querySelector(".mu-bar i").style.width = total ? Math.min(100, (elapsed / total) * 100) + "%" : "0%";
    full.querySelector(".mu-times span").textContent = mmss(elapsed);
  };
  const pick = i => { current = (i + tracks.length) % tracks.length; elapsed = 0; show(); };

  const timer = setInterval(() => {
    if (!mini.isConnected) { clearInterval(timer); return; }
    if (!playing) return;
    elapsed += 1;
    const total = Number(tracks[current].duration_seconds) || 0;
    if (total && elapsed >= total) pick(current + 1); else update();
  }, 1000);

  root.addEventListener("click", e => {
    const row = e.target.closest("[data-mu-track]");
    if (row) { pick(Number(row.dataset.muTrack)); playing = true; setIcon(); }
  });
  mini.addEventListener("click", e => {
    if (e.target.closest(".mu-toggle")) { playing = !playing; setIcon(); return; }
    if (e.target.closest(".mu-mini-open")) { full.classList.add("open"); full.setAttribute("aria-hidden", "false"); }
  });
  full.addEventListener("click", e => {
    if (e.target.closest(".mu-down")) { full.classList.remove("open"); full.setAttribute("aria-hidden", "true"); return; }
    if (e.target.closest(".mu-toggle")) { playing = !playing; setIcon(); return; }
    const m = e.target.closest("[data-mu]");
    if (m) pick(current + (m.dataset.mu === "next" ? 1 : -1));
  });
  show();
  setIcon();
}
