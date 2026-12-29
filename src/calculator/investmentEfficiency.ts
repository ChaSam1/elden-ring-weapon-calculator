import type { OptimizerMetrics } from "./attributeOptimizer.ts";
import { statusMetricEntries } from "./statusObjectives.ts";

export interface ReturnThresholds {
  ar: number;
  spell: number;
  status: number;
}
export const defaultReturns: ReturnThresholds = { ar: 1, spell: 1, status: 0.1 };
export function normalizeReturns(value: unknown): ReturnThresholds {
  const input = value && typeof value === "object" ? (value as Partial<ReturnThresholds>) : {};
  const threshold = (n: unknown, fallback: number) =>
    typeof n === "number" && Number.isFinite(n)
      ? Math.max(0.05, Math.min(10, Math.round(n * 20) / 20))
      : fallback;
  return {
    ar: threshold(input.ar, defaultReturns.ar),
    spell: threshold(input.spell, defaultReturns.spell),
    status: threshold(input.status, defaultReturns.status),
  };
}

// Dual casting and multiple statuses are averaged within each channel.
// Each channel is measured in level-equivalent numerical units. In AR + status,
// both channels contribute to the same level cost; do not charge that cost twice.
// Status-only objectives never charge a per-level performance cost.
export function isStatusOnly(selected: {
  useAR: boolean;
  useSpell: boolean;
  useStatus: boolean;
}): boolean {
  return selected.useStatus && !selected.useAR && !selected.useSpell;
}

export function returnUtility(
  metrics: OptimizerMetrics,
  selected: { useAR: boolean; useSpell: boolean; useStatus: boolean },
  thresholds: ReturnThresholds,
): number {
  const mean = (values: number[]) =>
    values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
  const groups: number[] = [];
  if (selected.useAR) groups.push(metrics.ar / thresholds.ar);
  if (selected.useSpell)
    groups.push(
      mean(
        [metrics.sorcery, metrics.incantation]
          .filter((value): value is number => value !== undefined)
          .map((value) => value / thresholds.spell),
      ),
    );
  if (selected.useStatus)
    groups.push(
      mean(
        statusMetricEntries
          .map(([, key]) => metrics[key])
          .filter((value): value is number => value !== undefined)
          .map((value) => value / thresholds.status),
      ),
    );
  return selected.useAR && selected.useStatus
    ? groups.reduce((sum, value) => sum + value, 0)
    : mean(groups);
}

// In a shared build keep a fixed all-99 normalization between weapons. The
// opportunity cost is subtracted in level-equivalent units BEFORE normalization.
// AR-only: exactly (AR - paid * minimum AR per point) / max AR * 100.
// Balance progress through each channel's attainable scaling range. Fixed channels
// do not compete for investment. The small mean term resolves near-equal compromises.
export function balancedStatusScore(
  metrics: OptimizerMetrics,
  floor: OptimizerMetrics,
  reference: OptimizerMetrics,
): number {
  const progress = (key: "ar" | typeof statusMetricEntries[number][1]) => {
    const span = (reference[key] ?? 0) - (floor[key] ?? 0);
    return span > 1e-9 ? (100 * ((metrics[key] ?? 0) - (floor[key] ?? 0))) / span : undefined;
  };
  const ar = progress("ar");
  const statuses = statusMetricEntries
    .map(([, key]) => progress(key))
    .filter((v): v is number => v !== undefined);
  const status = statuses.length
    ? statuses.reduce((n, v) => n + v, 0) / statuses.length
    : undefined;
  if (ar === undefined) return status ?? 0;
  if (status === undefined) return ar;
  return Math.min(ar, status) + (0.001 * (ar + status)) / 2;
}

export function netPerformance(utility: number, reference: number, paid: number): number {
  return (100 * (utility - paid)) / Math.max(1, reference);
}
