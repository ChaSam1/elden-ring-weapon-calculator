import { normalizePlayerInvestment } from "../calculator/attributeInvestment.ts";
import { allAttributes, minimumAttributes, type Attributes } from "../calculator/attributes.ts";
import { WeaponType } from "../calculator/weaponTypes.ts";
import { allAttackPowerTypes, allStatusTypes } from "../calculator/attackPowerTypes.ts";
import { allWeakRateTypes } from "../calculator/weakRates.ts";
import type { SortBy } from "../search/sortWeapons.ts";
import type { AppState } from "./useAppState.ts";
import type { LayoutPreferences, SecondarySort } from "./weaponTable/tablePreferences.ts";
import type { NumericFilters } from "./weaponTable/weaponInsights.ts";

export function record(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}
const own = (o: object, key: string) => Object.prototype.hasOwnProperty.call(o, key);
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const boundedText = (v: unknown, max: number): v is string =>
  typeof v === "string" && v.length > 0 && v.length <= max;
export function stringList(value: unknown, max = 300, length = 256): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return [...new Set(value.slice(0, max).filter((v): v is string => boundedText(v, length)))];
}
const sortKeys = new Set<string>([
  "name",
  "totalAttack",
  "poise",
  "effectivePoise",
  "effectiveCrit",
  "effectiveStamCost",
  "stamDmg",
  "stamCost",
  "weight",
  "weightRate",
  "bowDist",
  "crit",
  "stability",
  "sortBy",
  "arPerWeight",
  "poisePerWeight",
  "arPerStamina",
  "poisePerStamina",
  "guardPerWeight",
  "maxWeaponAR",
  "remainingWeaponAR",
  "scalingSaturation",
  ...allAttackPowerTypes.flatMap((t) => [`${t}Attack`, `${t}SpellScaling`, `${t}GuardCutRate`]),
  ...allAttributes.flatMap((a) => [`${a}Scaling`, `${a}NextPointAR`, `${a}Requirement`]),
  ...allWeakRateTypes.map((t) => `${t}WeakRate`),
]);
export function validSort(value: unknown): value is SortBy {
  return typeof value === "string" && sortKeys.has(value);
}
export function normalizeSecondary(value: unknown): SecondarySort | undefined {
  const o = record(value);
  return o && validSort(o.key) ? { key: o.key, reverse: o.reverse === true } : undefined;
}
export function normalizeNumericFilters(value: unknown): NumericFilters {
  const o = record(value);
  const result: NumericFilters = {};
  if (!o) return result;
  for (const k of [
    "minAR",
    "maxWeight",
    "minPoise",
    "minCrit",
    "maxStamina",
    "minStatus",
  ] as const) {
    const v = o[k];
    if (finite(v) && v >= 0) result[k] = v;
  }
  const status = o.statusType;
  if (allStatusTypes.some((t) => t === status))
    result.statusType = status as NumericFilters["statusType"];
  return result;
}
export function normalizeLayoutSettings(value: unknown): LayoutPreferences {
  const o = record(value) ?? {};
  return {
    compact: o.compact === true,
    virtualRows: o.virtualRows === true,
    stickyName: o.stickyName === true,
    stickyHeaders: o.stickyHeaders === true,
    hideEmpty: o.hideEmpty === true,
    highlight: o.highlight === true,
    order: stringList(o.order) ?? [],
    groupOrder: stringList(o.groupOrder) ?? [],
    frozen: stringList(o.frozen) ?? [],
  };
}
export function validPresetName(name: string): boolean {
  return (
    boundedText(name, 100) &&
    name.trim() === name &&
    !own(Object.prototype, name) &&
    name !== "prototype"
  );
}
export type ColumnPresets = Record<string, { hidden: string[]; layout: LayoutPreferences }>;
export function normalizePresets(value: unknown): ColumnPresets {
  const o = record(value);
  const entries: [string, ColumnPresets[string]][] = [];
  for (const [name, raw] of Object.entries(o ?? {}).slice(0, 100)) {
    const p = record(raw);
    const hidden = stringList(p?.hidden);
    if (validPresetName(name) && hidden && record(p?.layout))
      entries.push([name, { hidden, layout: normalizeLayoutSettings(p?.layout) }]);
  }
  return Object.fromEntries(entries);
}
export function normalizePins(
  value: unknown,
  versions: readonly string[],
): Record<string, string[]> {
  const o = record(value) ?? {};
  return Object.fromEntries(
    versions.flatMap((version) => {
      const pins = stringList(o[version], 5000, 1024);
      return pins ? [[version, pins]] : [];
    }),
  );
}
const weaponTypes = new Set<number>(Object.values(WeaponType));
function numberList(value: unknown, allowed: ReadonlySet<number>): number[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const list = [
    ...new Set(
      value.slice(0, 300).filter((v): v is number => typeof v === "number" && allowed.has(v)),
    ),
  ];
  return list.length || value.length === 0 ? list : undefined;
}
export type AppPatch = Partial<Omit<AppState, "attributes" | "ghPages">> & {
  attributes?: Partial<Attributes>;
};
export function normalizeAppPatch(
  value: unknown,
  versions: readonly string[],
  affinityIds: ReadonlySet<number>,
): AppPatch {
  const o = record(value);
  if (!o) return {};
  // Read only known fields. Never merge arbitrary keys or trust type assertions on JSON.
  const next: { -readonly [K in keyof AppPatch]: AppPatch[K] } = {};
  if (typeof o.regulationVersionName === "string" && versions.includes(o.regulationVersionName))
    next.regulationVersionName = o.regulationVersionName as AppState["regulationVersionName"];
  if (record(o.attributeInvestment))
    next.attributeInvestment = normalizePlayerInvestment(o.attributeInvestment);
  const attrs = record(o.attributes);
  if (attrs) {
    const values: Partial<Attributes> = {};
    for (const a of allAttributes) {
      const n = attrs[a];
      if (finite(n)) values[a] = Math.max(minimumAttributes[a], Math.min(99, Math.trunc(n)));
    }
    next.attributes = values;
  }
  if (finite(o.upgradeLevel))
    next.upgradeLevel = Math.max(0, Math.min(25, Math.trunc(o.upgradeLevel)));
  for (const key of [
    "twoHanding",
    "includeDLC",
    "includeArcaneBonus",
    "effectiveOnly",
    "splitDamage",
    "showBaseDamage",
    "groupWeaponTypes",
    "numericalScaling",
    "showScalingAsPercent",
    "reverse",
  ] as const) {
    const v = o[key];
    if (typeof v === "boolean") next[key] = v;
  }
  const types = numberList(o.weaponTypes, weaponTypes);
  if (types) next.weaponTypes = types as WeaponType[];
  const affinities = numberList(o.affinityIds, affinityIds);
  if (affinities) next.affinityIds = affinities;
  if (validSort(o.sortBy)) next.sortBy = o.sortBy;
  if (Array.isArray(o.selectedWeapons)) {
    const seen = new Set<string>();
    const selected: AppState["selectedWeapons"] = [];
    for (const raw of o.selectedWeapons.slice(0, 1000)) {
      const p = record(raw);
      if (
        !p ||
        !boundedText(p.label, 256) ||
        !boundedText(p.value, 256) ||
        typeof p.type !== "string" ||
        p.type.length > 128 ||
        seen.has(p.value)
      )
        continue;
      seen.add(p.value);
      selected.push({ label: p.label, value: p.value, type: p.type });
    }
    if (selected.length || o.selectedWeapons.length === 0) next.selectedWeapons = selected;
  }
  return next;
}

// Affinity IDs and weapon names are regulation-specific. Retired-version links
// keep character/display settings but start with safe Reforged selections.
export function normalizeReforgedAppPatch(
  value: unknown,
  affinityIds: ReadonlySet<number>,
): AppPatch {
  const next = normalizeAppPatch(value, ["reforged"], affinityIds);
  const source = record(value);
  if (
    source &&
    typeof source.regulationVersionName === "string" &&
    ["latest", "vanilla", "convergence", "clevers"].includes(source.regulationVersionName)
  ) {
    return {
      ...next,
      regulationVersionName: "reforged",
      affinityIds: [0, -1],
      selectedWeapons: [],
    };
  }
  return next;
}

// A failed localStorage write must not discard the active session's imported settings.
// This fallback is intentionally in memory only, and holds only explicitly read/written keys.
const sessionValues = new Map<string, string>();
export function readSetting(key: string): string | null {
  if (sessionValues.has(key)) return sessionValues.get(key)!;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
export function writeSetting(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
    sessionValues.delete(key);
  } catch {
    sessionValues.set(key, value);
  }
}
export function readJSON(key: string): unknown {
  try {
    return JSON.parse(readSetting(key) ?? "null");
  } catch {
    return undefined;
  }
}
