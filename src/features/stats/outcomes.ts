import type { VisitCounts } from "./api";

export type Outcome = "redeemed" | "expired" | "cancelled" | "active";

/**
 * What became of a claim, in stack order from the baseline. Colors are the reference
 * categorical palette's first four slots in order — validated as adjacent pairs, which
 * is exactly how a stack shows them.
 */
export const OUTCOMES: { key: Outcome; label: string; color: string }[] = [
  { key: "redeemed", label: "Пришли", color: "#257de0" },
  { key: "expired", label: "Не пришли", color: "#f47230" },
  { key: "cancelled", label: "Отменили", color: "#00b894" },
  { key: "active", label: "Ещё ждут", color: "#f2a600" },
];

/** "64%" of the claims that ended one way or another; a running claim has not ended yet. */
export function shareOf(counts: VisitCounts, outcome: Outcome): string | null {
  const ended = counts.redeemed + counts.expired + counts.cancelled;
  if (ended === 0 || outcome === "active") return null;
  return `${Math.round((counts[outcome] / ended) * 100)}%`;
}
