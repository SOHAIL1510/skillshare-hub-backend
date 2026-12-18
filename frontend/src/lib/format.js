export const CATEGORY_STYLE = {
  Programming: { hue: "#8b5cf6", icon: "⌨" },
  Design: { hue: "#ec4899", icon: "✦" },
  Music: { hue: "#f59e0b", icon: "♫" },
  Languages: { hue: "#22d3ee", icon: "文" },
  Business: { hue: "#10b981", icon: "▲" },
  Fitness: { hue: "#ef4444", icon: "⚡" },
  Cooking: { hue: "#fb923c", icon: "◉" },
  Other: { hue: "#94a3b8", icon: "✳" },
};

export const categoryStyle = (c) => CATEGORY_STYLE[c] || CATEGORY_STYLE.Other;

export function formatDate(d) {
  return new Date(d).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function relativeTime(d) {
  const diff = new Date(d) - Date.now();
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  if (abs < 3600e3) return rtf.format(Math.round(diff / 60e3), "minute");
  if (abs < 86400e3) return rtf.format(Math.round(diff / 3600e3), "hour");
  return rtf.format(Math.round(diff / 86400e3), "day");
}

// Value for <input type="datetime-local"> in the user's local time zone.
export function toLocalInput(d) {
  const date = new Date(d);
  const off = date.getTimezoneOffset();
  return new Date(date.getTime() - off * 60000).toISOString().slice(0, 16);
}

export const initials = (name = "?") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
