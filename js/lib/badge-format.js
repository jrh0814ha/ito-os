export function formatBadgeCount(count) {
  const n = Math.floor(Number(count));
  if (!Number.isFinite(n) || n <= 0) return "";
  return n > 99 ? "99+" : String(n);
}
