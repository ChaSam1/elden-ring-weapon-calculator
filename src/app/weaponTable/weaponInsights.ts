import {
  allDamageTypes,
  allStatusTypes,
  AttackPowerType,
  type Attribute,
  type Weapon,
  type WeaponAttackResult,
} from "../../calculator/calculator.ts";
import { damageTypeLabels } from "../uiUtils.ts";
import type { WeaponTableRowData } from "./WeaponTable.tsx";
export const insightAttributes = ["str", "dex", "int", "fai", "arc"] as const;
export const totalAR = (r: WeaponAttackResult) =>
  allDamageTypes.reduce<number>((sum, t) => sum + (r.attackPower[t] ?? 0), 0);
export const baseAR = (r: WeaponAttackResult) =>
  allDamageTypes.reduce<number>((sum, t) => sum + (r.baseAttackPower[t] ?? 0), 0);
const weaponKeys = new WeakMap<Weapon, string>();
export function weaponKey(w: Weapon): string {
  let key = weaponKeys.get(w);
  if (key === undefined) {
    key = JSON.stringify([w.weaponName, w.affinityId, w.variant ?? ""]);
    weaponKeys.set(w, key);
  }
  return key;
}
export const effectivePoise = ([w, r]: WeaponTableRowData) =>
  w.poise * 10 * (r.attributeBonusMultipliers?.poise ?? 1);
export const effectiveCrit = ([w, r]: WeaponTableRowData) =>
  (100 + w.crit) * (r.attributeBonusMultipliers?.critical ?? 1);
export const effectiveStamina = ([w, r]: WeaponTableRowData) =>
  w.stamCost * (r.attributeBonusMultipliers?.staminaCost ?? 1);
export const metricDefinitions = [
  ["arPerWeight", "AR / Wgt", "Total AR per unit weight"],
  ["poisePerWeight", "Poise / Wgt", "Effective poise per unit weight"],
  ["arPerStamina", "AR / Stam", "Relative AR efficiency (not damage per actual stamina point)"],
  [
    "poisePerStamina",
    "Poise / Stam",
    "Relative poise efficiency (not poise per actual stamina point)",
  ],
  ["guardPerWeight", "Guard / Wgt", "Physical guarded damage negation per unit weight"],
  [
    "maxWeaponAR",
    "99 AR",
    "AR at all five offensive attributes at 99, current upgrade and hand setting",
  ],
  ["remainingWeaponAR", "AR left", "Additional AR at all five offensive attributes at 99"],
  [
    "scalingSaturation",
    "Scaling %",
    "Current scaling AR / scaling AR at all five attributes at 99",
  ],
] as const;
export type InsightMetric = typeof metricDefinitions[number][0];
export function isInsightMetric(value: string): value is InsightMetric {
  return metricDefinitions.some((m) => m[0] === value);
}
const maxCache = new WeakMap<WeaponAttackResult, number>();
function maximumAR(r: WeaponAttackResult) {
  if (maxCache.has(r)) return maxCache.get(r)!;
  const max = r.evaluateWeaponScenario?.({ str: 99, dex: 99, int: 99, fai: 99, arc: 99 });
  const value = max ? totalAR(max) : NaN;
  maxCache.set(r, value);
  return value;
}
export function insightMetric(row: WeaponTableRowData, key: InsightMetric): number | undefined {
  const [w, r] = row;
  const ar = totalAR(r),
    p = effectivePoise(row),
    stamina = effectiveStamina(row);
  let v: number;
  switch (key) {
    case "arPerWeight":
      v = ar / w.weight;
      break;
    case "poisePerWeight":
      v = p / w.weight;
      break;
    case "arPerStamina":
      v = ar / stamina;
      break;
    case "poisePerStamina":
      v = p / stamina;
      break;
    case "guardPerWeight":
      v = (r.guardCutRate[AttackPowerType.PHYSICAL] ?? 0) / w.weight;
      break;
    case "maxWeaponAR":
      v = maximumAR(r);
      break;
    case "remainingWeaponAR":
      v = maximumAR(r) - ar;
      break;
    case "scalingSaturation": {
      const max = maximumAR(r) - baseAR(r);
      v = max > 0 && ar >= baseAR(r) ? (100 * (ar - baseAR(r))) / max : NaN;
      break;
    }
  }
  return Number.isFinite(v) ? v : undefined;
}
export type NumericFilters = {
  minAR?: number;
  maxWeight?: number;
  minPoise?: number;
  minCrit?: number;
  maxStamina?: number;
  minStatus?: number;
  statusType?: AttackPowerType;
};
export const noFilters: NumericFilters = {};
export function matchesNumeric(row: WeaponTableRowData, f: NumericFilters) {
  const [w, r] = row;
  return (
    (f.minAR === undefined || totalAR(r) >= f.minAR) &&
    (f.maxWeight === undefined || w.weight <= f.maxWeight) &&
    (f.minPoise === undefined || effectivePoise(row) >= f.minPoise) &&
    (f.minCrit === undefined || effectiveCrit(row) >= f.minCrit) &&
    (f.maxStamina === undefined || 100 * effectiveStamina(row) <= f.maxStamina) &&
    (f.minStatus === undefined ||
      (f.statusType !== undefined
        ? r.attackPower[f.statusType] ?? 0
        : Math.max(0, ...allStatusTypes.map((t) => r.attackPower[t] ?? 0))) >= f.minStatus)
  );
}
type ARProfilePoint = { level: number; ar: number; base: number };
const profileCache = new WeakMap<WeaponAttackResult, Map<string, ARProfilePoint[]>>();
export function getARProfile(r: WeaponAttackResult, attribute: Attribute, min: number) {
  let profiles = profileCache.get(r);
  if (!profiles) {
    profiles = new Map();
    profileCache.set(r, profiles);
  }
  const key = `${attribute}:${min}`;
  const cached = profiles.get(key);
  if (cached) return cached;
  const points: ARProfilePoint[] = [];
  for (let level = min; level <= 99; level++) {
    const sample = r.evaluateWeaponScenario?.({ [attribute]: level });
    if (sample) points.push({ level, ar: totalAR(sample), base: baseAR(sample) });
  }
  profiles.set(key, points);
  return points;
}
export function exportWeaponRows(rows: readonly WeaponTableRowData[]) {
  const head = [
    "Weapon",
    "Affinity ID",
    "Variant",
    "Upgrade",
    "Total AR",
    "Base AR",
    "Weight",
    "Weight Rate",
    "Poise",
    "Effective Poise",
    "Critical",
    "Effective Critical",
    "Stamina Cost %",
    "Effective Stamina Cost %",
    ...allDamageTypes.map((t) => damageTypeLabels.get(t) ?? `Damage ${t}`),
    ...allStatusTypes.map((t) => damageTypeLabels.get(t) ?? `Status ${t}`),
    ...insightAttributes.map((a) => `Next ${a.toUpperCase()} AR`),
  ];
  const cell = (v: string | number | undefined) => {
    let s = String(v ?? "");
    if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  };
  const data = rows.map((row) => {
    const [w, r] = row;
    return [
      w.name,
      w.affinityId,
      w.variant,
      r.upgradeLevel,
      totalAR(r),
      baseAR(r),
      w.weight,
      w.weightRate,
      w.poise * 10,
      effectivePoise(row),
      w.crit + 100,
      effectiveCrit(row),
      w.stamCost * 100,
      effectiveStamina(row) * 100,
      ...allDamageTypes.map((t) => r.attackPower[t] ?? 0),
      ...allStatusTypes.map((t) => r.attackPower[t] ?? 0),
      ...insightAttributes.map((a) => {
        const v = r.getNextPointARGain?.(a);
        return v?.atLimit ? undefined : v?.gain;
      }),
    ];
  });
  const csv = [head, ...data].map((r) => r.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "weapon-comparison.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
