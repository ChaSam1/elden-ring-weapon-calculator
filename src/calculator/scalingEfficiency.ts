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
// Match tableRenderers.round, including its floating point offset.
const displayedAR = (value: number) => Math.floor(value + 1e-9);
const labels: Record<EfficiencyStage, string> = {
  efficient: "Efficient scaling",
  diminishing: "Diminishing returns",
  severe: "Severe diminishing returns",
  capped: "Hard capped",
};
interface Profile { values: number[]; displayed: number[]; min: number; }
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
// a sustained drop to <=75% / <=40% of the best previous 5-point rate.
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
  let peak = 0;
  for (let s = min; s < hard; s++) {
    const end = Math.min(hard, s + WINDOW);
    const rate = Math.max(0, (values[end] - values[s]) / (end - s));
    peak = Math.max(peak, rate);
    const ratio = peak > EPS ? rate / peak : 1;
    raw[s] = ratio <= 0.4 ? 2 : ratio <= 0.75 ? 1 : 0;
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
  const stage: EfficiencyStage = level >= practical ? "capped" :
    stages[level] === 2 ? "severe" : stages[level] === 1 ? "diminishing" : "efficient";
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
    soft, severe, hard, practical,
    displayedNext: level === MAX ? 0 : displayed[level + 1] - displayed[level],
    displayedRemaining: Math.max(0, maxDisplayed - displayed[level]),
  };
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
}
export function makeScalingEfficiency(options: Options) {
  const { weapon, attributes, upgradeLevel, ineffectiveAttackPowerTypes,
    requirementStrength, effectiveStrength, evaluate, metric = "ar" } = options;
  const spell = metric === "spell";
  const unit = spell ? "spell scaling" : "AR";
  const profiles = new Map<string, Profile | undefined>();
  const displays = new Map<string, ScalingEfficiencyDisplay | undefined>();
  const exact = new Map<string, Partial<Record<AttackPowerType, number>>>();
  function getExact(attribute: Attribute, level: number) {
    const key = attribute + ':' + level;
    let result = exact.get(key);
    if (!result) {
      result = evaluate({ ...attributes, [attribute]: level });
      exact.set(key, result);
    }
    return result;
  }
  function getProfile(type: AttackPowerType, attribute: Attribute): Profile | undefined {
    const key = type + ':' + attribute;
    if (profiles.has(key)) return profiles.get(key);
    profiles.set(key, undefined);
    if (ineffectiveAttackPowerTypes.includes(type)) return;
    // Spell scaling is 100 times the multiplier, even when melee base AR is zero.
    const base = spell ? 100 : weapon.attack[upgradeLevel][type] ?? 0;
    const rule = weapon.attackElementCorrect[type]?.[attribute];
    const scaling = weapon.attributeScaling[upgradeLevel][attribute] ?? 0;
    const initial = weapon.attributeScaling[0][attribute] ?? 0;
    const coefficient = rule === true ? scaling : rule && initial ? rule * scaling / initial : 0;
    if (!base || !coefficient || !Number.isFinite(coefficient)) return;
    const req = weapon.requirements[attribute] ?? 0;
    let min = Math.max(1, minimumAttributes[attribute]);
    while (min < MAX && (attribute === 'str' ? requirementStrength(min) : min) < req) min++;
    const graph = weapon.calcCorrectGraphs[type];
    if (!graph) return;
    const values: number[] = [];
    const influenced = Object.keys(weapon.attackElementInfluence?.[type] ?? {}).length > 0;
    // With neutral influence, all other contributions are constant, so this is
    // exactly the variable AR contribution. For special rules, use the real engine.
    for (let s = min; s <= MAX; s++) {
      values[s] = influenced ? (getExact(attribute, s)[type] ?? 0) :
        base * coefficient * graph[attribute === 'str' ? effectiveStrength(s) : s];
      if (!Number.isFinite(values[s])) return;
    }
    if (!influenced && graph.every(v => Math.abs(v - graph[1]) <= EPS)) return;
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
  function getTotalProfile(attribute: Attribute): Profile | undefined {
    const list = allDamageTypes.map(type => getProfile(type, attribute))
      .filter((p): p is Profile => p !== undefined);
    if (!list.length) return;
    const min = Math.max(...list.map(p => p.min));
    const values: number[] = [];
    for (let s = min; s <= MAX; s++) values[s] = list.reduce((n, p) => n + p.values[s], 0);
    // For attribute grades, sum displayed gains across damage types.
    const displayed: number[] = [];
    for (let s = min; s <= MAX; s++) {
      displayed[s] = list.reduce((n, p) => n + p.displayed[s], 0);
    }
    return { values, displayed, min };
  }
  function describe(attribute: Attribute, a: Analysis): string {
    const sign = (v: number) => (v >= 0 ? '+' : '') + v.toFixed(2);
    const stageLabel = a.stage === "capped" && attributes[attribute] < a.hard
      ? "Practically hard capped" : labels[a.stage];
    return attribute.toUpperCase() + ' ' + attributes[attribute] + ': ' + stageLabel +
      '\nNext point: ' + sign(a.next) + ' ' + unit + ' (' + (a.displayedNext >= 0 ? '+' : '') + a.displayedNext + ' displayed)' +
      '\nRemaining potential: ' + a.remaining.toFixed(2) + ' ' + unit + ' (' + a.displayedRemaining + ' displayed)' +
      '\nEstimated soft caps: ' + (a.soft.join(', ') || 'none') +
      '\nSevere diminishing returns: ' + (a.severe.join(', ') || 'none') +
      '\nPractical hard cap: ' + a.practical + (a.practical === a.hard ? ' (no earlier practical cap)' : '') +
      '\nMathematical hard cap: ' + a.hard + (a.hard === MAX ? ' (stat limit)' : '');
  }
  // Lazy per-result cache; never run a full analysis for hidden columns.
  return (type?: AttackPowerType, attribute?: Attribute): ScalingEfficiencyDisplay | undefined => {
    const key = String(type) + ':' + String(attribute);
    if (displays.has(key)) return displays.get(key);
    displays.set(key, undefined);
    if (spell && (type === undefined || !(weapon.sorceryTool || weapon.incantationTool))) return;
    if (type !== undefined && (!allDamageTypes.includes(type) || ineffectiveAttackPowerTypes.includes(type))) return;
    if (type === undefined && ineffectiveAttackPowerTypes.some(t => allDamageTypes.includes(t))) return;
    const analyses: { attribute: Attribute; analysis: Analysis }[] = [];
    for (const a of attribute ? [attribute] : allAttributes) {
      const profile = type === undefined ? getTotalProfile(a) : getProfile(type, a);
      if (!profile) continue;
      const analysis = analyzeScalingProfile(profile, attributes[a]);
      if (analysis) analyses.push({ attribute: a, analysis });
    }
    if (!analyses.length) return;
    // A mixed damage cell is grey only if every contributing stat is capped.
    // Among the remaining stats retain the original next-AR ranking.
    analyses.sort((a,b) => Number(a.analysis.stage === "capped") - Number(b.analysis.stage === "capped") ||
      b.analysis.next - a.analysis.next || b.analysis.remaining - a.analysis.remaining);
    const best = analyses[0];
    let cachedTitle: string | undefined;
    const result = {
      stage: best.analysis.stage,
      get title() {
        return cachedTitle ??= (attribute && !spell ? 'Total weapon AR' : (spell ? 'This spell scaling type' : 'This damage type') +
        (analyses.length > 1 ? ' — colour follows best uncapped stat (if any): ' + best.attribute.toUpperCase() : '')) +
        '\n\n' + analyses.map(a => describe(a.attribute, a.analysis)).join('\n\n') +
        '\n\nSoft caps: sustained 5-point unrounded ' + unit + ' gains (75% / 40% of prior peak).' +
        '\nPractical hard cap: no later full 5-point window averages at least 1 marginal ' + unit + ' per point (before rounding; displayed gains shown separately).';
      },
    };
    displays.set(key, result);
    return result;
  };
}
