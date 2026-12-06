import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Formats a backend probability (0–1) for display. Display only — no modelling. */
export function pct(value: number, digits = 0) {
  return `${(value * 100).toFixed(digits)}%`;
}

/** Formats a backend-supplied percentage-point delta. */
export function pp(value: number, digits = 1) {
  if (value !== 0 && Math.abs(value) < 10 ** -digits) digits = Math.max(digits, 3);
  const sign = value > 0 ? "+" : value < 0 ? "−" : "±";
  const magnitude = Math.abs(value);
  const rounded = magnitude.toFixed(digits);
  return `${sign}${value !== 0 && Number(rounded) === 0 ? magnitude.toPrecision(3) : rounded} pp`;
}

export function timeAgo(iso: string | null, now = Date.now()) {
  if (!iso || !Number.isFinite(Date.parse(iso))) return "time unavailable";
  const diff = Math.max(0, now - new Date(iso).getTime());
  const s = Math.round(diff / 1000);
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return new Date(iso).toLocaleDateString();
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}
