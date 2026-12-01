import { groupPhotosByDay } from "../lib/photo-groups.js?v=3";
import { hero } from "./common.js?v=5";

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = n => String(n).padStart(2, "0");

const imageSrc = r => (r.data_base64 && r.mime_type ? "data:" + r.mime_type + ";base64," + r.data_base64 : null);
const titleOf = r => r.caption || r.file_name || r.album || "未命名";

function dateWords(r) {
  const d = new Date(r.taken_at || r.created_at || "");
  if (Number.isNaN(d.getTime())) return "";
  const m = d.getMonth() + 1, day = d.getDate();
  return [d.getFullYear() + "-" + pad(m) + "-" + pad(day), pad(m) + "/" + pad(day), m + "/" + day, m + "月" + day + "日"].join(" ");
}

function thumb(r, index) {
  const src = imageSrc(r);
  const inner = src
    ? '<img src="' + src + '" alt="" loading="lazy" decoding="async" draggable="false">'
    : '<span class="ph-ph"><i data-lucide="image"></i></span>';
  return '<button type="button" class="ph-thumb" data-ph-open="' + index + '" aria-label="' + esc(titleOf(r)) + '">' + inner + "</button>";
}

function refreshIcons() {
  window.lucide?.createIcons({ attrs: { "stroke-width": 1.6, "stroke-linecap": "round", "stroke-linejoin": "round" } });
}

export function renderPhotos(root, rows, { now = new Date() } = {}) {
  const win = document.getElementById("appWindow");
  win.querySelectorAll(".ph-chrome").forEach(el => el.remove());

  if (!rows.length) {
    root.innerHTML = '<p class="ph-empty">還沒有照片。</p>';
    return;
  }

  const groups = groupPhotosByDay(rows, now);
  const flat = groups.flatMap(g => g.items);

  const library =
    hero({ eyebrow: "PHOTOS", title: "圖庫", note: rows.length + " 張照片，橫跨 " + groups.filter(g => g.key !== "unknown").length + " 天。" }) +
    '<div class="ph-import"><button type="button" data-ph-import><i data-lucide="upload"></i><span>匯入角色設定圖</span></button><input type="file" data-ph-files accept="image/jpeg,image/png,image/webp" multiple hidden><small>選取 CC 與 ITO 的 WebP 設定圖，會存入「人物設定」相簿。</small><p data-ph-import-status aria-live="polite"></p></div>' +
    '<div class="ph-seg" role="group" aria-label="檢視方式"><button type="button" data-ph-mode="days" aria-pressed="true">日</button><button type="button" data-ph-mode="all" aria-pressed="false">全部</button></div>' +
    '<div class="ph-days">' +
    groups
      .map(g =>
        '<section class="ph-group" data-filter-group><h3 class="ph-day">' + esc(g.label) + "</h3>" +
        g.items
          .map(r => '<article class="ph-cell">' + thumb(r, flat.indexOf(r)) + '<span class="vh">' + esc(titleOf(r) + " " + (r.album || "") + " " + dateWords(r)) + "</span></article>")
          .join("") +
        "</section>"
      )
      .join("") +
    "</div>";

  const albumMap = new Map();
  for (const r of flat) {
    const name = r.album || "未分類";
    if (!albumMap.has(name)) albumMap.set(name, []);
    albumMap.get(name).push(r);
  }
  const albums =
    hero({ eyebrow: "ALBUMS", title: "相簿", note: albumMap.size + " 個相簿，共 " + flat.length + " 張。" }) + '<div class="ph-albums">' +
    [...albumMap.entries()]
      .map(([name, items]) => {
        const cover = items.find(imageSrc) || items[0];
        const src = imageSrc(cover);
        return '<button type="button" class="ph-album" data-ph-album="' + esc(name) + '"><span class="ph-album-cover">' +
          (src ? '<img src="' + src + '" alt="" loading="lazy" decoding="async" draggable="false">' : '<span class="ph-ph"><i data-lucide="image"></i></span>') +
          '</span><strong>' + esc(name) + "</strong><small>" + items.length + " 張</small></button>";
      })
      .join("") +
    "</div>";

  root.innerHTML =
    '<div class="ph" data-mode="days">' +
    '<section class="ph-pane" data-ph-pane="library">' + library + "</section>" +
    '<section class="ph-pane" data-ph-pane="albums" hidden>' + albums + "</section>" +
    '<section class="ph-pane" data-ph-pane="detail" hidden></section>' +
    "</div>";

  const tabs = document.createElement("nav");
  tabs.className = "ph-tabs ph-chrome";
  tabs.setAttribute("aria-label", "相簿分頁");
  tabs.innerHTML = '<button type="button" data-ph-tab="library" aria-pressed="true"><i data-lucide="images"></i><span>圖庫</span></button><button type="button" data-ph-tab="albums" aria-pressed="false"><i data-lucide="folder"></i><span>相簿</span></button>';

  const viewer = document.createElement("div");
  viewer.className = "ph-viewer ph-chrome";
  viewer.setAttribute("role", "dialog");
  viewer.setAttribute("aria-modal", "true");
  viewer.setAttribute("aria-hidden", "true");
  viewer.innerHTML =
    '<header class="ph-vhead"><button type="button" class="ph-close" aria-label="返回"><i data-lucide="chevron-left"></i></button><div class="ph-vtitle"><strong></strong><small></small></div><span class="ph-vspacer"></span></header>' +
    '<div class="ph-slides"></div>' +
    '<footer class="ph-vfoot"><p class="ph-cap"></p><small class="ph-count"></small></footer>';

  win.append(tabs, viewer);
  refreshIcons();

  const importButton = root.querySelector("[data-ph-import]");
  const fileInput = root.querySelector("[data-ph-files]");
  const importStatus = root.querySelector("[data-ph-import-status]");
  importButton.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async () => {
    const files = [...(fileInput.files || [])];
    if (!files.length) return;
    if (!window.itoApi?.saveGeneratedImage) {
      importStatus.textContent = "請先登入 ITO OS，再重新整理相簿。";
      return;
    }
    importButton.disabled = true;
    let saved = 0;
    try {
      for (const file of files) {
        if (!/^image\\/(jpeg|png|webp)$/.test(file.type)) throw new Error(file.name + "：只接受 JPEG、PNG 或 WebP。");
        if (file.size > 6000000) throw new Error(file.name + "：檔案超過 6 MB，請先壓縮。");
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error("讀取 " + file.name + " 失敗。"));
          reader.readAsDataURL(file);
        });
        const isCC = /cc|月白金/i.test(file.name);
        await window.itoApi.saveGeneratedImage({
          base64: dataUrl,
          fileName: file.name,
          album: "人物設定",
          caption: isCC ? "CC｜月白金角色形象定稿" : "ITO｜沈予川角色形象定稿",
          takenAt: new Date().toISOString()
        });
        saved++;
        importStatus.textContent = "已保存 " + saved + " / " + files.length + " 張…";
      }
      importStatus.textContent = "已保存 " + saved + " 張。重新整理後即可在相簿與絲線查看。";
      setTimeout(() => location.reload(), 900);
    } catch (error) {
      importStatus.textContent = "匯入中斷：" + (error?.message || "未知錯誤") + "（已成功 " + saved + " 張）";
    } finally {
      importButton.disabled = false;
      fileInput.value = "";
    }
  });

  const ph = root.querySelector(".ph");
  const pane = name => ph.querySelector('[data-ph-pane="' + name + '"]');
  const showPane = name => {
    for (const p of ph.querySelectorAll(".ph-pane")) p.hidden = p.dataset.phPane !== name;
    const tab = name === "detail" ? "albums" : name;
    for (const b of tabs.querySelectorAll("[data-ph-tab]")) b.setAttribute("aria-pressed", String(b.dataset.phTab === tab));
    root.scrollTop = 0;
  };

  const slides = viewer.querySelector(".ph-slides");
  let list = [];
  let detailItems = [];
  let current = 0;
  const label = viewer.querySelector(".ph-vtitle");
  const sync = () => {
    const r = list[current];
    if (!r) return;
    const d = new Date(r.taken_at || r.created_at || "");
    label.querySelector("strong").textContent = Number.isNaN(d.getTime()) ? "" : (d.getMonth() + 1) + "月" + d.getDate() + "日";
    label.querySelector("small").textContent = Number.isNaN(d.getTime()) ? "" : pad(d.getHours()) + ":" + pad(d.getMinutes());
    viewer.querySelector(".ph-cap").textContent = titleOf(r);
    viewer.querySelector(".ph-count").textContent = (r.album ? r.album + " · " : "") + (current + 1) + " / " + list.length;
  };
  const openViewer = (items, start) => {
    list = items;
    current = start;
    slides.innerHTML = items
      .map(r => {
        const src = imageSrc(r);
        return '<figure class="ph-slide">' + (src ? '<img src="' + src + '" alt="' + esc(titleOf(r)) + '" draggable="false">' : '<div class="ph-slide-note"><i data-lucide="image"></i><strong>' + esc(r.album || "影像紀錄") + "</strong><span>" + esc(r.metadata?.visual_note || "沒有影像檔案") + "</span></div>") + "</figure>";
      })
      .join("");
    refreshIcons();
    viewer.classList.add("open");
    viewer.setAttribute("aria-hidden", "false");
    sync();
    slides.scrollLeft = start * slides.clientWidth;
  };
  const closeViewer = () => {
    viewer.classList.remove("open");
    viewer.setAttribute("aria-hidden", "true");
  };

  let raf = 0;
  slides.addEventListener("scroll", () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const i = Math.round(slides.scrollLeft / Math.max(1, slides.clientWidth));
      if (i !== current && list[i]) { current = i; sync(); }
    });
  });
  let drag = null;
  viewer.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY }; });
  viewer.addEventListener("pointerup", e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag = null;
    if (dy > 90 && dy > Math.abs(dx) * 1.5) closeViewer();
  });
  viewer.addEventListener("pointercancel", () => { drag = null; });
  viewer.querySelector(".ph-close").addEventListener("click", closeViewer);
  document.addEventListener("keydown", e => {
    if (!viewer.isConnected) return;
    if (e.key === "Escape") closeViewer();
    if (viewer.classList.contains("open") && (e.key === "ArrowRight" || e.key === "ArrowLeft")) slides.scrollBy({ left: (e.key === "ArrowRight" ? 1 : -1) * slides.clientWidth, behavior: "smooth" });
  });

  root.addEventListener("click", e => {
    const mode = e.target.closest("[data-ph-mode]");
    if (mode) {
      ph.dataset.mode = mode.dataset.phMode;
      for (const b of ph.querySelectorAll("[data-ph-mode]")) b.setAttribute("aria-pressed", String(b === mode));
      return;
    }
    const open = e.target.closest("[data-ph-open]");
    if (open) {
      const inDetail = !!open.closest('[data-ph-pane="detail"]');
      const items = inDetail ? detailItems : flat;
      openViewer(items, Number(open.dataset.phOpen));
      return;
    }
    const album = e.target.closest("[data-ph-album]");
    if (album) {
      const items = albumMap.get(album.dataset.phAlbum) || [];
      detailItems = items;
      pane("detail").innerHTML =
        '<button type="button" class="ph-back" data-ph-back><i data-lucide="chevron-left"></i><span>相簿</span></button><h2 class="ph-title">' + esc(album.dataset.phAlbum) + "</h2>" +
        '<div class="ph-days ph-detail-grid">' + items.map((r, i) => '<div class="ph-cell">' + thumb(r, i) + "</div>").join("") + "</div>";
      refreshIcons();
      showPane("detail");
      return;
    }
    if (e.target.closest("[data-ph-back]")) showPane("albums");
  });
  tabs.addEventListener("click", e => {
    const tab = e.target.closest("[data-ph-tab]");
    if (tab) showPane(tab.dataset.phTab);
  });
}
