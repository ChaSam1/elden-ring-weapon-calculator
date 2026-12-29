import {
  allAttributes,
  runeAttributeMinimums,
  type Attribute,
  type Attributes,
} from "./attributes.ts";
import { allDamageTypes, AttackPowerType } from "./attackPowerTypes.ts";
import type { WeaponAttackResult } from "./calculator.ts";
import type { Weapon } from "./weapon.ts";
import { hasStatusBuildup, statusTypes, statusMetricEntries } from "./statusObjectives.ts";
import { affordableStage, type ScalingEfficiencyDisplay } from "./scalingEfficiency.ts";

export type InvestmentPriority = "equal" | "ar" | "spell" | "status" | "arStatus";
export const priorityLabels: Record<InvestmentPriority, string> = {
  equal: "Equal priority",
  ar: "AR priority",
  spell: "Spell scaling priority",
  status: "Status buildup",
  arStatus: "Status buildup",
};
export function normalizePriority(value: unknown): InvestmentPriority {
  if (value === "status") return "arStatus"; // Migrate the retired pure-status selection.
  return value === "ar" || value === "spell" || value === "arStatus" ? value : "equal";
}
export function availablePriority(
  priority: InvestmentPriority,
  ar: boolean,
  spell: boolean,
  status = false,
): InvestmentPriority {
  if (priority === "arStatus")
    return ar && status ? priority : status ? "status" : ar ? "ar" : "equal";
  if (
    (priority === "status" && !status) ||
    (priority === "ar" && !ar) ||
    (priority === "spell" && !spell)
  )
    return "equal";
  return priority;
}
export function objectiveAvailability(weapon: Weapon, result: WeaponAttackResult) {
  const status = hasStatusBuildup(weapon, result.upgradeLevel);
  return {
    ar: allDamageTypes.some((t) => (result.baseAttackPower[t] ?? 0) > 0),
    spell: !!(weapon.sorceryTool || weapon.incantationTool),
    ...(status ? { status: true } : {}),
  };
}
export function selectedChannels(
  requested: InvestmentPriority,
  ar: boolean,
  spell: boolean,
  status: boolean,
) {
  let priority = availablePriority(requested, ar, spell, status);
  if (!ar && !spell && status) priority = "status";
  return {
    priority,
    useAR: ar && (priority === "arStatus" || priority === "ar" || priority === "equal"),
    useSpell: spell && (priority === "spell" || priority === "equal"),
    useStatus: status && (priority === "status" || priority === "arStatus"),
  };
}
const EPS = 1e-8;
const MAX_MOVES = 5;
const BEAM_WIDTH = 5;
const sum = (a: Attributes) => allAttributes.reduce((n, k) => n + a[k], 0);
const totalAR = (r: WeaponAttackResult) =>
  allDamageTypes.reduce<number>((n, t) => n + (r.attackPower[t] ?? 0), 0);
const keyOf = (a: Attributes) => allAttributes.map((k) => a[k]).join(":");
interface Options {
  weapon: Weapon;
  invested: Attributes;
  runeBonuses?: Attributes;
  startingMinimums?: Attributes;
  remaining: number;
  overBudget?: boolean;
  priority: InvestmentPriority;
  current: WeaponAttackResult;
  evaluate: (effective: Attributes) => WeaponAttackResult;
}
interface Candidate {
  stats: Attributes;
  result: WeaponAttackResult;
  score: number;
  depth: number;
  rate: number;
}
interface Ranked {
  candidate: Candidate;
  rate: number;
  absoluteRate: number;
}

// Compare actual full-weapon results at each candidate allocation. A bounded
// beam explores combined additions and point transfers, not independent caps.
// Scores are relative to the unchanged current scenario throughout the search.
export function makeJointInvestment(options: Options) {
  const {
    weapon,
    invested,
    runeBonuses,
    startingMinimums,
    current,
    remaining,
    overBudget,
    evaluate,
  } = options;
  const { ar, spell, status } = objectiveAvailability(weapon, current);
  const { priority, useAR, useSpell, useStatus } = selectedChannels(
    options.priority,
    ar,
    spell,
    !!status,
  );
  const buildupTypes = useStatus ? statusTypes(weapon, current.upgradeLevel) : [];
  const spellTypes = [
    ...(weapon.sorceryTool ? [AttackPowerType.MAGIC] : []),
    ...(weapon.incantationTool ? [AttackPowerType.HOLY] : []),
  ];
  const baseAR = totalAR(current);
  const mean = (values: number[]) =>
    values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
  function utility(r: WeaponAttackResult) {
    const groups: number[] = [];
    if (useAR) groups.push(totalAR(r));
    if (useSpell) groups.push(mean(spellTypes.map((t) => r.spellScaling[t] ?? 0)));
    if (useStatus)
      groups.push(
        mean(buildupTypes.map((t) => r.effectiveStatusBuildup?.[t] ?? r.attackPower[t] ?? 0)) / 0.5,
      );
    return useAR && useStatus ? groups.reduce((n, value) => n + value, 0) : mean(groups);
  }
  const baseUtility = utility(current);
  function objective(r: WeaponAttackResult) {
    return utility(r) - baseUtility;
  }
  function absoluteGain(a: WeaponAttackResult, b: WeaponAttackResult) {
    return Math.max(0, utility(a) - utility(b));
  }
  const cap = sum(invested) + Math.max(0, remaining);
  const floors = runeAttributeMinimums(runeBonuses, startingMinimums);
  const belowFloor = allAttributes.some((a) => invested[a] < floors[a]);
  const initial: Candidate = { stats: invested, result: current, score: 0, depth: 0, rate: 0 };
  const byAttribute = new Map<Attribute, Ranked>();
  const evaluations = new Map([[keyOf(invested), current]]);
  function evalStats(stats: Attributes) {
    const key = keyOf(stats);
    let r = evaluations.get(key);
    if (!r) {
      r = evaluate(stats);
      evaluations.set(key, r);
    }
    return r;
  }
  const byDamage = new Map<AttackPowerType, Ranked>();
  const bySpell = new Map<AttackPowerType, Ranked>();
  let byAR: Candidate | undefined,
    best: Candidate | undefined,
    bestRate = 0;
  const better = (a: Candidate, b: Candidate | undefined) =>
    !b || a.rate > b.rate + EPS || (Math.abs(a.rate - b.rate) <= EPS && a.score > b.score + EPS);
  function record(c: Candidate) {
    // Never recommend an allocation that fails weapon requirements.
    if (c.score <= EPS || c.result.ineffectiveAttributes.length) return;
    if (better(c, best)) best = c;
    bestRate = Math.max(bestRate, c.rate);
    const raised = allAttributes.filter((a) => c.stats[a] > invested[a]);
    const rates = new Map<Attribute, number>();
    const absoluteRates = new Map<Attribute, number>();
    for (const a of raised) {
      // Do not credit a weak stat with all the gains of stronger stats in a mixed plan.
      // Its conditional marginal contribution is measured with the other stats in
      // the candidate held fixed; the plan's net gain also includes donor losses.
      const conditional =
        raised.length === 1 ? current : evalStats({ ...c.stats, [a]: invested[a] });
      const marginal =
        raised.length === 1
          ? c.rate
          : (c.score - objective(conditional)) / (c.stats[a] - invested[a]);
      const rate = Math.max(0, Math.min(c.rate, marginal));
      const absoluteRate = Math.min(
        absoluteGain(c.result, current) / c.depth,
        absoluteGain(c.result, conditional) /
          (raised.length === 1 ? c.depth : c.stats[a] - invested[a]),
      );
      rates.set(a, rate);
      absoluteRates.set(a, absoluteRate);
      const previous = byAttribute.get(a);
      if (
        rate > EPS &&
        (!previous ||
          rate > previous.rate + EPS ||
          (Math.abs(rate - previous.rate) <= EPS && better(c, previous.candidate)))
      )
        byAttribute.set(a, { candidate: c, rate, absoluteRate });
    }
    for (const t of allDamageTypes) {
      const rate = Math.max(
        0,
        ...raised
          .filter((a) => !!weapon.attackElementCorrect[t]?.[a])
          .map((a) => rates.get(a) ?? 0),
      );
      if (rate <= EPS) continue;
      const contributingRate = Math.max(
        0,
        ...raised
          .filter((a) => !!weapon.attackElementCorrect[t]?.[a])
          .map((a) => absoluteRates.get(a) ?? 0),
      );
      const update = (map: Map<AttackPowerType, Ranked>, delta: number) => {
        const previous = map.get(t);
        const absoluteRate = Math.min(contributingRate, delta / c.depth);
        if (
          !previous ||
          rate > previous.rate + EPS ||
          (Math.abs(rate - previous.rate) <= EPS && better(c, previous.candidate))
        )
          map.set(t, { candidate: c, rate, absoluteRate });
      };
      const damageDelta = (c.result.attackPower[t] ?? 0) - (current.attackPower[t] ?? 0);
      const spellDelta = (c.result.spellScaling[t] ?? 0) - (current.spellScaling[t] ?? 0);
      if (damageDelta > EPS) update(byDamage, damageDelta);
      if (spell && spellDelta > EPS) update(bySpell, spellDelta);
    }
    if (totalAR(c.result) > baseAR + EPS && better(c, byAR)) byAR = c;
  }
  let searched = false;
  function search() {
    if (searched) return;
    searched = true;
    if (overBudget || belowFloor || (!ar && !spell && !status)) return;
    // Avoid investing in attributes which cannot affect either damage, spell
    // scaling, or requirements; all attributes remain eligible as donors.
    const recipients = allAttributes.filter(
      (a) =>
        (weapon.requirements[a] ?? 0) > 0 ||
        allDamageTypes.some(
          (t) =>
            ((ar && (current.baseAttackPower[t] ?? 0) > 0) || spell) &&
            !!weapon.attackElementCorrect[t]?.[a] &&
            !!weapon.attributeScaling[current.upgradeLevel][a],
        ) ||
        (useStatus &&
          (buildupTypes.some((t) => !!weapon.attackElementCorrect[t]?.[a]) ||
            (a === "arc" && !!weapon.statusAdditionalCalcCorrectGraph))),
    );
    let frontier = [initial];
    const seen = new Set([keyOf(invested)]);
    for (let depth = 1; depth <= MAX_MOVES && frontier.length; depth++) {
      const next: Candidate[] = [];
      const visit = (stats: Attributes) => {
        const key = keyOf(stats);
        if (seen.has(key)) return;
        seen.add(key);
        const r = evalStats(stats);
        // A transfer must not sacrifice a requirement that was already met.
        if (r.ineffectiveAttributes.some((a) => !current.ineffectiveAttributes.includes(a))) return;
        const score = objective(r);
        if (!Number.isFinite(score)) return;
        const c = { stats, result: r, score, depth, rate: score / depth };
        record(c);
        next.push(c);
      };
      for (const c of frontier)
        for (const a of recipients) {
          // Monotone changes prevent adding and then removing the same point.
          if (c.stats[a] < invested[a] || c.stats[a] >= 99) continue;
          const raised = { ...c.stats, [a]: c.stats[a] + 1 };
          if (sum(raised) <= cap) visit(raised);
          for (const donor of allAttributes)
            if (
              donor !== a &&
              c.stats[donor] <= invested[donor] &&
              c.stats[donor] > floors[donor]
            ) {
              visit({ ...raised, [donor]: raised[donor] - 1 });
            }
        }
      // Keep the strongest full-allocation paths, including paths which
      // satisfy requirements before gains become visible. Bounded, not global.
      next.sort(
        (a, b) =>
          a.result.ineffectiveAttributes.length - b.result.ineffectiveAttributes.length ||
          b.score - a.score,
      );
      frontier = next.slice(0, BEAM_WIDTH);
    }
    evaluations.clear(); // Retain only the few winning plans, not all evaluated results.
  }
  const label = useStatus
    ? priorityLabels[priority]
    : useAR && useSpell
    ? "Equal priority (average AR and casting gains)"
    : useAR
    ? "AR priority"
    : useSpell
    ? "Spell scaling priority"
    : "No applicable objective";
  const sign = (n: number) => (n >= 0 ? "+" : "") + n.toFixed(2);
  const plan = (c: Candidate) => {
    const changes = allAttributes
      .filter((a) => c.stats[a] !== invested[a])
      .map((a) => `${a.toUpperCase()} ${invested[a]} → ${c.stats[a]}`)
      .join(", ");
    const spellDeltas = spellTypes
      .map(
        (t) =>
          `${t === AttackPowerType.MAGIC ? "Sorcery" : "Incantation"}: ${sign(
            (c.result.spellScaling[t] ?? 0) - (current.spellScaling[t] ?? 0),
          )}`,
      )
      .join("; ");
    return `${changes}\nAR: ${sign(totalAR(c.result) - baseAR)}${
      spellDeltas ? " · " + spellDeltas : ""
    }${buildupTypes
      .map(
        (t) =>
          " · " +
          (statusMetricEntries.find(([type]) => type === t)?.[2] ?? t) +
          ": " +
          sign(
            (c.result.effectiveStatusBuildup?.[t] ?? c.result.attackPower[t] ?? 0) -
              (current.effectiveStatusBuildup?.[t] ?? current.attackPower[t] ?? 0),
          ),
      )
      .join("")}\nObjective: ${sign(c.score)} units (${sign(c.rate)} per move); ${
      c.depth
    } move(s), ${sum(c.stats) - sum(invested)} new point(s).`;
  };
  const displays = new Map<string, ScalingEfficiencyDisplay>();
  return (
    metric: "ar" | "spell",
    type?: AttackPowerType,
    attribute?: Attribute,
  ): ScalingEfficiencyDisplay | undefined => {
    if (metric === "spell" && (!spell || type === undefined || !allDamageTypes.includes(type)))
      return;
    if (
      metric === "ar" &&
      type !== undefined &&
      (!allDamageTypes.includes(type) || !(current.baseAttackPower[type] ?? 0))
    )
      return;
    if (metric === "ar" && type === undefined && attribute === undefined && !ar) return;
    if (
      attribute &&
      !weapon.attributeScaling[current.upgradeLevel][attribute] &&
      !(useStatus && attribute === "arc" && weapon.statusAdditionalCalcCorrectGraph)
    )
      return;
    if (type !== undefined && current.ineffectiveAttackPowerTypes.includes(type)) return;
    if (
      metric === "ar" &&
      !attribute &&
      type === undefined &&
      current.ineffectiveAttackPowerTypes.some((t) => allDamageTypes.includes(t))
    )
      return;
    search();
    const key = `${metric}:${type}:${attribute}`;
    const cached = displays.get(key);
    if (cached) return cached;
    const ranked = attribute
      ? byAttribute.get(attribute)
      : type !== undefined
      ? (metric === "spell" ? bySpell : byDamage).get(type)
      : undefined;
    const candidate = attribute || type !== undefined ? ranked?.candidate : useStatus ? best : byAR;
    const absoluteRate =
      ranked?.absoluteRate ??
      (candidate
        ? (useStatus
            ? absoluteGain(candidate.result, current)
            : Math.min(
                absoluteGain(candidate.result, current),
                totalAR(candidate.result) - baseAR,
              )) / candidate.depth
        : 0);
    let cachedTitle: string | undefined;
    const result = {
      stage: affordableStage(ranked?.rate ?? candidate?.rate ?? 0, bestRate, absoluteRate),
      get title() {
        if (cachedTitle !== undefined) return cachedTitle;
        const title =
          `${label} — joint investment guidance\n${remaining} point(s) available. ${
            belowFloor
              ? startingMinimums
                ? "Entered stats below class/rune-adjusted minimum; correct them before searching."
                : "Entered stats below rune-adjusted minimum; correct them before searching."
              : overBudget
              ? "Current allocation exceeds budget; reduce invested stats first."
              : "Both spending and transfers are checked together."
          }\n` +
          (candidate
            ? `Best found improving plan for this cell:\n${plan(candidate)}`
            : "No improving plan for this cell found within the search. Grey is not necessarily a hard cap.") +
          (best
            ? `\n\nBest overall plan found:\n${plan(best)}`
            : "\nNo improving legal allocation found within the search.") +
          "\n\nColours use unrounded numerical gain per move: green ≥2, yellow ≥1 and below 2, orange above 0 and below 1. Grey means no improving plan found, not necessarily a hard cap. For status objectives, 0.5 effective buildup equals one guidance unit; combined guidance adds AR and buildup units (optimizer balances normalized progress separately). Equal retains its AR/casting average. Dual casting and multiple statuses are averaged within their channel. One move spends or transfers one point. The bounded five-move search is guidance, not a proof of global optimality.";
        return (cachedTitle =
          title +
          (ranked
            ? `\nConditional ranking rate: ${sign(
                ranked.rate,
              )} units per move (limited by its own contribution).`
            : "") +
          `\nNumerical return: ${absoluteRate.toFixed(2)} unrounded unit(s) per move.`);
      },
    };
    displays.set(key, result);
    return result;
  };
}
