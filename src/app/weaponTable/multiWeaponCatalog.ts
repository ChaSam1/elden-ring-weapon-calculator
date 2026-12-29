import type { Weapon } from "../../calculator/weapon.ts";
import type { BuildWeapon } from "../../calculator/multiWeaponOptimizer.ts";

type DraftEntry = Pick<BuildWeapon, "id" | "tier">;

// The map must contain the complete decoded weapon catalog, not table rows.
export function resolveBuildWeapons(
  catalog: ReadonlyMap<string, Weapon>,
  entries: readonly DraftEntry[],
): BuildWeapon[] {
  return entries.flatMap((entry) => {
    const weapon = catalog.get(entry.id);
    return weapon ? [{ ...entry, weapon }] : [];
  });
}

export function searchBuildWeapons(
  catalog: ReadonlyMap<string, Weapon>,
  entries: readonly DraftEntry[],
  query: string,
): [string, Weapon][] {
  const selected = new Set(entries.map((entry) => entry.id));
  const needle = query.trim().toLowerCase();
  const results: [string, Weapon][] = [];
  for (const [id, weapon] of catalog) {
    if (!selected.has(id) && weapon.name.toLowerCase().includes(needle)) {
      results.push([id, weapon]);
      if (results.length === 200) break;
    }
  }
  return results;
}

// A single selection remains valid across searches and table-filter changes.
// The dropdown retains the selected variant even beyond the search limit.
export function singleWeaponSelection(
  catalog: ReadonlyMap<string, Weapon>,
  selected: string,
  query: string,
) {
  const matches = searchBuildWeapons(catalog, [], query);
  const weapon = catalog.get(selected);
  const choices: [string, Weapon][] = [...matches];
  if (weapon && !choices.some(([id]) => id === selected)) choices.push([selected, weapon]);
  return { weapon, choices, matchCount: matches.length };
}
