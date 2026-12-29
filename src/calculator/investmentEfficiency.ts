import type { OptimizerMetrics } from "./attributeOptimizer.ts";
import { statusMetricEntries } from "./statusObjectives.ts";

export interface ReturnThresholds {
  ar: number;
  spell: number;
  status: number;
}
export const defaultReturns: ReturnThresholds = { ar: 1, spell: 1, status: 1 };
export function normalizeReturns(value: unknown): ReturnThresholds {
  const input = value && typeof value === "object" ? (value as Partial<ReturnThresholds>) : {};
  const threshold = (n: unknown) =>
    typeof n === "number" && Number.isFinite(n)
      ? Math.max(0.05, Math.min(10, Math.round(n * 20) / 20))
      : 1;
  return {
    ar: threshold(input.ar),
    spell: threshold(input.spell),
    status: threshold(input.status),
  };
}

// Each group has equal weight. Dual casting and multiple statuses are averaged
// within their group. Divide each numerical metric by its own price per level;
// do not divide by the weapon's AR or use a percentage loss tolerance.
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
  return mean(groups);
}

// In a shared build keep a fixed all-99 normalization between weapons. The
// opportunity cost is subtracted in level-equivalent units BEFORE normalization.
// AR-only: exactly (AR - paid * minimum AR per point) / max AR * 100.
export function netPerformance(utility: number, reference: number, paid: number): number {
  return (100 * (utility - paid)) / Math.max(1, reference);
}
