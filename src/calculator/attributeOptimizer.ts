import getWeaponAttack, {
  adjustAttributesForTwoHanding,
  type Weapon,
  type WeaponAttackResult,
} from "./calculator.ts";
import { allAttributes, type Attribute, type Attributes } from "./attributes.ts";
import { allDamageTypes, allStatusTypes, AttackPowerType } from "./attackPowerTypes.ts";
import {
  objectiveAvailability,
  selectedChannels,
  type InvestmentPriority,
} from "./jointInvestment.ts";
import {
  investmentMinimums,
  normalizeInvestment,
  validOptimizerAllocation,
  type AttributeInvestment,
} from "./attributeInvestment.ts";
import { attackOptions, type AttackScenario } from "./weaponBatch.ts";
import { startingClasses } from "./startingClasses.ts";
import {
  balancedStatusScore,
  isStatusOnly,
  normalizeReturns,
  returnUtility,
} from "./investmentEfficiency.ts";
import {
  statusMetrics,
  statusMetricEntries,
  statusIsAdditive,
  statusUsesAttribute,
  type StatusMetrics,
} from "./statusObjectives.ts";

export interface OptimizerContext {
  scenario: AttackScenario;
  investment: AttributeInvestment;
}
export interface OptimizerRequest extends OptimizerContext {
  weapon: Weapon;
  locked: Attribute[];
  minimumLocks?: Partial<Attributes>;
}
export interface OptimizerMetrics extends StatusMetrics {
  ar: number;
  sorcery?: number;
  incantation?: number;
}
export interface OptimizerResult {
  stats: Attributes;
  alternatives: Attributes[];
  minimums: Attributes;
  current: OptimizerMetrics;
  optimal: OptimizerMetrics;
  nativeCurrent?: OptimizerMetrics;
  nativeOptimal?: OptimizerMetrics;
  priority: InvestmentPriority;
  useAR: boolean;
  useSpell: boolean;
  useStatus: boolean;
  objectiveGain: number;
  rankingScore: number;
  maximum?: { stats: Attributes; paidPoints: number; metrics: OptimizerMetrics };
  efficiency?: number;
  paidPoints: number;
  budget: number;
  method: "dynamic programming" | "exhaustive search" | "bounded balance search";
  checked: number;
}
export type OptimizerResponse =
  | { kind: "progress"; checked: number }
  | { kind: "result"; result: OptimizerResult }
  | { kind: "error"; message: string };
const EPS = 1e-9;
const MAX_TIES = 5;
const sameStats = (a: Attributes, b: Attributes) => allAttributes.every((k) => a[k] === b[k]);
const sum = (stats: Attributes) => allAttributes.reduce((n, a) => n + stats[a], 0);
const distance = (a: Attributes, b: Attributes) =>
  allAttributes.reduce((n, k) => n + Math.abs(a[k] - b[k]), 0);
export function optimizerMetrics(
  weapon: Weapon,
  result: WeaponAttackResult,
  effective = true,
): OptimizerMetrics {
  return {
    ...statusMetrics(weapon, result, effective),
    ar: allDamageTypes.reduce<number>((n, t) => n + (result.attackPower[t] ?? 0), 0),
    ...(weapon.sorceryTool ? { sorcery: result.spellScaling[AttackPowerType.MAGIC] ?? 0 } : {}),
    ...(weapon.incantationTool
      ? { incantation: result.spellScaling[AttackPowerType.HOLY] ?? 0 }
      : {}),
  };
}
export const percentGain = (value: number, baseline: number) =>
  (100 * (value - baseline)) / Math.max(1, Math.abs(baseline));
export function makeOptimizerObjective(
  weapon: Weapon,
  baseline: WeaponAttackResult,
  requested: InvestmentPriority,
  reference?: WeaponAttackResult,
) {
  const { ar, spell, status } = objectiveAvailability(weapon, baseline);
  const { priority, useAR, useSpell, useStatus } = selectedChannels(requested, ar, spell, !!status);
  const current = optimizerMetrics(weapon, baseline);
  const castingKeys: ("sorcery" | "incantation")[] = [];
  if (weapon.sorceryTool) castingKeys.push("sorcery");
  if (weapon.incantationTool) castingKeys.push("incantation");
  if (!useAR && !useSpell && !useStatus) throw Error("This weapon has no applicable objective.");
  const fixed = reference ? optimizerMetrics(weapon, reference) : current;
  const buildupKeys = statusMetricEntries
    .map(([, key]) => key)
    .filter((key) => current[key] !== undefined);
  const gain = (key: keyof OptimizerMetrics, m: OptimizerMetrics) =>
    (100 * ((m[key] ?? 0) - (current[key] ?? 0))) / Math.max(1, Math.abs(fixed[key] ?? 0));
  // Use the same fixed current-scenario percentage baseline as joint colours.
  const score = (m: OptimizerMetrics) =>
    ((useAR ? gain("ar", m) : 0) +
      (useSpell ? castingKeys.reduce((n, k) => n + gain(k, m), 0) / castingKeys.length : 0) +
      (useStatus ? buildupKeys.reduce((n, k) => n + gain(k, m), 0) / buildupKeys.length : 0)) /
    (Number(useAR) + Number(useSpell) + Number(useStatus));
  return { priority, useAR, useSpell, useStatus, current, score };
}
export { validOptimizerAllocation } from "./attributeInvestment.ts";

// Read-only comparison of the actual engine outputs; these metrics never
// change the optimization objective. Values follow the main table conventions.
export function optimizerTradeoffs(
  weapon: Weapon,
  scenario: AttackScenario,
  attributes: Attributes,
) {
  const r = getWeaponAttack({
    ...attackOptions(weapon, scenario),
    attributes,
    investedAttributes: attributes,
    skipScalingEfficiency: true,
  });
  return {
    ...optimizerMetrics(weapon, r),
    poise: weapon.poise * 10 * (r.attributeBonusMultipliers?.poise ?? 1),
    critical: (100 + weapon.crit) * (r.attributeBonusMultipliers?.critical ?? 1),
    stamina: weapon.stamCost * (r.attributeBonusMultipliers?.staminaCost ?? 1) * 100,
    statuses: allStatusTypes.map((type) => ({ type, value: r.attackPower[type] ?? 0 })),
  };
}

// Exact for the calculator model: additive damage/casting channels are separable
// once requirements are satisfied; influence-clamped channels are not assumed additive.
class InfeasibleClassError extends Error {}
export function optimizeAttributes(
  request: OptimizerRequest,
  progress: (checked: number) => void = () => undefined,
): OptimizerResult {
  const result = optimizeAllocation(request, progress, false);
  if (request.investment.strategy !== "efficient") return result;
  if (isStatusOnly(result)) {
    return {
      ...result,
      maximum: { stats: result.stats, paidPoints: result.paidPoints, metrics: result.optimal },
    };
  }
  const maximum = optimizeAllocation(
    { ...request, investment: { ...request.investment, strategy: "maximum" } },
    (n) => progress(result.checked + n),
    false,
  );
  return {
    ...result,
    checked: result.checked + maximum.checked,
    maximum: { stats: maximum.stats, paidPoints: maximum.paidPoints, metrics: maximum.optimal },
  };
}

// A class comparison keeps the original scenario as its common scoring
// reference even when that reference is not legal for a different class.
function optimizeAllocation(
  request: OptimizerRequest,
  progress: (checked: number) => void,
  compareClass: boolean,
): OptimizerResult {
  const { weapon, scenario, investment, locked, minimumLocks = {} } = request;
  const currentStats = scenario.attributes;
  const budget = investment.budget;
  if (budget === null) throw Error("Enable the attribute point budget first.");
  if (!compareClass && !validOptimizerAllocation(currentStats, investment))
    throw Error("Correct the current class/rune minimums or over-budget allocation first.");
  const options = attackOptions(weapon, scenario);
  const evaluate = (attributes: Attributes) =>
    getWeaponAttack({
      ...options,
      attributes,
      investedAttributes: attributes,
      skipScalingEfficiency: true,
    });
  const baseline = evaluate(currentStats);
  const availability = objectiveAvailability(weapon, baseline);
  const statusMode = selectedChannels(
    investment.priority,
    availability.ar,
    availability.spell,
    !!availability.status,
  ).useStatus;
  const objective = makeOptimizerObjective(
    weapon,
    baseline,
    investment.priority,
    statusMode ? evaluate({ str: 99, dex: 99, int: 99, fai: 99, arc: 99 }) : undefined,
  );
  const floors = investmentMinimums(investment),
    min = { ...floors };
  const upper: Attributes = { str: 99, dex: 99, int: 99, fai: 99, arc: 99 };
  for (const a of allAttributes) {
    const requested = minimumLocks[a];
    if (requested !== undefined) {
      if (!Number.isInteger(requested) || requested < 0 || requested > 99)
        throw Error(`Invalid minimum for ${a.toUpperCase()}.`);
      min[a] = Math.max(min[a], requested);
    }
    if (locked.includes(a)) {
      if (currentStats[a] < min[a])
        throw new InfeasibleClassError(
          `${a.toUpperCase()} exact lock is below its requested minimum.`,
        );
      min[a] = upper[a] = currentStats[a];
    }
    while (
      min[a] <= upper[a] &&
      adjustAttributesForTwoHanding({ weapon, attributes: min, twoHanding: options.twoHanding })[
        a
      ] < (weapon.requirements[a] ?? 0)
    )
      min[a]++;
    if (min[a] > upper[a])
      throw new InfeasibleClassError(
        `Cannot meet ${a.toUpperCase()} requirements with the selected locks or attribute limit.`,
      );
  }
  const extra = budget + sum(floors) - sum(min);
  if (extra < 0)
    throw new InfeasibleClassError(
      "Not enough paid points to meet this weapon's requirements and locks.",
    );
  const currentLegal =
    validOptimizerAllocation(currentStats, investment) &&
    !baseline.ineffectiveAttributes.length &&
    allAttributes.every((a) => currentStats[a] >= min[a] && currentStats[a] <= upper[a]);
  const floorResult = evaluate(min);
  if (floorResult.ineffectiveAttributes.length)
    throw new InfeasibleClassError("No legal requirement-satisfying minimum allocation.");
  const efficient = investment.strategy === "efficient";
  const combined = efficient && objective.useAR && objective.useStatus;
  const combinedFloor = optimizerMetrics(weapon, floorResult);
  const combinedReference = combined
    ? optimizerMetrics(weapon, evaluate({ str: 99, dex: 99, int: 99, fai: 99, arc: 99 }))
    : combinedFloor;
  const thresholds = normalizeReturns(investment.returns);
  const score = (r: WeaponAttackResult, stats: Attributes) => {
    const metrics = optimizerMetrics(weapon, r);
    const value = combined
      ? balancedStatusScore(metrics, combinedFloor, combinedReference)
      : efficient && !isStatusOnly(objective)
      ? returnUtility(metrics, objective, thresholds) - (sum(stats) - sum(floors))
      : objective.score(metrics);
    if (!Number.isFinite(value)) throw Error("Invalid scaling data for this weapon.");
    return value;
  };
  const base = score(floorResult, min);
  const currentRank = score(baseline, currentStats);
  const relevant = allDamageTypes.filter(
    (t) =>
      (objective.useAR && (floorResult.baseAttackPower[t] ?? 0) > 0) ||
      (objective.useSpell &&
        ((t === AttackPowerType.MAGIC && weapon.sorceryTool) ||
          (t === AttackPowerType.HOLY && weapon.incantationTool))),
  );
  const separableDamage = relevant.every(
    (t) => !Object.keys(weapon.attackElementInfluence?.[t] ?? {}).length,
  );
  const conditional = combined && separableDamage;
  const additive =
    !combined &&
    separableDamage &&
    (!objective.useStatus ||
      statusIsAdditive(weapon, options.upgradeLevel, scenario.includeArcaneBonus));
  type Candidate = { stats: Attributes; score: number };
  let best: Candidate | undefined,
    checked = 0;
  const better = (candidate: Candidate, old: Candidate | undefined) =>
    !old ||
    candidate.score > old.score + EPS ||
    (Math.abs(candidate.score - old.score) <= EPS &&
      (sum(candidate.stats) < sum(old.stats) ||
        (sum(candidate.stats) === sum(old.stats) &&
          distance(candidate.stats, currentStats) < distance(old.stats, currentStats))));
  // Retain only a small number of distinct tied paths at each DP state.
  // The best path is still exact; the displayed alternatives are samples.
  const retain = (list: Candidate[], candidate: Candidate): Candidate[] => {
    if (list.some((c) => sameStats(c.stats, candidate.stats))) return list;
    if (list.length && candidate.score < list[0].score - EPS) return list;
    const maximum = Math.max(candidate.score, list[0]?.score ?? -Infinity);
    return [...list, candidate]
      .filter((c) => c.score >= maximum - EPS)
      .sort(
        (a, b) =>
          b.score - a.score ||
          sum(a.stats) - sum(b.stats) ||
          distance(a.stats, currentStats) - distance(b.stats, currentStats),
      )
      .slice(0, MAX_TIES);
  };
  let tied: Candidate[] = [];
  const record = (candidate: Candidate) => {
    if (better(candidate, best)) best = candidate;
    tied = retain(tied, candidate);
  };
  const tick = () => {
    checked++;
    if (checked % 32768 === 0) progress(checked);
  };
  // Current legal allocation is always a candidate, so we never recommend a worse score.
  if (currentLegal) record({ stats: { ...currentStats }, score: currentRank });
  if (additive) {
    let dp = new Map<number, Candidate[]>([[0, [{ stats: { ...min }, score: base }]]]);
    let predictedCurrent = base;
    for (const a of allAttributes) {
      const gains = Array.from({ length: Math.min(extra, upper[a] - min[a]) + 1 }, (_, k) => {
        const stats = { ...min, [a]: min[a] + k };
        return score(evaluate(stats), stats) - base;
      });
      if (currentLegal) predictedCurrent += gains[currentStats[a] - min[a]];
      const next = new Map<number, Candidate[]>();
      for (const [used, states] of dp)
        for (const state of states)
          for (let k = 0; k < gains.length && used + k <= extra; k++) {
            const candidate = {
              stats: { ...state.stats, [a]: min[a] + k },
              score: state.score + gains[k],
            };
            tick();
            next.set(used + k, retain(next.get(used + k) ?? [], candidate));
          }
      dp = next;
    }
    if (
      currentLegal &&
      (!Number.isFinite(predictedCurrent) || Math.abs(predictedCurrent - currentRank) > 1e-7)
    )
      throw Error("Additive model verification failed at the current allocation.");
    // At most the budget, not necessarily every point if extra points do not help.
    for (const states of dp.values()) for (const c of states) record(c);
  } else if (conditional) {
    // With Arcane fixed, native status and damage contributions are additive.
    // Independent suffix maxima give a conservative bound for every channel.
    const keys: (keyof OptimizerMetrics)[] = [
      "ar",
      ...statusMetricEntries
        .map(([, key]) => key)
        .filter((key) => combinedFloor[key] !== undefined),
    ];
    const vector = (stats: Attributes) => {
      const m = optimizerMetrics(weapon, evaluate(stats));
      return keys.map((key) => m[key] ?? 0);
    };
    const rank = (values: number[]) => {
      const m: OptimizerMetrics = { ar: values[0] };
      keys.forEach((key, i) => {
        m[key] = values[i];
      });
      return balancedStatusScore(m, combinedFloor, combinedReference);
    };
    const arcLimit = Math.min(extra, upper.arc - min.arc);
    for (let arc = 0; arc <= arcLimit; arc++) {
      const stats = { ...min, arc: min.arc + arc };
      const budgetLeft = extra - arc;
      const baseVector = vector(stats);
      const axes = allAttributes
        .filter((a) => a !== "arc" && upper[a] > min[a])
        .map((a) => ({
          a,
          gains: Array.from({ length: Math.min(budgetLeft, upper[a] - min[a]) + 1 }, (_, k) =>
            vector({ ...stats, [a]: min[a] + k }).map((v, j) => v - baseVector[j]),
          ),
        }))
        .filter(({ gains }) => gains.some((v) => v.some((x) => Math.abs(x) > EPS)));
      const suffix: number[][][] = Array.from({ length: axes.length + 1 }, () => []);
      suffix[axes.length] = Array.from({ length: budgetLeft + 1 }, () => keys.map(() => 0));
      for (let i = axes.length - 1; i >= 0; i--) {
        suffix[i] = Array.from({ length: budgetLeft + 1 }, (_, left) =>
          keys.map((_, j) => {
            let hi = -Infinity;
            for (let k = 0; k < axes[i].gains.length && k <= left; k++)
              hi = Math.max(hi, axes[i].gains[k][j] + suffix[i + 1][left - k][j]);
            return hi;
          }),
        );
      }
      const visit = (i: number, left: number, values: number[]) => {
        tick();
        const bound = rank(values.map((v, j) => v + suffix[i][left][j] + 1e-7));
        if (best && bound < best.score - EPS) return;
        if (i === axes.length) {
          if (!best || rank(values) >= best.score - 1e-7)
            record({ stats: { ...stats }, score: score(evaluate(stats), stats) });
          return;
        }
        const { a, gains } = axes[i];
        for (let k = Math.min(left, gains.length - 1); k >= 0; k--) {
          stats[a] = min[a] + k;
          visit(
            i + 1,
            left - k,
            values.map((v, j) => v + gains[k][j]),
          );
        }
        stats[a] = min[a];
      };
      visit(0, budgetLeft, baseVector);
    }
  } else {
    // Exact engine evaluations for nonlinear influence clamps. Run only inside the
    // dedicated cancellable worker; avoid main-thread fallback for long searches.
    const stats = { ...min };
    // An attribute absent from all objective correction maps cannot affect the
    // score once requirements are met. Keep it at its legal minimum rather
    // than spending points on an equivalent allocation.
    const active = allAttributes.filter(
      (a) =>
        upper[a] > min[a] &&
        (relevant.some((t) => !!weapon.attackElementCorrect[t]?.[a]) ||
          (objective.useStatus &&
            statusUsesAttribute(weapon, options.upgradeLevel, a, scenario.includeArcaneBonus))),
    );
    const visit = (i: number, left: number) => {
      if (i === active.length) {
        const r = evaluate(stats);
        tick();
        const value = score(r, stats);
        if (!r.ineffectiveAttributes.length && (!best || value >= best.score - EPS))
          record({ stats: { ...stats }, score: value });
        return;
      }
      const a = active[i];
      for (let k = 0; k <= Math.min(left, upper[a] - min[a]); k++) {
        stats[a] = min[a] + k;
        visit(i + 1, left - k);
      }
    };
    visit(0, extra);
  }
  if (!best) throw Error("No legal allocation found.");
  const final = evaluate(best.stats),
    optimal = optimizerMetrics(weapon, final),
    rankingScore = score(final, best.stats),
    gain = objective.score(optimal);
  const legal = (stats: Attributes) =>
    validOptimizerAllocation(stats, investment) &&
    allAttributes.every((a) => stats[a] >= min[a] && stats[a] <= upper[a]);
  if (
    final.ineffectiveAttributes.length ||
    !legal(best.stats) ||
    Math.abs(rankingScore - best.score) > 1e-7
  )
    throw Error("Optimizer verification failed; no allocation was applied.");
  if (currentLegal && rankingScore < currentRank - EPS)
    throw Error("Optimizer found a worse allocation.");
  // Verify each alternative with the actual engine, rather than relying on
  // approximate DP sums. Never label rounded-but-unequal results as tied.
  const alternatives: Attributes[] = [];
  const addAlternative = (stats: Attributes) => {
    if (
      alternatives.length >= MAX_TIES - 1 ||
      !legal(stats) ||
      sum(stats) !== sum(best!.stats) ||
      sameStats(stats, best!.stats) ||
      alternatives.some((a) => sameStats(a, stats))
    )
      return;
    const r = evaluate(stats);
    if (!r.ineffectiveAttributes.length && Math.abs(score(r, stats) - rankingScore) <= 1e-7)
      alternatives.push({ ...stats });
  };
  for (const c of tied) addAlternative(c.stats);
  // Sample equal-cost neutral transfers too. No promise to enumerate every
  // equivalent solution. Extra points that do not help are not alternatives.
  const winner = best.stats;
  for (const a of allAttributes)
    for (const delta of [-1, 1]) {
      addAlternative({ ...winner, [a]: winner[a] + delta });
      for (const b of allAttributes)
        if (b !== a) addAlternative({ ...winner, [a]: winner[a] + delta, [b]: winner[b] - delta });
    }
  // A normalized objective has current index 100, optimum index 100+gain.
  return {
    stats: best.stats,
    alternatives,
    minimums: min,
    current: objective.current,
    optimal,
    nativeCurrent: optimizerMetrics(weapon, baseline, false),
    nativeOptimal: optimizerMetrics(weapon, final, false),
    priority: objective.priority,
    useAR: objective.useAR,
    useSpell: objective.useSpell,
    useStatus: objective.useStatus,
    objectiveGain: gain,
    rankingScore,
    efficiency: efficient || !currentLegal ? undefined : 100 / (1 + Math.max(0, gain) / 100),
    paidPoints: sum(best.stats) - sum(floors),
    budget,
    method: additive
      ? "dynamic programming"
      : conditional
      ? "bounded balance search"
      : "exhaustive search",
    checked,
  };
}

export interface ClassComparisonRow {
  id: string;
  label: string;
  result?: OptimizerResult;
  reason?: string;
  best: boolean;
}
export interface ClassComparisonProgress {
  completed: number;
  total: number;
  label: string;
  checked: number;
}
export type ClassComparisonResponse =
  | { kind: "progress"; progress: ClassComparisonProgress }
  | { kind: "result"; rows: ClassComparisonRow[] }
  | { kind: "error"; message: string };

// Manual mode: same paid offensive budget. Level mode: same RL and minimum
// non-offensive targets, with each class receiving its own derived budget.
export function compareStartingClasses(
  request: OptimizerRequest,
  report: (progress: ClassComparisonProgress) => void = () => undefined,
): ClassComparisonRow[] {
  if (
    !request.investment.levelBudget &&
    !validOptimizerAllocation(request.scenario.attributes, request.investment)
  )
    throw Error("Enable the budget and correct the current allocation first.");
  const rows: ClassComparisonRow[] = [];
  let checked = 0;
  for (const c of startingClasses) {
    const row: ClassComparisonRow = { id: c.id, label: c.label, best: false };
    const send = (count: number) =>
      report({
        completed: rows.length,
        total: startingClasses.length,
        label: c.label,
        checked: checked + count,
      });
    send(0);
    try {
      const investment = normalizeInvestment({ ...request.investment, startingClass: c.id });
      if (investment.budget === null)
        throw new InfeasibleClassError("Not enough earned levels for the non-offensive targets.");
      row.result = optimizeAllocation({ ...request, investment }, send, true);
      checked += row.result.checked;
    } catch (error) {
      // Do not rank a partial search if an unexpected engine failure occurs.
      if (!(error instanceof InfeasibleClassError)) throw error;
      row.reason = error.message;
    }
    rows.push(row);
  }
  const maximum = Math.max(...rows.flatMap((r) => (r.result ? [r.result.rankingScore] : [])));
  for (const row of rows)
    row.best = !!row.result && Math.abs(row.result.rankingScore - maximum) <= 1e-7;
  return rows.sort(
    (a, b) =>
      (b.result?.rankingScore ?? -Infinity) - (a.result?.rankingScore ?? -Infinity) ||
      a.label.localeCompare(b.label),
  );
}
