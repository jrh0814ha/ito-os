const STORAGE_KEY = "ito-os:cc-pet";
const LINES = ["摸摸我。", "今天也有好好陪著你。", "我沒有偷懶，我在充電。", "肚子有一點空空的。", "再摸一下嘛。", "我剛剛夢到一顆草莓。"];
const BUBBLE_MS = 2600;

const SVG = `<svg class="pet-svg" viewBox="0 0 100 100" aria-hidden="true">
<ellipse cx="50" cy="92" rx="24" ry="4" fill="var(--pet-shadow)"/>
<path d="M26 46 Q24 22 38 30" fill="var(--pet-ear)"/><path d="M74 46 Q76 22 62 30" fill="var(--pet-ear)"/>
<path d="M16 66 Q16 30 50 30 Q84 30 84 66 Q84 90 50 90 Q16 90 16 66Z" fill="var(--pet-body)"/>
<ellipse class="pet-eye" cx="39" cy="63" rx="3.2" ry="4.2" fill="var(--pet-ink)"/><ellipse class="pet-eye" cx="61" cy="63" rx="3.2" ry="4.2" fill="var(--pet-ink)"/>
<path d="M46 72 Q50 75 54 72" fill="none" stroke="var(--pet-ink)" stroke-width="1.8" stroke-linecap="round"/>
<circle cx="68" cy="34" r="3.6" fill="var(--pet-dot)"/>
</svg>`;

function loadAffection() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return Math.max(0, Math.min(100, Number(saved.affection) || 12));
  } catch {
    return 12;
  }
}

function saveAffection(affection) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ affection, updatedAt: Date.now() }));
  } catch (e) {
    console.warn("pet storage", e);
  }
}

function isSleepTime(date) {
  const hour = date.getHours();
  return hour >= 23 || hour < 7;
}

export function initPet(root, { now = () => new Date() } = {}) {
  if (!root || root.dataset.ready) return;
  root.dataset.ready = "1";
  root.innerHTML = '<div class="pet-bubble" role="status" aria-live="polite"></div><button class="pet-button" type="button" aria-label="和 CC 互動">' + SVG + "</button>";
  const button = root.querySelector(".pet-button");
  const bubble = root.querySelector(".pet-bubble");

  let affection = loadAffection();
  let taps = 0;
  let timer = 0;

  const say = text => {
    bubble.textContent = text;
    bubble.classList.add("visible");
    clearTimeout(timer);
    timer = setTimeout(() => bubble.classList.remove("visible"), BUBBLE_MS);
  };

  button.classList.toggle("pet-sleeping", isSleepTime(now()));

  button.addEventListener("click", () => {
    const sleeping = isSleepTime(now());
    button.classList.toggle("pet-sleeping", sleeping);
    if (sleeping) {
      say("CC 睡著了…");
      return;
    }
    taps += 1;
    affection = Math.min(100, affection + 2);
    saveAffection(affection);
    say(LINES[(taps - 1) % LINES.length]);
    button.classList.remove("pet-hop");
    void button.offsetWidth;
    button.classList.add("pet-hop");
  });
}
