import getWeaponAttack from "./calculator.ts";
import type { Weapon } from "./weapon.ts";
import { WeaponType } from "./weaponTypes.ts";
import { allDamageTypes, AttackPowerType } from "./attackPowerTypes.ts";
import {
  optimizerMetrics,
  makeOptimizerObjective,
  optimizeAttributes,
  type OptimizerContext,
  type OptimizerMetrics,
} from "./attributeOptimizer.ts";
import { attackOptions } from "./weaponBatch.ts";
import { validOptimizerAllocation } from "./attributeInvestment.ts";
import type { PhysicalAttackType } from "./physicalAttackTypes.ts";
import type { InvestmentPriority } from "./jointInvestment.ts";

export const recommendationGroups = ["melee", "weaponCatalyst", "staff", "seal", "dual"] as const;
export type RecommendationGroup = typeof recommendationGroups[number];
export const recommendationMeleeTypes: readonly WeaponType[] = [
  WeaponType.DAGGER,
  WeaponType.STRAIGHT_SWORD,
  WeaponType.GREATSWORD,
  WeaponType.COLOSSAL_SWORD,
  WeaponType.CURVED_SWORD,
  WeaponType.CURVED_GREATSWORD,
  WeaponType.KATANA,
  WeaponType.TWINBLADE,
  WeaponType.THRUSTING_SWORD,
  WeaponType.HEAVY_THRUSTING_SWORD,
  WeaponType.AXE,
  WeaponType.GREATAXE,
  WeaponType.HAMMER,
  WeaponType.GREAT_HAMMER,
  WeaponType.FLAIL,
  WeaponType.SPEAR,
  WeaponType.GREAT_SPEAR,
  WeaponType.HALBERD,
  WeaponType.REAPER,
  WeaponType.FIST,
  WeaponType.CLAW,
  WeaponType.WHIP,
  WeaponType.COLOSSAL_WEAPON,
  WeaponType.HAND_TO_HAND,
  WeaponType.PERFUME_BOTTLE,
  WeaponType.THROWING_BLADE,
  WeaponType.BACKHAND_BLADE,
  WeaponType.LIGHT_GREATSWORD,
  WeaponType.GREAT_KATANA,
  WeaponType.BEAST_CLAW,
  WeaponType.TORCH,
];
export function recommendationGroup(
  w: Pick<Weapon, "weaponType" | "sorceryTool" | "incantationTool">,
): RecommendationGroup | undefined {
  if (w.weaponType === WeaponType.DUAL_CATALYST) return "dual";
  if (w.weaponType === WeaponType.GLINTSTONE_STAFF) return "staff";
  if (w.weaponType === WeaponType.SACRED_SEAL) return "seal";
  if (!recommendationMeleeTypes.includes(w.weaponType)) return undefined;
  return w.sorceryTool || w.incantationTool ? "weaponCatalyst" : "melee";
}
export const recommendationFocuses = ["general", "damage", "poise", "stance", "critical"] as const;
export type RecommendationFocus = typeof recommendationFocuses[number];
// Specialized goals use absolute equipment-stat comparisons across eligible combat weapons.
// General retains the historical category-relative scoring formula.
export const recommendationFocusWeights: Record<
  Exclude<RecommendationFocus, "general">,
  readonly [number, number, number, number]
> = {
  damage: [0.25, 0.75, 0, 0],
  poise: [0.25, 0.35, 0.4, 0],
  stance: [0.2, 0.1, 0.7, 0],
  critical: [0.25, 0.25, 0, 0.5],
};
export interface RecommendationFilters {
  groups: RecommendationGroup[];
  physical: PhysicalAttackType[];
  categories: WeaponType[];
  affinities?: number[];
  focus?: RecommendationFocus;
}
const combatGroup = (g: RecommendationGroup) => g === "melee" || g === "weaponCatalyst";
export function matchesRecommendationFilters(w: Weapon, filters: RecommendationFilters): boolean {
  const group = recommendationGroup(w);
  if (!group || !filters.groups.includes(group)) return false;
  if (!combatGroup(group)) return true;
  return (
    (!filters.categories.length || filters.categories.includes(w.weaponType)) &&
    (!filters.physical.length ||
      filters.physical.some((t) => w.physicalAttackTypes?.includes(t))) &&
    (!filters.affinities?.length || filters.affinities.includes(w.affinityId))
  );
}
export const recommendationKey = (w: Pick<Weapon, "weaponName" | "affinityId" | "variant">) =>
  JSON.stringify([w.weaponName, w.affinityId, w.variant ?? ""]);
// Main table exclusion is opt-in; browsing filters never enable it automatically.
// Selected weapon families are excluded separately by recommendBuild.
export function recommendationExcludedIds(
  weapons: readonly Pick<Weapon, "weaponName" | "affinityId" | "variant">[],
  excludeCurrent: boolean,
): string[] {
  return excludeCurrent ? [...new Set(weapons.map(recommendationKey))].sort() : [];
}
export interface RecommendationRequest extends OptimizerContext {
  catalog: readonly Weapon[];
  excludedIds: readonly string[];
  selectedFamilies: readonly string[];
  filters: RecommendationFilters;
}
export interface RecommendationAlternative {
  name: string;
  affinityId: number;
  ar: number;
  poise: number;
  critical: number;
}
export interface Recommendation {
  id: string;
  name: string;
  family: string;
  type: WeaponType;
  group: RecommendationGroup;
  affinityId: number;
  physical?: PhysicalAttackType[];
  upgrade: number;
  metrics: OptimizerMetrics;
  poise: number;
  critical: number;
  utilization: number;
  efficiency?: number;
  score: number;
  alternative?: RecommendationAlternative;
}
export interface RecommendationResult {
  items: Recommendation[];
  screened: number;
  compared: number;
  nonlinearSkipped: number;
}
export type RecommendationResponse =
  | { kind: "progress"; message: string }
  | { kind: "result"; result: RecommendationResult }
  | { kind: "error"; message: string };
const cap = (x: number) => Math.max(0, Math.min(1, x));
const maxStats = { str: 99, dex: 99, int: 99, fai: 99, arc: 99 };
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const EPS = 1e-8;
type Candidate = Recommendation & {
  weapon: Weapon;
  priority: InvestmentPriority;
  channels: (keyof OptimizerMetrics)[];
  performance: number;
  additive: boolean;
};
// Apply the selected goal before eliminating candidates. Compare up to six families
// per group, with up to two variants per family for specialized combat goals.
// Nonlinear candidates use the screening score, not an invented exact efficiency.
export function recommendationScore(
  focus: RecommendationFocus,
  group: RecommendationGroup,
  utilization: number,
  categoryOutput: number,
  ar: number,
  poise: number,
  critical: number,
  efficiency?: number,
): number {
  if (focus === "general" || !combatGroup(group))
    return efficiency === undefined
      ? 0.7 * utilization + 0.3 * categoryOutput
      : 0.5 * utilization + 0.3 * categoryOutput + 0.2 * efficiency;
  const [compatWeight, arWeight, poiseWeight, critWeight] = recommendationFocusWeights[focus];
  // Preserve the 5:2 ratio of scaling utilization to budget efficiency within
  // compatibility; before budget evaluation, use utilization as its estimate.
  const compatibility =
    efficiency === undefined ? utilization : (5 * utilization + 2 * efficiency) / 7;
  return compatWeight * compatibility + arWeight * ar + poiseWeight * poise + critWeight * critical;
}
export function recommendBuild(
  request: RecommendationRequest,
  report: (message: string) => void = () => undefined,
): RecommendationResult {
  const { catalog, scenario, investment, filters } = request;
  const focus = filters.focus ?? "general";
  if (!validOptimizerAllocation(scenario.attributes, investment))
    throw Error("The optimized attributes no longer satisfy the budget.");
  const excluded = new Set(request.excludedIds),
    families = new Set(request.selectedFamilies);
  const candidates: Candidate[] = [];
  let screened = 0,
    compared = 0,
    nonlinearSkipped = 0;
  for (const w of catalog) {
    if (
      excluded.has(recommendationKey(w)) ||
      families.has(w.weaponName) ||
      !matchesRecommendationFilters(w, filters)
    )
      continue;
    const group = recommendationGroup(w)!;
    const options = attackOptions(w, scenario);
    const evaluate = (attributes: typeof scenario.attributes) =>
      getWeaponAttack({
        ...options,
        attributes,
        investedAttributes: attributes,
        skipScalingEfficiency: true,
      });
    const current = evaluate(scenario.attributes);
    if (current.ineffectiveAttributes.length) continue;
    const maximum = evaluate(maxStats),
      m = optimizerMetrics(w, current),
      max = optimizerMetrics(w, maximum);
    const useAR = (group === "melee" || group === "weaponCatalyst") && m.ar > 0;
    const channels: (keyof OptimizerMetrics)[] = [
      ...(useAR ? ["ar" as const] : []),
      ...(w.sorceryTool ? ["sorcery" as const] : []),
      ...(w.incantationTool ? ["incantation" as const] : []),
    ];
    if (!channels.length) continue;
    const baseAR = allDamageTypes.reduce<number>(
      (n, t) => n + (current.baseAttackPower[t] ?? 0),
      0,
    );
    const scaling = channels.map((k) => ({
      value: (m[k] ?? 0) - (k === "ar" ? baseAR : 100),
      maximum: (max[k] ?? 0) - (k === "ar" ? baseAR : 100),
    }));
    const usable = scaling.filter((s) => s.maximum > EPS);
    if (!usable.length) continue; // no scaling is not a synergy recommendation
    const utilization = 100 * mean(usable.map((s) => cap(s.value / s.maximum)));
    if (!Number.isFinite(utilization)) continue;
    const priority: InvestmentPriority =
      group === "melee" ? "ar" : group === "weaponCatalyst" ? "equal" : "spell";
    const objective = makeOptimizerObjective(w, current, priority);
    const relevant = allDamageTypes.filter(
      (t) =>
        (objective.useAR && (current.baseAttackPower[t] ?? 0) > 0) ||
        (objective.useSpell &&
          ((t === AttackPowerType.MAGIC && w.sorceryTool) ||
            (t === AttackPowerType.HOLY && w.incantationTool))),
    );
    const additive = relevant.every(
      (t) => !Object.keys(w.attackElementInfluence?.[t] ?? {}).length,
    );
    const visibleMetrics: OptimizerMetrics = {
      ar: useAR ? m.ar : 0,
      ...(m.sorcery !== undefined ? { sorcery: m.sorcery } : {}),
      ...(m.incantation !== undefined ? { incantation: m.incantation } : {}),
    };
    // Match optimizerTradeoffs: invested Strength/Dexterity multipliers are already
    // present in the engine result; do not apply them again or use effective two-hand STR.
    const poise = w.poise * 10 * (current.attributeBonusMultipliers?.poise ?? 1);
    const critical = (100 + w.crit) * (current.attributeBonusMultipliers?.critical ?? 1);
    candidates.push({
      id: recommendationKey(w),
      name: w.name,
      family: w.weaponName,
      type: w.weaponType,
      group,
      affinityId: w.affinityId,
      physical: w.physicalAttackTypes,
      upgrade: options.upgradeLevel,
      metrics: visibleMetrics,
      poise,
      critical,
      utilization,
      score: 0,
      performance: 0,
      weapon: w,
      priority,
      channels,
      additive,
    });
    screened++;
    if (screened % 256 === 0) report(`Screened ${screened.toLocaleString()} compatible variants…`);
  }
  const peaks = new Map<string, number>();
  for (const c of candidates)
    for (const k of c.channels) {
      const key = `${c.group}:${c.type}:${k}`;
      peaks.set(key, Math.max(peaks.get(key) ?? 0, c.metrics[k] ?? 0));
    }
  const combatPeaks = { ar: 0, poise: 0, critical: 0 };
  for (const c of candidates)
    if (combatGroup(c.group)) {
      combatPeaks.ar = Math.max(combatPeaks.ar, c.metrics.ar);
      combatPeaks.poise = Math.max(combatPeaks.poise, c.poise);
      combatPeaks.critical = Math.max(combatPeaks.critical, c.critical);
    }
  const ratio = (value: number, peak: number) => (peak > 0 ? 100 * cap(value / peak) : 0);
  const score = (c: Candidate) =>
    recommendationScore(
      focus,
      c.group,
      c.utilization,
      c.performance,
      ratio(c.metrics.ar, combatPeaks.ar),
      ratio(c.poise, combatPeaks.poise),
      ratio(c.critical, combatPeaks.critical),
      c.efficiency,
    );
  for (const c of candidates) {
    c.performance =
      100 *
      mean(
        c.channels.map((k) =>
          cap((c.metrics[k] ?? 0) / Math.max(1, peaks.get(`${c.group}:${c.type}:${k}`) ?? 0)),
        ),
      );
    c.score = score(c);
  }
  const familiesByGroup = new Map<string, Candidate[]>();
  for (const c of candidates)
    if (combatGroup(c.group)) {
      const key = JSON.stringify([c.group, c.family]);
      const variants = familiesByGroup.get(key) ?? [];
      variants.push(c);
      familiesByGroup.set(key, variants);
    }
  const alternativeFor = (c: Candidate): RecommendationAlternative | undefined => {
    const alternatives = familiesByGroup.get(JSON.stringify([c.group, c.family])) ?? [];
    const best = alternatives
      .filter((a) => a.affinityId !== c.affinityId && a.upgrade === c.upgrade)
      .sort((a, b) => b.metrics.ar - a.metrics.ar || a.id.localeCompare(b.id))[0];
    return best
      ? {
          name: best.name,
          affinityId: best.affinityId,
          ar: best.metrics.ar,
          poise: best.poise,
          critical: best.critical,
        }
      : undefined;
  };
  const byScore = (a: Candidate, b: Candidate) =>
    b.score - a.score ||
    b.performance - a.performance ||
    a.name.localeCompare(b.name) ||
    a.id.localeCompare(b.id);
  const items: Recommendation[] = [];
  for (const group of recommendationGroups) {
    const ranked = candidates.filter((c) => c.group === group).sort(byScore),
      seen = new Map<string, number>(),
      short: Candidate[] = [];
    const perFamily = focus !== "general" && combatGroup(group) ? 2 : 1;
    for (const c of ranked) {
      const count = seen.get(c.family) ?? 0;
      if (count >= perFamily || (!count && seen.size >= 6)) continue;
      seen.set(c.family, count + 1);
      short.push(c);
      if (short.length === 6 * perFamily) break;
    }
    for (const c of short) {
      if (!c.additive) {
        nonlinearSkipped++;
        continue;
      }
      report(`Checking budget efficiency: ${c.name}…`);
      const best = optimizeAttributes({
        weapon: c.weapon,
        scenario,
        investment: { ...investment, priority: c.priority, strategy: "maximum" },
        locked: [],
      });
      c.efficiency = best.efficiency;
      c.score = score(c);
      compared++;
    }
    // Approximate and exact values are explicitly distinguished in the UI.
    const chosen = new Set<string>();
    for (const c of short.sort(byScore)) {
      if (chosen.has(c.family)) continue;
      chosen.add(c.family);
      items.push({
        id: c.id,
        name: c.name,
        family: c.family,
        type: c.type,
        group: c.group,
        affinityId: c.affinityId,
        physical: c.physical,
        upgrade: c.upgrade,
        metrics: c.metrics,
        poise: c.poise,
        critical: c.critical,
        utilization: c.utilization,
        efficiency: c.efficiency,
        score: c.score,
        alternative: focus !== "general" ? alternativeFor(c) : undefined,
      });
      if (chosen.size === 2) break;
    }
  }
  return { items, screened, compared, nonlinearSkipped };
}
