export const POP_DAY_CUTOFF_HOUR = 4;

export function popDayDate(dateStr: string | Date): Date {
  const d = typeof dateStr === "string" ? new Date(dateStr) : new Date(dateStr);
  const shifted = new Date(d);
  if (shifted.getHours() < POP_DAY_CUTOFF_HOUR) {
    shifted.setDate(shifted.getDate() - 1);
  }
  return new Date(shifted.getFullYear(), shifted.getMonth(), shifted.getDate());
}

export function popDayKey(dateStr: string | Date): string {
  const d = popDayDate(dateStr);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function isSamePopDay(a: string | Date, b: string | Date): boolean {
  return popDayKey(a) === popDayKey(b);
}

export function dailyIntakeColor(count: number): {
  label: string;
  emoji: string;
  classes: string;
  ring: string;
} {
  if (count <= 1) {
    return {
      label: "0-1 pops",
      emoji: "🟢",
      classes: "bg-green-100 text-green-700 border-green-200",
      ring: "ring-green-200",
    };
  }
  if (count === 2) {
    return {
      label: "2 pops",
      emoji: "🟡",
      classes: "bg-yellow-100 text-yellow-700 border-yellow-200",
      ring: "ring-yellow-200",
    };
  }
  return {
    label: `${count} pops`,
    emoji: "🔴",
    classes: "bg-red-100 text-red-700 border-red-200",
    ring: "ring-red-200",
  };
}

export function generateFriendCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function formatDay(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatTime(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function isSameLocalDay(a: string, b: Date): boolean {
  // Pop day starts at 4:00am (late-night pops count as previous day).
  return isSamePopDay(a, b);
}

export function dayName(index: number): string {
  return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][index] ?? "";
}

export function hourLabel(hour: number): string {
  const h = hour % 12 === 0 ? 12 : hour % 12;
  const ampm = hour < 12 ? "AM" : "PM";
  return `${h} ${ampm}`;
}

export function titleCase(s: string): string {
  return s.trim().replace(/\s+/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

export function isHomeLocation(name: string | null | undefined): boolean {
  return (name ?? "").trim().toLowerCase() === "home";
}

export function popDisplayName(flavor: string, edition?: string | null): string {
  const base = (flavor || "").toLowerCase();
  const ed = (edition || "").trim().toLowerCase();
  return ed ? `${base} (${ed})` : base;
}

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

export function toLocalDateTimeInputValue(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

