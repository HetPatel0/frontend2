import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge class names (shadcn compatibility).
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Format a status/role string: replace _ and - with spaces, title-case.
 */
export function formatLabel(value) {
  if (!value) return "—";
  return value
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (l) => l.toUpperCase());
}

/**
 * Format a date string as a readable date (e.g. "17 Mar 2026").
 */
export function formatDate(value) {
  if (!value) return "—";
  try {
    return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(
      new Date(value)
    );
  } catch {
    return value;
  }
}

/**
 * Format a datetime string as readable date + time.
 */
export function formatDateTime(value) {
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

/**
 * Return today's date as YYYY-MM-DD string.
 */
export function getTodayString() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Map a status/role value to a CSS badge class name.
 */
export function getBadgeClass(value) {
  const v = (value || "").toLowerCase().replace("-", "_");
  if (["done", "ok", "admin"].includes(v)) return "badge badge-green";
  if (["queued", "waiting", "in_progress", "scheduled"].includes(v))
    return "badge badge-yellow";
  if (["doctor", "receptionist"].includes(v)) return "badge badge-blue";
  if (["patient"].includes(v)) return "badge badge-purple";
  if (["cancelled", "skipped"].includes(v)) return "badge badge-red";
  return "badge badge-gray";
}

/**
 * Allowed status transitions for queue entries.
 */
export function getQueueTransitions(status) {
  if (status === "waiting") return ["in-progress", "skipped"];
  if (status === "in_progress") return ["done"];
  return [];
}
