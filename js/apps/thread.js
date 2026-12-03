import { hero, esc, avatar, parseDate, refreshIcons } from "./common.js?v=5";

const when = raw => { const d = parseDate(raw); return d ? d.getFullYear() + "/" + (d.getMonth() + 1) + "/" + d.getDate() : ""; };
const empty = text => '<p class="ap-empty">' + esc(text) + "</p>";

const STRANDS = [
  { key: "memory", label: "記憶", icon: "book-open", pos: "tl" },
  { key: "world", label: "世界觀", icon: "globe", pos: "tr" },
  { key: "look", label: "外表", icon: "sparkles", pos: "bl" },
  { key: "people", label: "認識的人", icon: "users", pos: "br" },
];

export async function renderThread(root, relationships, { fetch, db } = {}) {
  const win = document.getElementById("appWindow");
  win.querySelectorAll(".app-chrome").forEach(el => el.remove());
  root.innerHTML = '<div class="ap-page no-tabs"><h2 class="ap-title">絲線</h2><p class="ap-empty">載入中…</p></div>';

  const [events, contacts, profiles, photos] = await Promise.all([
    fetch ? fetch("timeline").catch(() => []) : [],
    fetch ? fetch("contacts").catch(() => []) : [],
    fetch ? fetch("profile").catch(() => []) : [],
    db ? db.from("ito_media").select("id,caption,data_base64,mime_type,file_name,album").in("album", ["人物設定", "ITO / Appearance"]).order("created_at", { ascending: true }).limit(20).then(r => r.data || []).catch(() => []) : [],
  ]);
  if (!root.isConnected) return;

  const profile = profiles[0] || {};
  const world = profile.world_rules && typeof profile.world_rules === "object" ? profile.world_rules : {};
  const displayValue = value => Array.isArray(value) ? value.filter(Boolean).join("、") : value && typeof value === "object" ? JSON.stringify(value) : typeof value === "boolean" ? (value ? "是" : "否") : value == null ? "" : String(value);
  const worldLabels = { world_name: "世界名稱", core: "核心設定", autonomy: "自主性", language: "語言", time_zone: "時區", life_engine: "生活引擎", visual_rule: "視覺規則", canon_levels: "設定可信度", data_principles: "資料原則", identity_boundary: "角色界線", privacy_and_truth: "隱私與真實性" };
  const worldItems = Object.entries(world).map(([key, value]) => ({ title: worldLabels[key] || key, body: displayValue(value) })).filter(i => i.body);
  const look = profile.persona?.appearance || null;
  const lookLabels = { gender_presentation: "性別呈現", hair: "髮型與髮色", eyes: "眼睛", style: "穿搭風格", glasses: "眼鏡", overall: "整體氣質", lighting: "光線", body_presentation: "身形呈現", visual_consistency: "形象一致性" };
  const lookDetails = look ? Object.entries(look).filter(([key, value]) => key !== "overall" && displayValue(value)).map(([key, value]) => ({ label: lookLabels[key] || key, value: displayValue(value) })) : [];
  const hasLook = !!(look && Object.keys(look).length) || photos.length > 0;
  const nameOf = id => contacts.find(c => String(c.id) === String(id))?.name || "ITO";
  const name = profile.display_name || "ITO";

  const counts = { memory: events.length, world: worldItems.length, look: hasLook ? 1 : 0, people: contacts.length };
  const countText = k => (k === "look" ? (hasLook ? "已記錄" : "尚未記錄") : counts[k] ? counts[k] + (k === "memory" ? " 則" : k === "world" ? " 條" : " 位") : "尚未記錄");

  root.innerHTML =
    '<div class="ap-page no-tabs">' + hero({ eyebrow: "THREAD", title: "絲線", note: "組成 ITO 的記憶、世界觀、外表與認識的人。" }) +
    '<div class="th-map"><svg class="th-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="50" y1="50" x2="22" y2="24"/><line x1="50" y1="50" x2="78" y2="24"/><line x1="50" y1="50" x2="22" y2="76"/><line x1="50" y1="50" x2="78" y2="76"/></svg>' +
    '<div class="th-core"><strong>' + esc(name) + "</strong></div>" +
    STRANDS.map(s => '<button type="button" class="th-node ' + s.pos + '" data-th="' + s.key + '"><span class="th-circle"><i data-lucide="' + s.icon + '"></i></span><strong>' + s.label + "</strong><small>" + esc(countText(s.key)) + "</small></button>").join("") +
    "</div></div>";

  const sheet = document.createElement("div");
  sheet.className = "th-sheet app-chrome";
  sheet.dataset.open = "false";
  sheet.setAttribute("aria-hidden", "true");
  sheet.innerHTML = '<div class="th-backdrop" data-th-close></div><section class="th-panel" role="dialog" aria-modal="true"><div class="th-grab" aria-hidden="true"></div><header><button type="button" class="th-back" hidden aria-label="返回認識的人"><i data-lucide="chevron-left"></i></button><h3></h3><button type="button" data-th-close aria-label="關閉"><i data-lucide="x"></i></button></header><div class="th-body"></div></section>';
  win.append(sheet);
  refreshIcons();

  const body = {
    memory: () => events.length
      ? '<div class="ap-group">' + events.slice(0, 40).map(e => '<article class="ap-row"><div class="ap-main"><strong>' + esc(e.title || "") + "</strong><span>" + esc([when(e.occurred_at), e.location_label].filter(Boolean).join(" · ")) + "</span>" + (e.body ? '<p class="th-text">' + esc(e.body) + "</p>" : "") + "</div></article>").join("") + "</div>"
      : empty("尚未記錄記憶。"),
    world: () => worldItems.length
      ? '<div class="ap-group">' + worldItems.map(i => '<article class="ap-row"><div class="ap-main"><strong>' + esc(i.title || "") + "</strong>" + (i.body ? '<p class="th-text">' + esc(i.body) + "</p>" : "") + "</div></article>").join("") + "</div>"
      : empty("尚未記錄世界觀。"),
    look: () => hasLook
      ? '<div class="th-look-tools"><button type="button" data-th-upload><i data-lucide="upload"></i><span>上傳人物形象圖</span></button><input type="file" data-th-files accept="image/jpeg,image/png,image/webp" multiple hidden><small data-th-upload-status>在這裡管理 CC 與 ITO 的固定形象參考。</small></div>' +
        (photos.length ? '<div class="th-photos">' + photos.map(p => p.data_base64 && p.mime_type ? '<figure class="th-look-photo"><img src="data:' + esc(p.mime_type) + ";base64," + p.data_base64 + '" alt="' + esc(p.caption || "") + '" draggable="false"><figcaption>' + esc(p.caption || p.file_name || "") + '</figcaption></figure>' : "").join("") + "</div>" : "") +
        (look?.overall ? '<p class="th-summary">' + esc(look.overall) + "</p>" : "") +
        (lookDetails.length ? '<div class="ap-group">' + lookDetails.map(d => '<article class="ap-row"><div class="ap-main"><strong>' + esc(d.label || "") + "</strong><span>" + esc(d.value || "") + "</span></div></article>").join("") + "</div>" : "")
      : empty("尚未記錄外表。"),
    people: () => (contacts.length
      ? '<div class="ap-group">' + contacts.map(c => '<article class="ap-row th-person-row" role="button" tabindex="0" data-th-person="' + esc(c.id) + '">' + avatar(c.name) + '<div class="ap-main"><strong>' + esc(c.name || "") + "</strong><span>" + esc(c.relationship || "") + '</span></div><i data-lucide="chevron-right" class="th-chev"></i></article>').join("") + "</div>"
      : empty("尚未記錄認識的人。")),
  };


  const listText = v => (Array.isArray(v) ? v.filter(Boolean).join("、") : v ? String(v) : "");
  const personHtml = id => {
    const c = contacts.find(x => String(x.id) === String(id));
    if (!c) return "";
    const pr = c.profile && typeof c.profile === "object" ? c.profile : {};
    const rows = [["身分", pr.role], ["簡介", pr.description], ["個性", pr.personality], ["相處", pr.interaction_note], ["偏好", listText(pr.known_preferences)]]
      .filter(([, v]) => v)
      .map(([k, v]) => '<article class="ap-row th-field"><div class="ap-main"><strong>' + esc(k) + '</strong><p class="th-text">' + esc(v) + "</p></div></article>").join("");
    const interests = Array.isArray(pr.interests) ? pr.interests.filter(Boolean) : [];
    const rels = relationships.filter(r => String(r.from_contact_id) === String(id) || String(r.to_contact_id) === String(id));
    const shared = events.filter(e => Array.isArray(e.participants) && e.participants.map(String).includes(String(id)));
    return '<div class="th-person">' + avatar(c.name, "big") + "<h4>" + esc(c.name || "") + '</h4><span class="ap-pill">' + esc(c.relationship || "") + "</span></div>" +
      (rows ? '<div class="ap-group">' + rows + "</div>" : "") +
      (interests.length ? '<p class="ap-label">興趣</p><div class="th-tags">' + interests.map(t => '<span class="ap-pill">' + esc(t) + "</span>").join("") + "</div>" : "") +
      '<p class="ap-label">關係</p><div class="ap-group"><article class="ap-row"><div class="ap-main"><strong>' + esc("與 " + name) + "</strong><span>" + esc(c.relationship || "尚未記錄") + "</span></div></article>" +
      rels.map(r => {
        const from = String(r.from_contact_id) === String(id);
        const other = from ? (r.to_contact_id ? nameOf(r.to_contact_id) : name) : (r.from_contact_id ? nameOf(r.from_contact_id) : name);
        const strength = Number(r.strength);
        return '<article class="ap-row"><div class="ap-main"><strong>' + esc((from ? "對 " : "來自 ") + other) + "</strong><span>" + esc([r.relationship_type, r.description].filter(Boolean).join(" · ")) + "</span>" +
          (Number.isFinite(strength) && r.strength != null ? '<div class="th-strength"><i style="width:' + Math.max(0, Math.min(100, strength)) + '%"></i></div>' : "") + "</div></article>";
      }).join("") + "</div>" +
      '<p class="ap-label">共同經歷</p>' +
      (shared.length
        ? '<div class="ap-group">' + shared.map(e => '<article class="ap-row"><div class="ap-main"><strong>' + esc(e.title || "") + "</strong><span>" + esc([when(e.occurred_at), e.location_label].filter(Boolean).join(" · ")) + "</span>" + (e.body ? '<p class="th-text">' + esc(e.body) + "</p>" : "") + "</div></article>").join("") + "</div>"
        : empty("還沒有記錄共同經歷。"));
  };

  const open = key => {
    const s = STRANDS.find(x => x.key === key);
    sheet.querySelector("h3").textContent = s.label;
    sheet.querySelector(".th-back").hidden = true;
    sheet.querySelector(".th-body").innerHTML = body[key]();
    sheet.dataset.open = "true";
    sheet.setAttribute("aria-hidden", "false");
    sheet.querySelector(".th-body").scrollTop = 0;
    refreshIcons();
  };
  const close = () => { sheet.dataset.open = "false"; sheet.setAttribute("aria-hidden", "true"); };
  const openPerson = id => {
    const c = contacts.find(x => String(x.id) === String(id));
    if (!c) return;
    sheet.querySelector("h3").textContent = c.name || "";
    sheet.querySelector(".th-back").hidden = false;
    const b = sheet.querySelector(".th-body");
    b.innerHTML = personHtml(id);
    b.scrollTop = 0;
    refreshIcons();
  };
  sheet.addEventListener("change", async e => {
    const input = e.target.closest("[data-th-files]");
    if (!input || !input.files?.length) return;
    const status = sheet.querySelector("[data-th-upload-status]");
    const button = sheet.querySelector("[data-th-upload]");
    button.disabled = true;
    let saved = 0;
    try {
      for (const file of [...input.files]) {
        if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error(file.name + "：只接受 JPEG、PNG 或 WebP。");
        if (file.size > 6000000) throw new Error(file.name + "：檔案超過 6 MB。");
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error("讀取檔案失敗"));
          reader.readAsDataURL(file);
        });
        const isCC = /cc|月白金/i.test(file.name);
        await window.itoApi.create("ito_media", {
          data_base64: String(dataUrl).split(",")[1],
          mime_type: file.type,
          file_name: file.name,
          album: "人物設定",
          caption: isCC ? "CC｜月白金角色形象定稿" : "ITO｜沈予川角色形象定稿",
          taken_at: new Date().toISOString(),
          storage_backend: "base64",
          is_private: true,
          canon_status: "confirmed_in_chat",
          source: "user_uploaded_reference",
          metadata: { asset_type: "character_reference", character: isCC ? "CC" : "ITO", original_filename: file.name }
        });
        saved++;
        status.textContent = "已保存 " + saved + " / " + input.files.length + " 張…";
      }
      status.textContent = "已保存 " + saved + " 張人物設定圖。";
      setTimeout(() => location.reload(), 900);
    } catch (error) {
      status.textContent = "匯入中斷：" + (error?.message || "未知錯誤") + "（已保存 " + saved + " 張）";
    } finally {
      button.disabled = false;
      input.value = "";
    }
  });
  root.addEventListener("click", e => { const n = e.target.closest("[data-th]"); if (n) open(n.dataset.th); });

  sheet.addEventListener("click", e => {
    if (e.target.closest("[data-th-close]")) { close(); return; }
    if (e.target.closest(".th-back")) { open("people"); return; }
    const p = e.target.closest("[data-th-person]");
    if (p) openPerson(p.dataset.thPerson);
  });
  sheet.addEventListener("keydown", e => {
    const p = e.target.closest("[data-th-person]");
    if (p && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openPerson(p.dataset.thPerson); }
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && sheet.isConnected) close(); });
  let y = null;
  sheet.querySelector(".th-panel").addEventListener("pointerdown", e => { y = e.target.closest(".th-grab,header") ? e.clientY : null; });
  sheet.querySelector(".th-panel").addEventListener("pointerup", e => { if (y !== null && e.clientY - y > 60) close(); y = null; });
}
