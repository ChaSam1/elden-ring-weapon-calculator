import { allAttributes, type Attributes } from "./attributes.ts";
import { allocationTotal, compareBuildScores, searchSharedBuild } from "./sharedBuildSearch.ts";

// Fixed, nonnegative performance percentages, grouped in strict priority order.
// Each tier first maximizes its weakest weapon, then its geometric mean.
export function buildBalanceScores(
  values: readonly number[],
  groups: readonly (readonly number[])[],
  signed = false,
): number[] {
  return groups.flatMap((group) => {
    const v = group.map((i) => (signed ? values[i] : Math.max(0, values[i])));
    const minimum = Math.min(...v);
    const mean = signed
      ? v.reduce((n, x) => n + x, 0) / v.length
      : v.some((x) => x === 0)
      ? 0
      : Math.exp(v.reduce((n, x) => n + Math.log(x), 0) / v.length);
    return [minimum, mean];
  });
}
interface BalanceOptions {
  minimums: Attributes;
  maximums: Attributes;
  current: Attributes;
  extra: number;
  additive: boolean;
  active: readonly (keyof Attributes)[];
  evaluate: (stats: Attributes) => number[];
  groups: readonly (readonly number[])[];
  progress?: (checked: number) => void;
  signed?: boolean;
}
const EPS = 1e-7; // conservative padding for floating-point upper bounds
const distance = (a: Attributes, b: Attributes) =>
  allAttributes.reduce((n, k) => n + Math.abs(a[k] - b[k]), 0);
export function searchBalancedBuild(options: BalanceOptions) {
  const {
    minimums,
    maximums,
    current,
    extra,
    additive,
    evaluate,
    groups,
    progress,
    signed = false,
  } = options;
  const score = (stats: Attributes) => buildBalanceScores(evaluate(stats), groups, signed);
  if (!additive) return searchSharedBuild({ ...options, evaluate: score });
  // Singleton tiers are monotone in their one weapon objective, so retain DP.
  if (groups.every((g) => g.length === 1)) {
    const r = searchSharedBuild({
      ...options,
      evaluate: (s) => {
        const v = evaluate(s);
        return groups.map((g) => v[g[0]]);
      },
    });
    return { ...r, scores: score(r.stats) };
  }
  // A tier's min/mean is not additive even when all individual channels are.
  // Use the old exact additive solver as a legal incumbent, then bound the
  // search using each individual weapon's best remaining gain for each budget.
  const seed = searchSharedBuild({
    ...options,
    evaluate: (s) => {
      const v = evaluate(s);
      return groups.map((g) => g.reduce((n, i) => n + v[i], 0) / g.length);
    },
  });
  let best = { stats: seed.stats, scores: score(seed.stats) },
    checked = seed.checked;
  const legal = (s: Attributes) =>
    allAttributes.every((a) => s[a] >= minimums[a] && s[a] <= maximums[a]) &&
    allocationTotal(s) - allocationTotal(minimums) <= extra;
  const record = (stats: Attributes, scores: number[]) => {
    const c = compareBuildScores(scores, best.scores);
    if (
      c > 0 ||
      (c === 0 &&
        (allocationTotal(stats) < allocationTotal(best.stats) ||
          (allocationTotal(stats) === allocationTotal(best.stats) &&
            distance(stats, current) < distance(best.stats, current))))
    )
      best = { stats: { ...stats }, scores: [...scores] };
  };
  if (legal(current)) record(current, score(current));
  const base = evaluate(minimums);
  if (base.some((v) => !Number.isFinite(v))) throw Error("Invalid balanced objective data.");
  const axes = allAttributes
    .map((a) => ({
      a,
      gains: Array.from({ length: Math.min(extra, maximums[a] - minimums[a]) + 1 }, (_, k) =>
        evaluate({ ...minimums, [a]: minimums[a] + k }).map((v, i) => v - base[i]),
      ),
    }))
    .filter((axis) => axis.gains.some((v) => v.some((x) => x !== 0)));
  // Suffix maximum for each weapon, independently: every feasible completion
  // is componentwise <= this optimistic vector. Min and arithmetic mean are monotone for signed outputs; min and
  // geometric mean are monotone for nonnegative outputs. Pruning is safe.
  const suffix: number[][][] = Array.from({ length: axes.length + 1 }, () => []);
  suffix[axes.length] = Array.from({ length: extra + 1 }, () => base.map(() => 0));
  for (let i = axes.length - 1; i >= 0; i--) {
    const gains = axes[i].gains;
    suffix[i] = Array.from({ length: extra + 1 }, (_, left) =>
      base.map((_, w) => {
        let hi = -Infinity;
        for (let k = 0; k < gains.length && k <= left; k++)
          hi = Math.max(hi, gains[k][w] + suffix[i + 1][left - k][w]);
        return hi;
      }),
    );
  }
  const stats = { ...minimums };
  const visit = (i: number, left: number, values: number[]) => {
    checked++;
    if (checked % 8192 === 0) progress?.(checked);
    const upper = buildBalanceScores(
      values.map((v, w) => v + suffix[i][left][w] + EPS),
      groups,
      signed,
    );
    if (compareBuildScores(upper, best.scores) < 0) return;
    if (i === axes.length) {
      const predicted = buildBalanceScores(values, groups, signed);
      // Re-evaluate close contenders with the actual engine (not just sums).
      if (
        predicted.every(Number.isFinite) &&
        compareBuildScores(
          predicted.map((v) => v + EPS),
          best.scores,
        ) >= 0
      )
        record(stats, score(stats));
      return;
    }
    const { a, gains } = axes[i];
    const limit = Math.min(left, gains.length - 1),
      preferred = Math.min(limit, Math.max(0, best.stats[a] - minimums[a]));
    const order = Array.from({ length: limit + 1 }, (_, k) => k).sort(
      (x, y) => Math.abs(x - preferred) - Math.abs(y - preferred) || x - y,
    );
    for (const k of order) {
      stats[a] = minimums[a] + k;
      visit(
        i + 1,
        left - k,
        values.map((v, w) => v + gains[k][w]),
      );
    }
    stats[a] = minimums[a];
  };
  visit(0, extra, base);
  if (!legal(best.stats) || best.scores.some((v) => !Number.isFinite(v)))
    throw Error("Invalid balanced allocation.");
  return { ...best, checked, method: "bounded balance search" as const };
}

// Conditional additive components, projected through a componentwise monotone objective.
// Each Arcane slice has its own suffix bounds; no assumption of additive final scores.
export function searchConditionalBuild(
  options: BalanceOptions & {
    components: (stats: Attributes) => number[];
    project: (values: number[]) => number[];
  },
) {
  const {
    minimums,
    maximums,
    current,
    extra,
    active,
    components,
    project,
    groups,
    signed,
    progress,
  } = options;
  const score = (s: Attributes) => buildBalanceScores(options.evaluate(s), groups, signed);
  let best = { stats: { ...minimums }, scores: score(minimums) },
    checked = 0;
  const record = (s: Attributes) => {
    const scores = score(s),
      c = compareBuildScores(scores, best.scores);
    if (
      c > 0 ||
      (c === 0 &&
        (allocationTotal(s) < allocationTotal(best.stats) ||
          (allocationTotal(s) === allocationTotal(best.stats) &&
            distance(s, current) < distance(best.stats, current))))
    )
      best = { stats: { ...s }, scores };
  };
  if (
    allAttributes.every((a) => current[a] >= minimums[a] && current[a] <= maximums[a]) &&
    allocationTotal(current) - allocationTotal(minimums) <= extra
  )
    record(current);
  const arcLimit = active.includes("arc") ? Math.min(extra, maximums.arc - minimums.arc) : 0;
  for (let arc = 0; arc <= arcLimit; arc++) {
    const stats = { ...minimums, arc: minimums.arc + arc },
      budget = extra - arc;
    const base = components(stats);
    const axes = active
      .filter((a) => a !== "arc")
      .map((a) => ({
        a,
        gains: Array.from({ length: Math.min(budget, maximums[a] - minimums[a]) + 1 }, (_, k) =>
          components({ ...stats, [a]: minimums[a] + k }).map((v, i) => v - base[i]),
        ),
      }));
    const suffix: number[][][] = Array.from({ length: axes.length + 1 }, () => []);
    suffix[axes.length] = Array.from({ length: budget + 1 }, () => base.map(() => 0));
    for (let i = axes.length - 1; i >= 0; i--) {
      const gains = axes[i].gains;
      suffix[i] = Array.from({ length: budget + 1 }, (_, left) =>
        base.map((_, j) => {
          let hi = -Infinity;
          for (let k = 0; k < gains.length && k <= left; k++)
            hi = Math.max(hi, gains[k][j] + suffix[i + 1][left - k][j]);
          return hi;
        }),
      );
    }
    const visit = (i: number, left: number, values: number[]) => {
      checked++;
      if (checked % 8192 === 0) progress?.(checked);
      const upper = buildBalanceScores(
        project(values.map((v, j) => v + suffix[i][left][j] + EPS)),
        groups,
        signed,
      );
      if (compareBuildScores(upper, best.scores) < 0) return;
      if (i === axes.length) {
        const predicted = buildBalanceScores(project(values), groups, signed);
        if (
          compareBuildScores(
            predicted.map((v) => v + EPS),
            best.scores,
          ) >= 0
        )
          record(stats);
        return;
      }
      const { a, gains } = axes[i];
      const limit = Math.min(left, gains.length - 1);
      const preferred = Math.min(limit, Math.max(0, best.stats[a] - minimums[a]));
      const order = Array.from({ length: limit + 1 }, (_, k) => k).sort(
        (x, y) => Math.abs(x - preferred) - Math.abs(y - preferred) || x - y,
      );
      for (const k of order) {
        stats[a] = minimums[a] + k;
        visit(
          i + 1,
          left - k,
          values.map((v, j) => v + gains[k][j]),
        );
      }
      stats[a] = minimums[a];
    };
    visit(0, budget, base);
  }
  return { ...best, checked, method: "bounded balance search" as const };
}
