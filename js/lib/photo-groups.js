const WEEKDAYS = ["週日", "週一", "週二", "週三", "週四", "週五", "週六"];

const pad = n => String(n).padStart(2, "0");
const dayKey = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export function dayLabel(date, now) {
  const diff = Math.round((startOfDay(now) - startOfDay(date)) / 86400000);
  if (diff === 0) return "今天";
  if (diff === 1) return "昨天";
  const md = (date.getMonth() + 1) + "月" + date.getDate() + "日 " + WEEKDAYS[date.getDay()];
  return date.getFullYear() === now.getFullYear() ? md : date.getFullYear() + "年" + md;
}

function photoDate(row) {
  const raw = row.taken_at || row.created_at;
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function groupPhotosByDay(rows, now) {
  const dated = [];
  const unknown = [];
  for (const row of rows) {
    const d = photoDate(row);
    if (d) dated.push({ row, d });
    else unknown.push(row);
  }
  dated.sort((a, b) => b.d - a.d);

  const groups = [];
  for (const { row, d } of dated) {
    const key = dayKey(d);
    let group = groups[groups.length - 1];
    if (!group || group.key !== key) {
      group = { key, label: dayLabel(d, now), items: [] };
      groups.push(group);
    }
    group.items.push(row);
  }
  if (unknown.length) groups.push({ key: "unknown", label: "未註明日期", items: unknown });
  return groups;
}
