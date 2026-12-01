import { hero, esc, parseDate, dateKey, refreshIcons } from "./common.js?v=5";

const STATUS = { active: "進行中", paused: "暫停", completed: "已完成", archived: "封存" };
const pct = p => Math.max(0, Math.min(100, Number(p) || 0));
const when = raw => { const d = parseDate(raw); return d ? d.getFullYear() + "/" + (d.getMonth() + 1) + "/" + d.getDate() : ""; };

function ring(p, size = 46) {
  const r = (size - 6) / 2, c = 2 * Math.PI * r;
  return '<svg class="wk-ring" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + " " + size + '" aria-hidden="true"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="var(--ios-line)" stroke-width="3"/><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="var(--ios-accent)" stroke-width="3" stroke-linecap="round" stroke-dasharray="' + (c * pct(p)) / 100 + " " + c + '" transform="rotate(-90 ' + size / 2 + " " + size / 2 + ')"/></svg>';
}

function linked(project, e) {
  const m = e.metadata || {};
  const direct = m.project_id === project.id || m.projectId === project.id || m.project_title === project.title || m.project === project.title;
  const global = !m.project_id && !m.projectId && !m.project_title && !m.project && m.scope === "ITO OS project decisions" && project.title === "ITO OS";
  return direct || global;
}

export function renderWork(root, items, { db } = {}) {
  const win = document.getElementById("appWindow");
  win.querySelectorAll(".app-chrome").forEach(el => el.remove());
  const projects = [...items].sort((a, b) => (parseDate(b.updated_at) || 0) - (parseDate(a.updated_at) || 0));

  const list = () => {
    root.innerHTML =
      '<div class="ap-page no-tabs">' + hero({ eyebrow: "WORK", title: "工作", stats: [{ value: projects.length, label: "專案" }, { value: projects.filter(p => p.status === "active").length, label: "進行中" }, { value: (projects.length ? Math.round(projects.reduce((s, p) => s + pct(p.progress), 0) / projects.length) : 0) + "%", label: "平均進度" }] }) +
      (projects.length
        ? '<div class="ap-group">' +
          projects.map(p => '<article class="ap-row wk-row" role="button" tabindex="0" data-wk-open="' + esc(p.id) + '" data-date="' + dateKey(p.updated_at) + '">' + ring(p.progress) +
            '<div class="ap-main"><strong>' + esc(p.title) + "</strong><span>" + esc(p.description || "") + '</span></div><div class="ap-meta"><span class="ap-pill">' + esc(STATUS[p.status] || p.status || "") + "</span>" + (p.due_at ? "<span>" + esc(when(p.due_at)) + "</span>" : "") + "</div></article>").join("") +
          "</div>"
        : '<p class="ap-empty">目前沒有專案。</p>') + "</div>";
    refreshIcons();
  };

  const detail = async id => {
    const p = projects.find(x => String(x.id) === String(id));
    if (!p) return;
    root.innerHTML =
      '<div class="ap-page no-tabs"><button type="button" class="ap-back" data-wk-back><i data-lucide="chevron-left"></i><span>工作</span></button>' +
      '<div class="wk-hero">' + ring(p.progress, 84) + '<div><h2>' + esc(p.title) + "</h2><p>" + esc(p.description || "") + "</p></div></div>" +
      '<div class="wk-pills"><span class="ap-pill">' + esc(STATUS[p.status] || p.status || "") + '</span><span class="ap-pill">' + pct(p.progress) + "% 完成</span>" +
      (p.priority ? '<span class="ap-pill">' + esc(p.priority) + "</span>" : "") + (p.due_at ? '<span class="ap-pill">截止 ' + esc(when(p.due_at)) + "</span>" : "") + "</div>" +
      '<p class="ap-label">近期活動與決策</p><div class="wk-activity"><p class="ap-empty">載入中…</p></div></div>';
    refreshIcons();
    let events = [];
    let failed = false;
    try {
      const r = await db.from("ito_events").select("*").order("occurred_at", { ascending: false }).limit(100);
      if (r.error) failed = true; else events = (r.data || []).filter(e => linked(p, e));
    } catch { failed = true; }
    const box = root.querySelector(".wk-activity");
    if (!box) return;
    box.innerHTML = failed
      ? '<p class="ap-empty">無法讀取專案明細。</p>'
      : events.length
        ? '<div class="ap-group">' + events.map(e => '<article class="ap-row wk-ev"><div class="ap-main"><strong>' + esc(e.title) + "</strong><span>" + esc(when(e.occurred_at) + " · " + (e.event_type || "")) + "</span>" + (e.body ? '<p class="wk-body">' + esc(e.body) + "</p>" : "") + "</div></article>").join("") + "</div>"
        : '<p class="ap-empty">這個專案目前還沒有任務、決策或更新紀錄。</p>';
  };

  root.addEventListener("click", e => {
    const o = e.target.closest("[data-wk-open]");
    if (o) { detail(o.dataset.wkOpen); return; }
    if (e.target.closest("[data-wk-back]")) list();
  });
  root.addEventListener("keydown", e => {
    const o = e.target.closest("[data-wk-open]");
    if (o && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); detail(o.dataset.wkOpen); }
  });
  list();
}
