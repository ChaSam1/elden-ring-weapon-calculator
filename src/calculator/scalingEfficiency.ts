import { allAttributes, minimumAttributes, type Attribute, type Attributes } from "./attributes.ts";
import { allDamageTypes, type AttackPowerType } from "./attackPowerTypes.ts";
import type { Weapon } from "./weapon.ts";

export type EfficiencyStage = "efficient" | "diminishing" | "severe" | "capped";
export interface ScalingEfficiencyDisplay {
  stage: EfficiencyStage;
  title: string;
}
const EPS = 1e-8;
const MAX = 99;
const WINDOW = 5;
// Practical threshold in marginal AR per invested attribute point.
const PRACTICAL_MIN_AR = 1;
// Fixed numerical return threshold; shared by ordinary and budget guidance.
export const WEAK_GAIN_PER_POINT = 1;
export const EFFICIENT_GAIN_PER_POINT = 2;
export function numericalReturnStage(rate: number): EfficiencyStage {
  if (rate <= EPS) return "capped";
  if (rate + EPS >= EFFICIENT_GAIN_PER_POINT) return "efficient";
  if (rate + EPS >= WEAK_GAIN_PER_POINT) return "diminishing";
  return "severe";
}
// Match tableRenderers.round, including its floating point offset.
const displayedAR = (value: number) => Math.floor(value + 1e-9);
const labels: Record<EfficiencyStage, string> = {
  efficient: "Efficient scaling",
  diminishing: "Diminishing returns",
  severe: "Severe diminishing returns",
  capped: "Hard capped",
};
interface Profile {
  values: number[];
  displayed: number[];
  min: number;
}
interface Analysis {
  stage: EfficiencyStage;
  next: number;
  remaining: number;
  soft: number[];
  severe: number[];
  hard: number;
  practical: number;
  displayedNext: number;
  displayedRemaining: number;
}

// A soft cap is a display heuristic, not a game parameter:
// a sustained drop below 2 / 1 units per point in the next five-point window.
// Mathematical cap: end of further positive unrounded gains.
// Practical cap: no later full rolling window meets the marginal AR threshold.
// Use the final full window rather than a noisy single-point end window.
export function analyzeScalingProfile(profile: Profile, level: number): Analysis | undefined {
  const { values, displayed, min } = profile;
  if (level < min || level > MAX || !Number.isFinite(values[level])) return;
  let hard = min;
  for (let s = min; s < MAX; s++) {
    if (values[s + 1] - values[s] > EPS) hard = s + 1;
  }
  let practical = hard;
  const practicalWindow = Math.min(WINDOW, MAX - min);
  if (practicalWindow > 0) {
    let lastWorthwhile = min - 1;
    for (let s = min; s + practicalWindow <= MAX; s++) {
      // Classify from the attribute's gain, not the difference between two
      // separately rounded totals. Other stats can shift those totals across
      // integer boundaries without changing this attribute's actual efficiency.
      const gain = values[s + practicalWindow] - values[s];
      if (gain + EPS >= PRACTICAL_MIN_AR * practicalWindow) lastWorthwhile = s;
    }
    // If even the final full window is worthwhile, keep the mathematical cap.
    // Otherwise no later full window recovers the threshold.
    if (lastWorthwhile < MAX - practicalWindow) {
      practical = Math.min(hard, Math.max(min, lastWorthwhile + 1));
    }
  }
  const raw: number[] = [];
  for (let s = min; s < hard; s++) {
    const end = Math.min(hard, s + WINDOW);
    const rate = Math.max(0, (values[end] - values[s]) / (end - s));
    raw[s] = rate + EPS >= EFFICIENT_GAIN_PER_POINT ? 0 : rate + EPS >= WEAK_GAIN_PER_POINT ? 1 : 2;
  }
  const stages: number[] = [];
  const soft: number[] = [];
  const severe: number[] = [];
  for (let s = min; s < hard; s++) {
    let stage = raw[s];
    for (let t = s + 1; t < Math.min(hard, s + WINDOW); t++) {
      stage = Math.min(stage, raw[t]);
    }
    stages[s] = stage;
    const previous = stages[s - 1] ?? 0;
    if (stage >= 1 && previous < 1) soft.push(s);
    if (stage >= 2 && previous < 2) severe.push(s);
  }
  const end = Math.min(hard, level + WINDOW);
  const forwardRate = end > level ? (values[end] - values[level]) / (end - level) : 0;
  // A short plateau may still lead to positive gains later; reserve grey for a true cap.
  const stage: EfficiencyStage =
    level >= hard ? "capped" : forwardRate <= EPS ? "severe" : numericalReturnStage(forwardRate);
  let maxFuture = values[level];
  let maxDisplayed = displayed[level];
  for (let s = level + 1; s <= MAX; s++) {
    maxFuture = Math.max(maxFuture, values[s]);
    maxDisplayed = Math.max(maxDisplayed, displayed[s]);
  }
  return {
    stage,
    next: level === MAX ? 0 : values[level + 1] - values[level],
    remaining: Math.max(0, maxFuture - values[level]),
    soft,
    severe,
    hard,
    practical,
    displayedNext: level === MAX ? 0 : displayed[level + 1] - displayed[level],
    displayedRemaining: Math.max(0, maxDisplayed - displayed[level]),
  };
}

// Compare short affordable investment paths, not an all-stats-99 projection.
// The best prefix average within five points handles short rounding/curve plateaus.
export function affordableScaling(values: readonly number[], level: number, remaining: number) {
  const end = Math.min(MAX, level + Math.max(0, Math.trunc(remaining)));
  let rate = 0,
    potential = 0;
  for (let s = level + 1; s <= end; s++) {
    const gain = values[s] - values[level];
    if (!Number.isFinite(gain)) continue;
    potential = Math.max(potential, gain);
    if (s - level <= WINDOW) rate = Math.max(rate, gain / (s - level));
  }
  return { rate, potential, end };
}
export function affordableStage(rate: number, best: number, absoluteRate = rate): EfficiencyStage {
  if (rate <= EPS || best <= EPS) return "capped";
  return numericalReturnStage(absoluteRate);
}
interface Options {
  weapon: Weapon;
  attributes: Attributes;
  upgradeLevel: number;
  ineffectiveAttackPowerTypes: AttackPowerType[];
  requirementStrength: (level: number) => number;
  effectiveStrength: (level: number) => number;
  evaluate: (attributes: Attributes) => Partial<Record<AttackPowerType, number>>;
  metric?: "ar" | "spell";
  remainingAttributePoints?: number;
}
export function makeScalingEfficiency(options: Options) {
  const {
    weapon,
    attributes,
    upgradeLevel,
    ineffectiveAttackPowerTypes,
    requirementStrength,
    effectiveStrength,
    evaluate,
    metric = "ar",
    remainingAttributePoints,
  } = options;
  const spell = metric === "spell";
  const unit = spell ? "spell scaling" : "AR";
  const profiles = new Map<string, Profile | undefined>();
  const displays = new Map<string, ScalingEfficiencyDisplay | undefined>();
  const exact = new Map<string, Partial<Record<AttackPowerType, number>>>();
  function getExact(attribute: Attribute, level: number) {
    const key = attribute + ":" + level;
    let result = exact.get(key);
    if (!result) {
      result = evaluate({ ...attributes, [attribute]: level });
      exact.set(key, result);
    }
    return result;
  }
  function getProfile(type: AttackPowerType, attribute: Attribute): Profile | undefined {
    const key = type + ":" + attribute;
    if (profiles.has(key)) return profiles.get(key);
    profiles.set(key, undefined);
    if (ineffectiveAttackPowerTypes.includes(type)) return;
    // Spell scaling is 100 times the multiplier, even when melee base AR is zero.
    const base = spell ? 100 : weapon.attack[upgradeLevel][type] ?? 0;
    const rule = weapon.attackElementCorrect[type]?.[attribute];
    const scaling = weapon.attributeScaling[upgradeLevel][attribute] ?? 0;
    const initial = weapon.attributeScaling[0][attribute] ?? 0;
    const coefficient = rule === true ? scaling : rule && initial ? (rule * scaling) / initial : 0;
    if (!base || !coefficient || !Number.isFinite(coefficient)) return;
    const req = weapon.requirements[attribute] ?? 0;
    let min = Math.max(1, minimumAttributes[attribute]);
    while (min < MAX && (attribute === "str" ? requirementStrength(min) : min) < req) min++;
    const graph = weapon.calcCorrectGraphs[type];
    if (!graph) return;
    const values: number[] = [];
    const influenced = Object.keys(weapon.attackElementInfluence?.[type] ?? {}).length > 0;
    // With neutral influence, all other contributions are constant, so this is
    // exactly the variable AR contribution. For special rules, use the real engine.
    for (let s = min; s <= MAX; s++) {
      values[s] = influenced
        ? getExact(attribute, s)[type] ?? 0
        : base * coefficient * graph[attribute === "str" ? effectiveStrength(s) : s];
      if (!Number.isFinite(values[s])) return;
    }
    if (!influenced && graph.every((v) => Math.abs(v - graph[1]) <= EPS)) return;
    // A neutral profile contains only the variable attribute contribution.
    // Anchor it to the actual current scaling AR before truncating, so other
    // attributes' fractional contributions are included in the display.
    const currentLevel = attributes[attribute];
    if (!Number.isFinite(values[currentLevel])) return;
    const actual = getExact(attribute, currentLevel)[type];
    if (actual === undefined || !Number.isFinite(actual)) return;
    const offset = actual - (spell ? 0 : base) - values[currentLevel];
    const displayed: number[] = [];
    for (let s = min; s <= MAX; s++) {
      displayed[s] = displayedAR(values[s] + offset);
    }
    const profile = { values, displayed, min };
    profiles.set(key, profile);
    return profile;
  }
  const totals = new Map<Attribute, Profile | undefined>();
  function getTotalProfile(attribute: Attribute): Profile | undefined {
    if (totals.has(attribute)) return totals.get(attribute);
    totals.set(attribute, undefined);
    const list = allDamageTypes
      .map((type) => getProfile(type, attribute))
      .filter((p): p is Profile => p !== undefined);
    if (!list.length) return;
    const min = Math.max(...list.map((p) => p.min));
    const values: number[] = [];
    for (let s = min; s <= MAX; s++) values[s] = list.reduce((n, p) => n + p.values[s], 0);
    // For attribute grades, sum displayed gains across damage types.
    const displayed: number[] = [];
    for (let s = min; s <= MAX; s++) {
      displayed[s] = list.reduce((n, p) => n + p.displayed[s], 0);
    }
    const totalProfile = { values, displayed, min };
    totals.set(attribute, totalProfile);
    return totalProfile;
  }
  function describe(attribute: Attribute, a: Analysis): string {
    const sign = (v: number) => (v >= 0 ? "+" : "") + v.toFixed(2);
    const stageLabel = labels[a.stage];
    return (
      attribute.toUpperCase() +
      " " +
      attributes[attribute] +
      ": " +
      stageLabel +
      "\nNext point: " +
      sign(a.next) +
      " " +
      unit +
      " (" +
      (a.displayedNext >= 0 ? "+" : "") +
      a.displayedNext +
      " displayed)" +
      "\nRemaining potential: " +
      a.remaining.toFixed(2) +
      " " +
      unit +
      " (" +
      a.displayedRemaining +
      " displayed)" +
      "\nEstimated soft caps: " +
      (a.soft.join(", ") || "none") +
      "\nSevere diminishing returns: " +
      (a.severe.join(", ") || "none") +
      "\nPractical threshold: " +
      a.practical +
      (a.practical === a.hard ? " (no earlier practical threshold)" : "") +
      "\nMathematical hard cap: " +
      a.hard +
      (a.hard === MAX ? " (stat limit)" : "")
    );
  }
  const rankCache = new Map<string, { rates: Map<Attribute, number>; bestRate: number }>();
  function getBudgetRanks(type?: AttackPowerType) {
    const key = spell ? String(type) : "total AR";
    const cached = rankCache.get(key);
    if (cached) return cached;
    const rates = new Map<Attribute, number>();
    let bestRate = 0;
    if (remainingAttributePoints !== undefined && remainingAttributePoints > 0) {
      for (const a of allAttributes) {
        const rankProfile = spell && type !== undefined ? getProfile(type, a) : getTotalProfile(a);
        if (!rankProfile) continue;
        const rate = affordableScaling(
          rankProfile.values,
          attributes[a],
          remainingAttributePoints,
        ).rate;
        rates.set(a, rate);
        bestRate = Math.max(bestRate, rate);
      }
    }
    const result = { rates, bestRate };
    rankCache.set(key, result);
    return result;
  }
  // Lazy per-result cache; never run a full analysis for hidden columns.
  return (type?: AttackPowerType, attribute?: Attribute): ScalingEfficiencyDisplay | undefined => {
    const key = String(type) + ":" + String(attribute);
    if (displays.has(key)) return displays.get(key);
    displays.set(key, undefined);
    if (spell && (type === undefined || !(weapon.sorceryTool || weapon.incantationTool))) return;
    if (
      type !== undefined &&
      (!allDamageTypes.includes(type) || ineffectiveAttackPowerTypes.includes(type))
    )
      return;
    if (type === undefined && ineffectiveAttackPowerTypes.some((t) => allDamageTypes.includes(t)))
      return;
    const analyses: {
      attribute: Attribute;
      analysis: Analysis;
      budget?: ReturnType<typeof affordableScaling>;
      rankRate?: number;
    }[] = [];
    // AR grades and components rank their contributing stats by whole-weapon AR;
    // spells rank stats by the actual selected spell scaling multiplier.
    const { rates: rankRates, bestRate } = getBudgetRanks(type);
    for (const a of attribute ? [attribute] : allAttributes) {
      const profile = type === undefined ? getTotalProfile(a) : getProfile(type, a);
      if (!profile) continue;
      const analysis = analyzeScalingProfile(profile, attributes[a]);
      if (analysis) {
        if (remainingAttributePoints === undefined) analyses.push({ attribute: a, analysis });
        else {
          const budget = affordableScaling(profile.values, attributes[a], remainingAttributePoints);
          const rankRate = budget.rate > EPS ? rankRates.get(a) ?? budget.rate : 0;
          analyses.push({ attribute: a, analysis, budget, rankRate });
        }
      }
    }
    if (!analyses.length) return;
    // A mixed damage cell is grey only if every contributing stat is capped.
    // Among the remaining stats retain the original next-AR ranking.
    if (remainingAttributePoints !== undefined)
      analyses.sort((a, b) => (b.rankRate ?? 0) - (a.rankRate ?? 0));
    else
      analyses.sort(
        (a, b) =>
          Number(a.analysis.stage === "capped") - Number(b.analysis.stage === "capped") ||
          b.analysis.next - a.analysis.next ||
          b.analysis.remaining - a.analysis.remaining,
      );
    const best = analyses[0];
    let cachedTitle: string | undefined;
    const result = {
      stage:
        remainingAttributePoints === undefined
          ? best.analysis.stage
          : affordableStage(best.rankRate ?? 0, bestRate),
      get title() {
        return (cachedTitle ??=
          (attribute && !spell
            ? "Total weapon AR"
            : (spell ? "This spell scaling type" : "This damage type") +
              (analyses.length > 1
                ? (remainingAttributePoints === undefined
                    ? " — colour follows best uncapped stat (if any): "
                    : " — best affordable contributing stat (if any): ") +
                  best.attribute.toUpperCase()
                : "")) +
          (remainingAttributePoints === undefined
            ? ""
            : "\n\nBudget mode — " +
              remainingAttributePoints +
              " point(s) available." +
              "\n" +
              (remainingAttributePoints === 0
                ? "No affordable investment. Grey is budget exhaustion, not necessarily a hard cap."
                : "Colour uses numerical gain per point: green ≥2, yellow ≥1 and below 2, orange above 0 and below 1. Grey = no positive short-window gain.") +
              "\n" +
              analyses
                .map(
                  (a) =>
                    a.attribute.toUpperCase() +
                    ": affordable average " +
                    (a.budget?.rate ?? 0).toFixed(2) +
                    " " +
                    unit +
                    "/point; ranking rate " +
                    (a.rankRate ?? 0).toFixed(2) +
                    " " +
                    (spell ? "spell scaling" : "total AR") +
                    "/point; single-stat affordable gain up to +" +
                    (a.budget?.potential ?? 0).toFixed(2) +
                    " (through effective " +
                    a.budget?.end +
                    ").",
                )
                .join("\n") +
              "\nEach estimate spends the same shared pool separately; do not add them together. Not a globally optimal allocation. Unrestricted cap reference below:") +
          "\n\n" +
          analyses.map((a) => describe(a.attribute, a.analysis)).join("\n\n") +
          "\n\nSoft caps: sustained 5-point unrounded " +
          unit +
          " gains below 2 or below 1 per point. Positive gains are not hard capped." +
          "\nPractical threshold: no later full 5-point window averages at least 1 marginal " +
          unit +
          " per point (before rounding; displayed gains shown separately).");
      },
    };
    displays.set(key, result);
    return result;
  };
}
