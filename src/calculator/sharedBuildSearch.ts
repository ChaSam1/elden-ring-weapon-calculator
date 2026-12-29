import { allAttributes, type Attributes } from "./attributes.ts";

const EPS = 1e-9;
export const allocationTotal = (a: Attributes) => allAttributes.reduce((n, k) => n + a[k], 0);
const distance = (a: Attributes, b: Attributes) =>
  allAttributes.reduce((n, k) => n + Math.abs(a[k] - b[k]), 0);
// Priority tiers are lexicographic: lower tiers cannot trade away a higher tier.
export function compareBuildScores(a: readonly number[], b: readonly number[]): number {
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > EPS) return a[i] > b[i] ? 1 : -1;
  return 0;
}
interface Candidate {
  stats: Attributes;
  scores: number[];
}
interface SearchOptions {
  minimums: Attributes;
  maximums: Attributes;
  current: Attributes;
  extra: number;
  additive: boolean;
  active: readonly (keyof Attributes)[];
  evaluate: (stats: Attributes) => number[];
  progress?: (checked: number) => void;
}
export function searchSharedBuild({
  minimums,
  maximums,
  current,
  extra,
  additive,
  active,
  evaluate,
  progress,
}: SearchOptions) {
  const base = evaluate(minimums);
  let best: Candidate | undefined,
    checked = 0;
  const evaluateChecked = (stats: Attributes) => {
    const scores = evaluate(stats);
    if (scores.length !== base.length || scores.some((v) => !Number.isFinite(v)))
      throw Error("Invalid objective data.");
    return scores;
  };
  const better = (a: Candidate, b: Candidate | undefined) => {
    if (!b) return true;
    const c = compareBuildScores(a.scores, b.scores);
    return (
      c > 0 ||
      (c === 0 &&
        (allocationTotal(a.stats) < allocationTotal(b.stats) ||
          (allocationTotal(a.stats) === allocationTotal(b.stats) &&
            distance(a.stats, current) < distance(b.stats, current))))
    );
  };
  const record = (c: Candidate) => {
    if (better(c, best)) best = { stats: { ...c.stats }, scores: [...c.scores] };
  };
  const tick = () => {
    checked++;
    if (checked % 8192 === 0) progress?.(checked);
  };
  if (extra < 0 || !Number.isInteger(extra))
    throw Error("Not enough points for the shared requirements and locks.");
  if (base.some((v) => !Number.isFinite(v))) throw Error("Invalid objective data.");
  if (additive) {
    let dp = new Map<number, Candidate>([[0, { stats: { ...minimums }, scores: base }]]);
    for (const a of allAttributes) {
      const gains = Array.from({ length: Math.min(extra, maximums[a] - minimums[a]) + 1 }, (_, k) =>
        evaluateChecked({ ...minimums, [a]: minimums[a] + k }).map((v, i) => v - base[i]),
      );
      const next = new Map<number, Candidate>();
      for (const [used, state] of dp)
        for (let k = 0; k < gains.length && used + k <= extra; k++) {
          const c = {
            stats: { ...state.stats, [a]: minimums[a] + k },
            scores: state.scores.map((v, i) => v + gains[k][i]),
          };
          tick();
          if (better(c, next.get(used + k))) next.set(used + k, c);
        }
      dp = next;
    }
    for (const c of dp.values()) record(c);
  } else {
    // Attributes irrelevant to every selected objective remain at their legal
    // minima. The budget is an upper bound, never a requirement to spend.
    const stats = { ...minimums };
    const visit = (i: number, left: number) => {
      if (i === active.length) {
        tick();
        record({ stats, scores: evaluateChecked(stats) });
        return;
      }
      const a = active[i];
      for (let k = 0; k <= Math.min(left, maximums[a] - minimums[a]); k++) {
        stats[a] = minimums[a] + k;
        visit(i + 1, left - k);
      }
    };
    visit(0, extra);
  }
  if (!best) throw Error("No legal shared allocation found.");
  const final = evaluateChecked(best.stats);
  if (final.some((v, i) => Math.abs(v - best!.scores[i]) > 1e-7))
    throw Error("Shared build search verification failed.");
  if (
    allAttributes.some((a) => current[a] < minimums[a] || current[a] > maximums[a]) === false &&
    allocationTotal(current) - allocationTotal(minimums) <= extra
  ) {
    const currentScores = evaluateChecked(current);
    if (compareBuildScores(final, currentScores) < 0)
      throw Error("Shared build search found a worse legal allocation.");
  }
  return {
    stats: best.stats,
    scores: final,
    checked,
    method: additive ? ("dynamic programming" as const) : ("exhaustive search" as const),
  };
}
