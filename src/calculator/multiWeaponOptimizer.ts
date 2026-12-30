import getWeaponAttack, { adjustAttributesForTwoHanding, type Weapon } from "./calculator.ts";
import { allAttributes, type Attribute, type Attributes } from "./attributes.ts";
import { allDamageTypes, AttackPowerType } from "./attackPowerTypes.ts";
import {
  investmentMinimums,
  normalizeInvestment,
  validOptimizerAllocation,
} from "./attributeInvestment.ts";
import { attackOptions } from "./weaponBatch.ts";
import {
  makeOptimizerObjective,
  optimizerMetrics,
  type OptimizerContext,
  type OptimizerMetrics,
} from "./attributeOptimizer.ts";
import { availablePriority, type InvestmentPriority } from "./jointInvestment.ts";
import { startingClasses } from "./startingClasses.ts";
import {
  isStatusOnly,
  normalizeReturns,
  returnUtility,
  netPerformance,
  balancedStatusScore,
} from "./investmentEfficiency.ts";
import { allocationTotal, compareBuildScores } from "./sharedBuildSearch.ts";
import {
  buildBalanceScores,
  searchBalancedBuild,
  searchConditionalBuild,
} from "./balancedBuildSearch.ts";
import {
  sharedWeaponChannels,
  sharedWeaponPriority,
  groupSharedObjectives,
} from "./sharedBuildPriority.ts";
import { statusIsAdditive, statusUsesAttribute } from "./statusObjectives.ts";

export const MAX_BUILD_WEAPONS = 6;
export interface BuildWeapon {
  id: string;
  weapon: Weapon;
  tier: number;
}
export interface MultiWeaponRequest extends OptimizerContext {
  weapons: BuildWeapon[];
  locked: Attribute[];
  minimumLocks: Partial<Attributes>;
}
export interface BuildWeaponResult {
  id: string;
  name: string;
  tier: number;
  upgrade: number;
  priority: InvestmentPriority;
  current: OptimizerMetrics;
  optimal: OptimizerMetrics;
  nativeCurrent?: OptimizerMetrics;
  nativeOptimal?: OptimizerMetrics;
  gain: number;
  currentPerformance: number;
  performance: number;
}
export interface MultiWeaponResult {
  stats: Attributes;
  minimums: Attributes;
  paidPoints: number;
  budget: number;
  tiers: {
    tier: number;
    channel: InvestmentPriority;
    gain: number;
    score: number;
    balance: number;
  }[];
  weapons: BuildWeaponResult[];
  rankingScores: number[];
  maximum?: { stats: Attributes; paidPoints: number; weapons: BuildWeaponResult[] };
  checked: number;
  method: "dynamic programming" | "exhaustive search" | "bounded balance search";
}
export type MultiWeaponResponse =
  | { kind: "progress"; checked: number }
  | { kind: "result"; result: MultiWeaponResult }
  | { kind: "error"; message: string };

// Availability is based on the selected variants, not the main table filters.
export function buildPriorityAvailability(
  weapons: readonly BuildWeapon[],
  scenario: OptimizerContext["scenario"],
) {
  const channels = weapons.map(({ weapon }) =>
    sharedWeaponChannels(weapon, attackOptions(weapon, scenario).upgradeLevel),
  );
  const ar = channels.some((c) => c.ar),
    spell = channels.some((c) => c.spell);
  return { ar, spell, ...(channels.some((c) => c.status) ? { status: true } : {}) };
}
export function effectiveBuildPriority(request: MultiWeaponRequest): InvestmentPriority {
  const { ar, spell, status } = buildPriorityAvailability(request.weapons, request.scenario);
  return availablePriority(request.investment.priority, ar, spell, !!status);
}
class InfeasibleBuildClassError extends Error {}
export function optimizeMultiWeaponBuild(
  request: MultiWeaponRequest,
  progress: (checked: number) => void = () => undefined,
): MultiWeaponResult {
  const result = optimizeBuild(request, progress, false);
  if (request.investment.strategy !== "efficient") return result;
  const maximum = optimizeBuild(
    { ...request, investment: { ...request.investment, strategy: "maximum" } },
    (n) => progress(result.checked + n),
    false,
  );
  return {
    ...result,
    checked: result.checked + maximum.checked,
    maximum: { stats: maximum.stats, paidPoints: maximum.paidPoints, weapons: maximum.weapons },
  };
}
function optimizeBuild(
  request: MultiWeaponRequest,
  progress: (checked: number) => void,
  compareClass: boolean,
): MultiWeaponResult {
  const { weapons, scenario, investment, locked, minimumLocks } = request;
  if (
    weapons.length < 2 ||
    weapons.length > MAX_BUILD_WEAPONS ||
    new Set(weapons.map((w) => w.id)).size !== weapons.length
  )
    throw Error("Choose two to six distinct weapon/affinity variants.");
  if (weapons.some((w) => !Number.isInteger(w.tier) || w.tier < 1 || w.tier > MAX_BUILD_WEAPONS))
    throw Error("Invalid weapon priority tier.");
  const budget = investment.budget,
    current = scenario.attributes;
  if (budget === null)
    throw new InfeasibleBuildClassError(
      "Enable the budget or correct the Rune Level and non-offensive targets first.",
    );
  if (!compareClass && !validOptimizerAllocation(current, investment))
    throw Error("Enable the budget and correct the current attributes first.");
  const priority = effectiveBuildPriority(request);
  const floors = investmentMinimums(investment),
    minimums = { ...floors };
  const efficient = investment.strategy === "efficient",
    thresholds = normalizeReturns(investment.returns);
  const maximums: Attributes = { str: 99, dex: 99, int: 99, fai: 99, arc: 99 };
  const prepared = weapons.map((entry) => {
    const options = attackOptions(entry.weapon, scenario);
    const evaluate = (attributes: Attributes) =>
      getWeaponAttack({
        ...options,
        attributes,
        investedAttributes: attributes,
        skipScalingEfficiency: true,
      });
    // Current stats are for display only. Fixed all-99 references are independent
    // of allocation, class, budget and locks; applying a result cannot reweight it.
    const channels = sharedWeaponChannels(entry.weapon, options.upgradeLevel);
    if (!channels.ar && !channels.spell && !channels.status)
      throw Error(`${entry.weapon.name}: no applicable shared-build objective.`);
    const selectedPriority = sharedWeaponPriority(channels, priority);
    const reference = evaluate({ str: 99, dex: 99, int: 99, fai: 99, arc: 99 });
    const objective = makeOptimizerObjective(entry.weapon, reference, selectedPriority);
    const display = makeOptimizerObjective(
      entry.weapon,
      evaluate(current),
      selectedPriority,
      objective.useStatus ? reference : undefined,
    );
    const performance = (metrics: OptimizerMetrics) => 100 + objective.score(metrics);
    const utility = (metrics: OptimizerMetrics) => returnUtility(metrics, objective, thresholds);
    const referenceUtility = utility(objective.current);
    return {
      ...entry,
      options,
      evaluate,
      objective,
      display,
      performance,
      utility,
      referenceUtility,
      referenceMetrics: optimizerMetrics(entry.weapon, reference),
    };
  });
  for (const a of allAttributes) {
    const v = minimumLocks[a];
    if (v !== undefined) {
      if (!Number.isInteger(v) || v < 0 || v > 99)
        throw Error(`Invalid ${a.toUpperCase()} minimum.`);
      minimums[a] = Math.max(minimums[a], v);
    }
    if (locked.includes(a)) {
      if (current[a] < minimums[a])
        throw new InfeasibleBuildClassError(
          `${a.toUpperCase()} exact lock conflicts with its minimum.`,
        );
      minimums[a] = maximums[a] = current[a];
    }
    for (const w of prepared) {
      while (
        minimums[a] <= maximums[a] &&
        adjustAttributesForTwoHanding({
          weapon: w.weapon,
          attributes: minimums,
          twoHanding: w.options.twoHanding,
        })[a] < (w.weapon.requirements[a] ?? 0)
      )
        minimums[a]++;
      if (minimums[a] > maximums[a])
        throw new InfeasibleBuildClassError(
          `${w.weapon.name}: cannot meet ${a.toUpperCase()} requirement with these locks.`,
        );
    }
  }
  const extra = budget + allocationTotal(floors) - allocationTotal(minimums);
  if (extra < 0)
    throw new InfeasibleBuildClassError(
      "Not enough paid points to satisfy every weapon requirement and lock.",
    );
  const plan = groupSharedObjectives(
    prepared.map((w) => ({ tier: w.tier, priority: w.objective.priority })),
    priority,
  );
  const groups = plan.map((g) => g.indices);
  const relevant = prepared.map((w) => {
    const r = w.evaluate(minimums);
    if (r.ineffectiveAttributes.length)
      throw new InfeasibleBuildClassError(`Cannot satisfy requirements for ${w.weapon.name}.`);
    return allDamageTypes.filter(
      (t) =>
        (w.objective.useAR && (r.baseAttackPower[t] ?? 0) > 0) ||
        (w.objective.useSpell &&
          ((t === AttackPowerType.MAGIC && w.weapon.sorceryTool) ||
            (t === AttackPowerType.HOLY && w.weapon.incantationTool))),
    );
  });
  const additive = prepared.every(
    (w, i) =>
      !(efficient && w.objective.useAR && w.objective.useStatus) &&
      relevant[i].every((t) => !Object.keys(w.weapon.attackElementInfluence?.[t] ?? {}).length) &&
      (!w.objective.useStatus ||
        statusIsAdditive(w.weapon, w.options.upgradeLevel, scenario.includeArcaneBonus)),
  );
  const active = allAttributes.filter(
    (a) =>
      maximums[a] > minimums[a] &&
      prepared.some(
        (w, i) =>
          relevant[i].some((t) => !!w.weapon.attackElementCorrect[t]?.[a]) ||
          (w.objective.useStatus &&
            statusUsesAttribute(w.weapon, w.options.upgradeLevel, a, scenario.includeArcaneBonus)),
      ),
  );
  const actualPerformance = (stats: Attributes) =>
    prepared.map((w) => {
      const r = w.evaluate(stats);
      if (r.ineffectiveAttributes.length)
        throw Error("Shared allocation failed a weapon requirement.");
      return w.performance(optimizerMetrics(w.weapon, r));
    });
  const currentScores = buildBalanceScores(
    prepared.map((w) => w.performance(w.display.current)),
    groups,
  );
  const combinedFloors = prepared.map((w) => optimizerMetrics(w.weapon, w.evaluate(minimums)));
  // Charge the shared level cost once against total level-equivalent returns.
  // Preserve strict group ordering; use normalized weakest/mean performance
  // as the secondary objective within each cost-bearing group.
  const costGroups = groups.filter(
    (g) =>
      efficient &&
      g.every((i) => {
        const o = prepared[i].objective;
        return !isStatusOnly(o) && !(o.useAR && o.useStatus);
      }),
  );
  const searchGroups = groups.flatMap((g) => {
    const index = costGroups.indexOf(g);
    return index < 0 ? [g] : [[prepared.length + index], g];
  });
  const projectShared = (metrics: OptimizerMetrics[], paid: number) => {
    const values = prepared.map((w, i) => {
      const m = metrics[i];
      if (!efficient || isStatusOnly(w.objective)) return w.performance(m);
      if (w.objective.useAR && w.objective.useStatus)
        return balancedStatusScore(m, combinedFloors[i], w.referenceMetrics);
      return w.performance(m);
    });
    return [
      ...values,
      ...costGroups.map((g) => {
        const utility = g.reduce((sum, i) => sum + prepared[i].utility(metrics[i]), 0);
        const reference = g.reduce((sum, i) => sum + prepared[i].referenceUtility, 0);
        return netPerformance(utility, reference, paid);
      }),
    ];
  };
  const sharedEvaluate = (stats: Attributes) =>
    projectShared(
      prepared.map((w) => optimizerMetrics(w.weapon, w.evaluate(stats))),
      allocationTotal(stats) - allocationTotal(floors),
    );
  const searchOptions = {
    minimums,
    maximums,
    current,
    extra,
    additive,
    active,
    evaluate: sharedEvaluate,
    groups: searchGroups,
    progress,
    signed: efficient && prepared.some((w) => !isStatusOnly(w.objective)),
  };
  const conditional =
    !additive &&
    relevant.every((types, i) =>
      types.every((t) => !Object.keys(prepared[i].weapon.attackElementInfluence?.[t] ?? {}).length),
    );
  // Raw metrics are additive within a fixed Arcane slice, even when the final
  // min/mean objective is not. Negative paid cost is another additive component.
  const keys = prepared.map((w) => Object.keys(w.referenceMetrics) as (keyof OptimizerMetrics)[]);
  const search = conditional
    ? searchConditionalBuild({
        ...searchOptions,
        components: (stats) => [
          allocationTotal(floors) - allocationTotal(stats),
          ...prepared.flatMap((w, i) => {
            const m = optimizerMetrics(w.weapon, w.evaluate(stats));
            return keys[i].map((k) => m[k] ?? 0);
          }),
        ],
        project: (values) => {
          let offset = 1;
          const metrics = prepared.map(
            (w, i) =>
              Object.fromEntries(
                keys[i].map((k) => [k, values[offset++]]),
              ) as unknown as OptimizerMetrics,
          );
          return projectShared(metrics, -values[0]);
        },
      })
    : searchBalancedBuild(searchOptions);
  const actualScores = buildBalanceScores(actualPerformance(search.stats), groups);
  if (
    !validOptimizerAllocation(search.stats, investment) ||
    allAttributes.some((a) => search.stats[a] < minimums[a] || search.stats[a] > maximums[a])
  )
    throw Error("Invalid shared allocation; nothing applied.");
  return {
    ...search,
    rankingScores: search.scores,
    minimums,
    paidPoints: allocationTotal(search.stats) - allocationTotal(floors),
    budget,
    tiers: plan.map(({ tier, channel }, i) => ({
      tier,
      channel,
      score: actualScores[2 * i],
      balance: actualScores[2 * i + 1],
      gain:
        (100 * (actualScores[2 * i + 1] - currentScores[2 * i + 1])) /
        Math.max(1, currentScores[2 * i + 1]),
    })),
    weapons: prepared.map((w) => {
      const optimal = optimizerMetrics(w.weapon, w.evaluate(search.stats));
      return {
        id: w.id,
        name: w.weapon.name,
        tier: w.tier,
        upgrade: w.options.upgradeLevel,
        priority: w.objective.priority,
        current: w.display.current,
        optimal,
        nativeCurrent: optimizerMetrics(w.weapon, w.evaluate(current), false),
        nativeOptimal: optimizerMetrics(w.weapon, w.evaluate(search.stats), false),
        gain: w.display.score(optimal),
        currentPerformance: w.performance(w.display.current),
        performance: w.performance(optimal),
      };
    }),
  };
}

export interface BuildClassRow {
  id: string;
  label: string;
  best: boolean;
  result?: MultiWeaponResult;
  reason?: string;
}
export interface BuildClassProgress {
  completed: number;
  total: number;
  label: string;
  checked: number;
}
export type BuildClassResponse =
  | { kind: "progress"; progress: BuildClassProgress }
  | { kind: "result"; rows: BuildClassRow[] }
  | { kind: "error"; message: string };
const tierScores = (result: MultiWeaponResult) => result.rankingScores;
// All candidates share fixed all-99 references; current stats are display/lock inputs.
// In automatic mode only the class-derived budget and protected floors change.
export function compareBuildStartingClasses(
  request: MultiWeaponRequest,
  report: (p: BuildClassProgress) => void = () => undefined,
): BuildClassRow[] {
  if (
    !request.investment.levelBudget &&
    !validOptimizerAllocation(request.scenario.attributes, request.investment)
  )
    throw Error("Enable the budget and correct the current allocation first.");
  const rows: BuildClassRow[] = [];
  let checked = 0;
  for (const c of startingClasses) {
    const row: BuildClassRow = { id: c.id, label: c.label, best: false };
    const send = (n: number) =>
      report({
        completed: rows.length,
        total: startingClasses.length,
        label: c.label,
        checked: checked + n,
      });
    send(0);
    try {
      const investment = normalizeInvestment({ ...request.investment, startingClass: c.id });
      row.result = optimizeBuild({ ...request, investment }, send, true);
      checked += row.result.checked;
    } catch (error) {
      if (!(error instanceof InfeasibleBuildClassError)) throw error;
      row.reason = error.message;
    }
    rows.push(row);
  }
  rows.sort((a, b) =>
    a.result && b.result
      ? compareBuildScores(tierScores(b.result), tierScores(a.result)) ||
        a.label.localeCompare(b.label)
      : a.result
      ? -1
      : b.result
      ? 1
      : a.label.localeCompare(b.label),
  );
  const best = rows[0]?.result;
  for (const row of rows)
    row.best =
      !!best && !!row.result && compareBuildScores(tierScores(row.result), tierScores(best)) === 0;
  return rows;
}
