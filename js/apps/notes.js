import { hero, esc, parseDate, relTime, dateKey, refreshIcons } from "./common.js?v=5";
import { dayLabel } from "../lib/photo-groups.js?v=3";

const firstLine = text => String(text || "").split("\n").map(s => s.trim()).find(Boolean) || "";

export function renderNotes(root, items, { now = new Date() } = {}) {
  const win = document.getElementById("appWindow");
  win.querySelectorAll(".app-chrome").forEach(el => el.remove());
  const notes = items
    .map(n => ({ ...n, d: parseDate(n.updated_at || n.created_at) }))
    .sort((a, b) => (b.d || 0) - (a.d || 0));
  const categories = [...new Set(notes.map(n => n.category).filter(Boolean))];
  const pinned = notes.filter(n => n.is_pinned);
  const folders = [{ key: "all", name: "全部備忘錄", icon: "folder", list: notes }];
  if (pinned.length) folders.push({ key: "pinned", name: "已釘選", icon: "pin", list: pinned });
  for (const c of categories) folders.push({ key: "c:" + c, name: c, icon: "folder", list: notes.filter(n => n.category === c) });
  const loose = notes.filter(n => !n.category);
  if (loose.length && categories.length) folders.push({ key: "none", name: "未分類", icon: "folder", list: loose });

  let view = "folders";
  let folder = folders[0];
  let note = null;

  const noteRow = n =>
    '<article class="ap-row nt-row" role="button" tabindex="0" data-nt-note="' + esc(n.id) + '" data-date="' + dateKey(n.updated_at || n.created_at) + '"><div class="ap-main"><strong>' + esc(n.title || "未命名") + "</strong><span>" +
    esc((n.d ? relTime(n.d.toISOString(), now) + "  " : "") + firstLine(n.content)) + "</span></div>" +
    (n.is_pinned ? '<i data-lucide="pin" class="nt-pin"></i>' : "") + "</article>";

  const draw = () => {
    if (view === "folders") {
      root.innerHTML =
        '<div class="ap-page no-tabs">' + hero({ eyebrow: "NOTES", title: "備忘錄", note: notes.length + " 則備忘錄，" + pinned.length + " 則已釘選。" }) + '<div class="ap-group">' +
        folders.map(f => '<article class="ap-row nt-folder" role="button" tabindex="0" data-nt-folder="' + esc(f.key) + '"><i data-lucide="' + f.icon + '" class="nt-fico"></i><div class="ap-main"><strong>' + esc(f.name) + '</strong></div><span class="ap-meta"><span>' + f.list.length + '</span></span><i data-lucide="chevron-right" class="nt-chev"></i></article>').join("") +
        "</div></div>";
    } else if (view === "list") {
      const groups = [];
      for (const n of folder.list) {
        const label = n.is_pinned && folder.key !== "pinned" ? "已釘選" : n.d ? dayLabel(n.d, now) : "更早";
        let g = groups.find(x => x.label === label);
        if (!g) { g = { label, items: [] }; groups.push(g); }
        g.items.push(n);
      }
      groups.sort((a, b) => (a.label === "已釘選" ? -1 : b.label === "已釘選" ? 1 : 0));
      root.innerHTML =
        '<div class="ap-page no-tabs"><button type="button" class="ap-back" data-nt-back="folders"><i data-lucide="chevron-left"></i><span>備忘錄</span></button><h2 class="ap-title">' + esc(folder.name) + "</h2>" +
        (groups.length
          ? groups.map(g => '<section data-filter-group><p class="ap-label">' + esc(g.label) + '</p><div class="ap-group">' + g.items.map(noteRow).join("") + "</div></section>").join("")
          : '<p class="ap-empty">這裡沒有備忘錄。</p>') + "</div>";
    } else {
      const paras = String(note.content || "").split(/\n{2,}/).map(p => "<p>" + esc(p).replace(/\n/g, "<br>") + "</p>").join("");
      root.innerHTML =
        '<div class="ap-page no-tabs"><button type="button" class="ap-back" data-nt-back="list"><i data-lucide="chevron-left"></i><span>' + esc(folder.name) + '</span></button><h2 class="ap-title nt-note-title">' + esc(note.title || "未命名") + "</h2>" +
        '<p class="nt-meta">' + esc((note.d ? note.d.getFullYear() + "年" + (note.d.getMonth() + 1) + "月" + note.d.getDate() + "日 " : "") + (note.category ? "· " + note.category : "")) + "</p>" +
        '<div class="nt-body">' + paras + "</div>" +
        ((note.tags || []).length ? '<div class="nt-tags">' + note.tags.map(t => '<span class="ap-pill">#' + esc(t) + "</span>").join("") + "</div>" : "") + "</div>";
    }
    root.scrollTop = 0;
    refreshIcons();
  };

  const activate = e => {
    const f = e.target.closest("[data-nt-folder]");
    if (f) { folder = folders.find(x => x.key === f.dataset.ntFolder) || folders[0]; view = "list"; draw(); return; }
    const n = e.target.closest("[data-nt-note]");
    if (n) { note = notes.find(x => String(x.id) === n.dataset.ntNote); if (note) { view = "note"; draw(); } return; }
    const b = e.target.closest("[data-nt-back]");
    if (b) { view = b.dataset.ntBack; draw(); }
  };
  root.addEventListener("click", activate);
  root.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { const t = e.target.closest("[data-nt-folder],[data-nt-note]"); if (t) { e.preventDefault(); activate(e); } } });
  draw();
}
