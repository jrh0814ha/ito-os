export function resolveTheme(stored, systemDark) {
  if (stored === "dark" || stored === "light") return stored;
  return systemDark ? "dark" : "light";
}
