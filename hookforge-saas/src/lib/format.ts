import type { GenerationStatus } from "@/lib/types";

export const STATUS_STYLES: Record<GenerationStatus, { label: string; className: string }> = {
  draft: { label: "Draft", className: "bg-zinc-500/15 text-zinc-300 border-zinc-500/20" },
  scheduled: { label: "Scheduled", className: "bg-sky-500/15 text-sky-300 border-sky-500/20" },
  published: { label: "Published", className: "bg-emerald-500/15 text-emerald-300 border-emerald-500/20" },
};

export function timeAgo(iso: string): string {
  const seconds = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  const units: [number, string][] = [
    [31536000, "y"],
    [2592000, "mo"],
    [604800, "w"],
    [86400, "d"],
    [3600, "h"],
    [60, "m"],
  ];
  for (const [size, label] of units) {
    if (seconds >= size) return `${Math.floor(seconds / size)}${label} ago`;
  }
  return "just now";
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
