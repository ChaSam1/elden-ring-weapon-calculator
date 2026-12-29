import {
  normalizeLayoutSettings,
  normalizeSecondary,
  readJSON,
  writeSetting,
} from "../settingsValidation.ts";
import type {
  WeaponTableColumnDef,
  WeaponTableColumnGroupDef,
  WeaponTableRowData,
} from "./WeaponTable.tsx";
import type { SortBy } from "../../search/sortWeapons.ts";
import { type AttackPowerType } from "../../calculator/calculator.ts";
import {
  totalAR,
  effectivePoise,
  effectiveCrit,
  effectiveStamina,
  insightMetric,
  isInsightMetric,
} from "./weaponInsights.ts";
export type LayoutPreferences = {
  compact: boolean;
  virtualRows: boolean;
  stickyName: boolean;
  stickyHeaders: boolean;
  hideEmpty: boolean;
  highlight: boolean;
  order: string[];
  groupOrder: string[];
  frozen: string[];
};
export const defaultLayout: LayoutPreferences = {
  compact: false,
  virtualRows: true,
  stickyName: false,
  stickyHeaders: true,
  hideEmpty: false,
  highlight: false,
  order: [],
  groupOrder: [],
  frozen: [],
};
export const layoutKey = "err-table-layout-v1";
export function readStored<T>(key: string, fallback: T): T {
  return (readJSON(key) ?? fallback) as T;
}
export function saveStored(key: string, value: unknown) {
  writeSetting(key, JSON.stringify(value));
}
export const normalizeLayout = normalizeLayoutSettings;
export const columnId = (g: WeaponTableColumnGroupDef, c: WeaponTableColumnDef) =>
  g.key + ":" + c.key;
export function orderByIds<T>(
  items: readonly T[],
  getId: (v: T) => string,
  order: readonly string[],
): T[] {
  const positions = new Map(order.map((v, i) => [v, i]));
  return [...items].sort(
    (a, b) => (positions.get(getId(a)) ?? Infinity) - (positions.get(getId(b)) ?? Infinity) || 0,
  );
}
export function moveId(order: readonly string[], id: string, step: number) {
  const list = [...order];
  const i = list.indexOf(id),
    j = i + step;
  if (i < 0 || j < 0 || j >= list.length) return list;
  [list[i], list[j]] = [list[j], list[i]];
  return list;
}
// Only damage/status columns known to be empty. Don't hide total AR, guard or stats.
export function emptyDamageColumn(
  g: WeaponTableColumnGroupDef,
  c: WeaponTableColumnDef,
  types: ReadonlySet<AttackPowerType>,
) {
  const m = c.key.match(/^(\d+)Attack$/);
  return (
    (g.key === "attack" || g.key === "statusEffects") &&
    !!m &&
    !types.has(Number(m[1]) as AttackPowerType)
  );
}
function groupWidth(g: WeaponTableColumnGroupDef) {
  const sx = g.sx;
  return sx && typeof sx === "object" && "width" in sx && typeof sx.width === "number"
    ? sx.width
    : 320;
}
export function applyFrozenGroups(
  groups: WeaponTableColumnGroupDef[],
  prefs: LayoutPreferences,
): WeaponTableColumnGroupDef[] {
  if (
    !prefs.stickyName &&
    !groups.some((g) => g.columns.some((c) => prefs.frozen.includes(columnId(g, c))))
  )
    return groups;
  const name = groups.find((g) => g.key === "name");
  const pinned: WeaponTableColumnGroupDef[] = [];
  const remainder: WeaponTableColumnGroupDef[] = [];
  let left = 0;
  if (name) {
    const width = prefs.compact ? 220 : 320;
    pinned.push({
      ...name,
      sx: {
        width,
        minWidth: width,
        flex: `0 0 ${width}px`,
        position: "sticky",
        left: 0,
        zIndex: 2,
        bgcolor: "background.paper",
      },
    });
    left += width;
  }
  for (const g of groups) {
    if (g.key === "name") continue;
    const wanted = g.columns.filter((c) => prefs.frozen.includes(columnId(g, c)));
    const others = g.columns.filter((c) => !prefs.frozen.includes(columnId(g, c)));
    const width = Math.max(76, Math.ceil((groupWidth(g) - 26) / g.columns.length) + 26);
    for (const c of wanted) {
      pinned.push({
        key: "frozen:" + columnId(g, c),
        header: g.header,
        columns: [c],
        sx: {
          width,
          minWidth: width,
          flex: `0 0 ${width}px`,
          position: "sticky",
          left,
          zIndex: 2,
          bgcolor: "background.paper",
        },
      });
      left += width;
    }
    if (others.length)
      remainder.push(
        wanted.length
          ? {
              ...g,
              columns: others,
              sx: {
                width: Math.max(
                  80,
                  Math.round(26 + ((groupWidth(g) - 26) * others.length) / g.columns.length),
                ),
              },
            }
          : g,
      );
  }
  return [...pinned, ...remainder];
}
function metric(
  row: WeaponTableRowData,
  key: SortBy,
): { value: number | undefined; lower?: boolean } | undefined {
  const [w, r] = row;
  if (isInsightMetric(key)) return { value: insightMetric(row, key) };
  switch (key) {
    case "totalAttack":
      return { value: totalAR(r) };
    case "weight":
      return { value: w.weight, lower: true };
    case "poise":
      return { value: w.poise };
    case "effectivePoise":
      return { value: effectivePoise(row) };
    case "crit":
      return { value: w.crit };
    case "effectiveCrit":
      return { value: effectiveCrit(row) };
    case "stamCost":
      return { value: w.stamCost, lower: true };
    case "effectiveStamCost":
      return { value: effectiveStamina(row), lower: true };
    case "stamDmg":
      return { value: w.stamDmg };
    case "stability":
      return { value: r.stability };
    case "bowDist":
      return { value: w.bowDist < 0 ? undefined : w.bowDist };
    default: {
      const m = key.match(/^(\d+)(Attack|GuardCutRate|SpellScaling)$/);
      if (m) {
        const type = Number(m[1]) as AttackPowerType;
        return {
          value:
            m[2] === "Attack"
              ? r.attackPower[type] ?? 0
              : m[2] === "GuardCutRate"
              ? r.guardCutRate[type]
              : r.spellScaling[type],
        };
      }
      return undefined;
    }
  }
}
const affinityFamilyKeys = new WeakMap<WeaponTableRowData[0], string>();
function affinityFamilyKey(row: WeaponTableRowData): string {
  const w = row[0];
  let key = affinityFamilyKeys.get(w);
  if (key === undefined) {
    key = JSON.stringify([w.weaponName, w.weaponType, w.variant ?? ""]);
    affinityFamilyKeys.set(w, key);
  }
  return key;
}

// Cache only for the current immutable filtered-row snapshot. Sorting and layout
// changes reuse family comparisons; new calculated rows invalidate everything.
let affinitySnapshot: readonly WeaponTableRowData[] | undefined;
let affinityFamilies = new Map<string, WeaponTableRowData[]>();
let affinityResults = new Map<string, Map<SortBy, readonly WeaponTableRowData[]>>();

export function affinityWinners(
  rows: readonly WeaponTableRowData[],
  columns: readonly WeaponTableColumnGroupDef[],
  displayedRows: readonly WeaponTableRowData[] = rows,
): Map<WeaponTableRowData, Set<SortBy>> {
  const map = new Map<WeaponTableRowData, Set<SortBy>>();
  if (!displayedRows.length) return map;
  if (affinitySnapshot !== rows) {
    affinitySnapshot = rows;
    affinityFamilies = new Map();
    affinityResults = new Map();
    for (const row of rows) {
      const id = affinityFamilyKey(row);
      const family = affinityFamilies.get(id) ?? [];
      family.push(row);
      affinityFamilies.set(id, family);
    }
  }
  const displayed = new Set(displayedRows);
  const wanted = new Set(displayedRows.map(affinityFamilyKey));
  const keys = [
    ...new Set(columns.flatMap((g) => g.columns.flatMap((c) => (c.sortBy ? [c.sortBy] : [])))),
  ];
  for (const id of wanted) {
    const family = affinityFamilies.get(id);
    if (!family || new Set(family.map((r) => r[0].affinityId)).size < 2) continue;
    let cached = affinityResults.get(id);
    if (!cached) {
      cached = new Map();
      affinityResults.set(id, cached);
    }
    for (const key of keys) {
      let winners = cached.get(key);
      if (!winners) {
        const values = family.map((r) => metric(r, key));
        const valid = values.flatMap((v) =>
          v?.value !== undefined && Number.isFinite(v.value) ? [v.value] : [],
        );
        winners = [];
        if (valid.length >= 2) {
          const best = (values.find((v) => v)?.lower ? Math.min : Math.max)(...valid);
          if (!valid.every((n) => Math.abs(n - best) < 1e-8)) {
            winners = family.filter(
              (_, i) => values[i]?.value !== undefined && Math.abs(values[i]!.value! - best) < 1e-8,
            );
          }
        }
        cached.set(key, winners);
      }
      for (const row of winners) {
        if (!displayed.has(row)) continue;
        const set = map.get(row) ?? new Set<SortBy>();
        set.add(key);
        map.set(row, set);
      }
    }
  }
  return map;
}
export type SecondarySort = { key: SortBy; reverse: boolean };
export function loadSecondary(): SecondarySort | undefined {
  return normalizeSecondary(readJSON("err-secondary-sort-v1"));
}
