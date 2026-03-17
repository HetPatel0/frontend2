import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge class names (shadcn compatibility). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format a status/role string: replace _ and - with spaces, title-case. */
export function formatLabel(value?: string | null): string {
  if (!value) return "—";
  return value
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (l) => l.toUpperCase());
}

/** Format a date string as a readable date (e.g. "17 Mar 2026"). */
export function formatDate(value?: string | null): string {
  if (!value) return "—";
  try {
    return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(
      new Date(value)
    );
  } catch {
    return value;
  }
}

/** Format a datetime string as readable date + time. */
export function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

/** Return today's date as YYYY-MM-DD string. */
export function getTodayString(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Map a status/role value to Tailwind badge classes. */
export function getBadgeClass(value?: string | null): string {
  const base = "inline-block px-2 py-0.5 rounded text-xs font-semibold uppercase tracking-wide";
  const v = (value || "").toLowerCase().replace("-", "_");
  if (["done", "ok", "admin"].includes(v)) return `${base} bg-green-100 text-green-800`;
  if (["queued", "waiting", "in_progress", "scheduled"].includes(v))
    return `${base} bg-yellow-100 text-yellow-800`;
  if (["doctor", "receptionist"].includes(v)) return `${base} bg-blue-100 text-blue-800`;
  if (["patient"].includes(v)) return `${base} bg-purple-100 text-purple-800`;
  if (["cancelled", "skipped"].includes(v)) return `${base} bg-red-100 text-red-800`;
  return `${base} bg-gray-100 text-gray-700`;
}

/** Allowed status transitions for queue entries. */
export function getQueueTransitions(status: string): string[] {
  if (status === "waiting") return ["in-progress", "skipped"];
  if (status === "in_progress") return ["done"];
  return [];
}
