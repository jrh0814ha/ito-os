import { hero, esc, avatar, relTime, timeText, parseDate, dateKey, refreshIcons } from "./common.js?v=5";
import { dayLabel } from "../lib/photo-groups.js?v=3";

const SELF = "ITO";

function conversations(items) {
  const map = new Map();
  for (const m of items) {
    const key = m.conversation_key || [m.sender_name, m.recipient_name].sort().join("-");
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(m);
  }
  return [...map.entries()]
    .map(([key, list]) => {
      list.sort((a, b) => new Date(a.sent_at) - new Date(b.sent_at));
      const last = list[list.length - 1];
      const people = [...new Set(list.flatMap(m => [m.sender_name, m.recipient_name]).filter(Boolean).filter(n => n !== SELF))];
      return { key, list, last, people, title: people.join("、") || (last.is_group ? "群組對話" : "私人對話"), isGroup: !!last.is_group };
    })
    .sort((a, b) => new Date(b.last.sent_at) - new Date(a.last.sent_at));
}

function bubbles(chat, now) {
  let day = "";
  return chat.list
    .map(m => {
      const d = parseDate(m.sent_at);
      const label = d ? dayLabel(d, now) : "";
      const divider = label && label !== day ? '<div class="ms-day"><span>' + esc(label) + "</span></div>" : "";
      day = label || day;
      const mine = m.sender_name === SELF;
      return divider +
        '<div class="ms-msg ' + (mine ? "mine" : "theirs") + '">' +
        (!mine && chat.isGroup ? '<small class="ms-name">' + esc(m.sender_name || "") + "</small>" : "") +
        '<p class="ms-bubble">' + esc(m.content || "") + '</p><time>' + esc(timeText(m.sent_at)) + "</time></div>";
    })
    .join("");
}

export function renderMessages(root, items, { now = new Date() } = {}) {
  const win = document.getElementById("appWindow");
  win.querySelectorAll(".app-chrome").forEach(el => el.remove());
  const chats = conversations(items);

  root.innerHTML =
    '<div class="ap-page no-tabs">' + hero({ eyebrow: "MESSAGES", title: "聊天", note: chats.length + " 個對話，最近一則 " + (chats[0] ? relTime(chats[0].last.sent_at, now) : "—") + "。" }) +
    (chats.length
      ? '<div class="ap-group">' +
        chats
          .map(c =>
            '<article class="ap-row ms-chat" role="button" tabindex="0" data-ms-key="' + esc(c.key) + '" data-date="' + dateKey(c.last.sent_at) + '">' +
            (c.isGroup ? '<span class="ap-avatar" data-tone="2"><i data-lucide="users"></i></span>' : avatar(c.title)) +
            '<div class="ap-main"><strong>' + esc(c.title) + (c.isGroup ? ' <span class="ap-pill">群組</span>' : "") + "</strong><span>" +
            esc((c.last.sender_name === SELF ? "我：" : c.isGroup ? (c.last.sender_name || "") + "：" : "") + (c.last.content || "")) +
            '</span></div><div class="ap-meta"><span>' + esc(relTime(c.last.sent_at, now)) + "</span></div></article>"
          )
          .join("") +
        "</div>"
      : '<p class="ap-empty">還沒有聊天。</p>') +
    "</div>";

  const room = document.createElement("div");
  room.className = "ms-room app-chrome";
  room.setAttribute("role", "dialog");
  room.setAttribute("aria-hidden", "true");
  room.innerHTML =
    '<header class="ms-room-head"><button type="button" class="chat-room-back" aria-label="返回聊天列表"><i data-lucide="chevron-left"></i><span>聊天</span></button><div class="ms-room-title"><strong></strong><small></small></div><span class="ms-room-spacer"></span></header><div class="ms-bubbles"></div>';
  win.append(room);
  refreshIcons();

  const open = key => {
    const chat = chats.find(c => c.key === key);
    if (!chat) return;
    room.querySelector(".ms-room-title strong").textContent = chat.title;
    room.querySelector(".ms-room-title small").textContent = chat.list.length + " 則訊息" + (chat.isGroup ? " · " + (chat.people.length + 1) + " 人" : "");
    const area = room.querySelector(".ms-bubbles");
    area.innerHTML = bubbles(chat, now);
    room.classList.add("open");
    room.setAttribute("aria-hidden", "false");
    area.scrollTop = area.scrollHeight;
  };
  const close = () => {
    room.classList.remove("open");
    room.setAttribute("aria-hidden", "true");
  };
  room.querySelector(".chat-room-back").addEventListener("click", close);
  root.addEventListener("click", e => {
    const row = e.target.closest("[data-ms-key]");
    if (row) open(row.dataset.msKey);
  });
  root.addEventListener("keydown", e => {
    const row = e.target.closest("[data-ms-key]");
    if (row && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      open(row.dataset.msKey);
    }
  });
}
