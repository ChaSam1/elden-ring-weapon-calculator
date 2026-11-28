import { useDeferredValue, useMemo } from "react";
import getWeaponAttack, {
  allAttackPowerTypes,
  AttackPowerType,
  WeaponType,
  type Attributes,
  type Weapon,
} from "../../calculator/calculator.ts";
import filterWeapons from "../../search/filterWeapons.ts";
import { type WeaponTableRowData, type WeaponTableRowGroup } from "./WeaponTable.tsx";
import { type SortBy, sortWeapons } from "../../search/sortWeapons.ts";
import { type RegulationVersion } from "../regulationVersions.tsx";
import {
  allWeaponTypes,
  weaponTypeLabels,
  maxSpecialUpgradeLevel,
  toSpecialUpgradeLevel,
} from "../uiUtils.ts";
import type { WeaponOption } from "../WeaponPicker.tsx";
import { allWeakRateTypes, type WeakRateType } from "../../calculator/weakRates.ts";

import { matchesNumeric, weaponKey, type NumericFilters } from "./weaponInsights.ts";
import type { SecondarySort } from "./tablePreferences.ts";
interface WeaponTableRowsOptions {
  secondarySort?: SecondarySort;
  numericFilters: NumericFilters;
  pinnedKeys: readonly string[];
  weapons: readonly Weapon[];
  regulationVersion: RegulationVersion;
  offset: number;
  limit: number;
  sortBy: SortBy;
  reverse: boolean;
  affinityIds: readonly number[];
  weaponTypes: readonly WeaponType[];
  attributes: Attributes;
  includeDLC: boolean;
  includeArcaneBonus: boolean;
  effectiveOnly: boolean;
  twoHanding: boolean;
  upgradeLevel: number;
  groupWeaponTypes: boolean;
  disableWeaponTypeFilter?: boolean;
  selectedWeapons: WeaponOption[];
}

interface WeaponTableRowsResult {
  allFilteredRows: readonly WeaponTableRowData[];
  pinnedRows: readonly WeaponTableRowData[];
  rowGroups: readonly WeaponTableRowGroup[];

  /** Attack power types included in at least one weapon in the filtered results */
  attackPowerTypes: ReadonlySet<AttackPowerType>;

  /** Weak rate types included in at least one weapon in the filtered results */
  weakRateTypes: ReadonlySet<WeakRateType>;

  /**True if at least one weapon in the filtered results can cast spells */
  spellScaling: boolean;

  total: number;
}

/**
 * Filter, sort, and paginate the weapon list based on the current selections
 */
const useWeaponTableRows = ({
  weapons,
  regulationVersion,
  offset,
  limit,
  upgradeLevel: regularUpgradeLevel,
  groupWeaponTypes,
  disableWeaponTypeFilter,
  sortBy,
  reverse,
  secondarySort,
  ...options
}: WeaponTableRowsOptions): WeaponTableRowsResult => {
  // Defer filtering based on app state changes because this can be CPU intensive if done while
  // busy rendering
  const numericFilters = useDeferredValue(options.numericFilters);
  const pinnedKeys = useDeferredValue(options.pinnedKeys);
  const attributes = useDeferredValue(options.attributes);
  const twoHanding = useDeferredValue(options.twoHanding);
  const weaponTypes = useDeferredValue(options.weaponTypes);
  const affinityIds = useDeferredValue(options.affinityIds);
  const effectiveOnly = useDeferredValue(options.effectiveOnly);
  const includeDLC = useDeferredValue(options.includeDLC);
  const includeArcaneBonus = useDeferredValue(options.includeArcaneBonus);
  const selectedWeapons = useDeferredValue(options.selectedWeapons);

  const specialUpgradeLevel = toSpecialUpgradeLevel(regularUpgradeLevel);

  // Determine which weapon types can never be given an affinity. It's convenient for them to
  // show up under both "Standard" and "Unique" filtering options
  const uninfusableWeaponTypes = useMemo(() => {
    const tmp = new Set(allWeaponTypes);
    for (const weapon of weapons) {
      if (weapon.affinityId !== 0 && weapon.affinityId !== -1) {
        tmp.delete(weapon.weaponType);
      }
    }
    return tmp;
  }, [weapons]);

  const [filteredRows, attackPowerTypes, weakRateTypes, spellScaling, pinnedRows] = useMemo<
    [WeaponTableRowData[], Set<AttackPowerType>, Set<WeakRateType>, boolean, WeaponTableRowData[]]
  >(() => {
    const includedDamageTypes = new Set<AttackPowerType>();
    const includedWeakRateTypes = new Set<WeakRateType>();
    let includeSpellScaling = false;

    const filteredWeapons = filterWeapons(weapons, {
      weaponTypes: disableWeaponTypeFilter
        ? new Set()
        : new Set(weaponTypes.filter((weaponType) => allWeaponTypes.includes(weaponType))),
      affinityIds: new Set(
        affinityIds.filter((affinityId) => regulationVersion.affinityOptions.has(affinityId)),
      ),
      effectiveWithAttributes: effectiveOnly ? attributes : undefined,
      includeDLC,
      twoHanding,
      uninfusableWeaponTypes,
      selectedWeapons: selectedWeapons.reduce(
        (acc, weapon) => (acc.add(weapon.value), acc),
        new Set<string>(),
      ),
    });

    function calculateRow(weapon: Weapon): WeaponTableRowData {
      let upgradeLevel = 0;
      if (weapon.attack.length - 1 === maxSpecialUpgradeLevel) {
        upgradeLevel = specialUpgradeLevel;
      } else {
        upgradeLevel = Math.min(regularUpgradeLevel, weapon.attack.length - 1);
      }

      const weaponAttackResult = getWeaponAttack({
        weapon,
        attributes,
        twoHanding,
        upgradeLevel,
        disableTwoHandingAttackPowerBonus: regulationVersion.disableTwoHandingAttackPowerBonus,
        includeArcaneBonus,
        ineffectiveAttributePenalty: regulationVersion.ineffectiveAttributePenalty,
      });

      return [weapon, weaponAttackResult];
    }
    const rows = filteredWeapons.map(calculateRow).filter(row => matchesNumeric(row,numericFilters));
    for (const [weapon, weaponAttackResult] of rows) {
      for (const statusType of allAttackPowerTypes) {
        if (weaponAttackResult.attackPower[statusType]) {
          includedDamageTypes.add(statusType);
        }
      }

      for (const weakRateType of allWeakRateTypes) {
        if (weapon.weakRate[weakRateType] != 1) {
          includedWeakRateTypes.add(weakRateType);
        }
      }

      if (weapon.sorceryTool || weapon.incantationTool) {
        includeSpellScaling = true;
      }

    }
    const pinnedSet = new Set(pinnedKeys);
    const resultMap = new Map(rows.map(row => [weaponKey(row[0]), row]));
    const pinned = weapons.filter(w => pinnedSet.has(weaponKey(w))).map(w => resultMap.get(weaponKey(w)) ?? calculateRow(w));
    const pinMap = new Map(pinned.map(row => [weaponKey(row[0]), row]));
    const orderedPins = pinnedKeys.flatMap(key => {const row=pinMap.get(key);return row?[row]:[];});
    return [rows, includedDamageTypes, includedWeakRateTypes, includeSpellScaling, orderedPins];
  }, [
    attributes,
    twoHanding,
    weapons,
    regulationVersion,
    regularUpgradeLevel,
    specialUpgradeLevel,
    weaponTypes,
    affinityIds,
    includeDLC,
    includeArcaneBonus,
    effectiveOnly,
    uninfusableWeaponTypes,
    selectedWeapons,
    disableWeaponTypeFilter,
    numericFilters, pinnedKeys,
  ]);

  const memoizedAttackPowerTypes = useMemo(
    () => attackPowerTypes,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [[...attackPowerTypes].sort().join(",")],
  );

  const memoizedWeakRateTypes = useMemo(
    () => weakRateTypes,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [[...weakRateTypes].sort().join(",")],
  );

  const rowGroups = useMemo<WeaponTableRowGroup[]>(() => {
    if (groupWeaponTypes) {
      const rowsByWeaponType: { [weaponType in WeaponType]?: WeaponTableRowData[] } = {};
      filteredRows.forEach((row) => {
        const [weapon] = row;
        (rowsByWeaponType[weapon.weaponType] ??= []).push(row);
      });

      const rowGroups: WeaponTableRowGroup[] = [];
      allWeaponTypes.forEach((weaponType) => {
        if (weaponType in rowsByWeaponType) {
          rowGroups.push({
            key: weaponType.toString(),
            name: weaponTypeLabels.get(weaponType)!,
            rows: sortWeapons(rowsByWeaponType[weaponType]!, sortBy, reverse, secondarySort),
          });
        }
      });
      return rowGroups;
    }

    return filteredRows.length
      ? [
          {
            key: "allWeapons",
            rows: sortWeapons(filteredRows, sortBy, reverse, secondarySort).slice(offset, limit),
          },
        ]
      : [];
  }, [filteredRows, reverse, sortBy, groupWeaponTypes, offset, limit, secondarySort]);

  return {
    rowGroups,
    allFilteredRows: filteredRows,
    pinnedRows,
    attackPowerTypes: memoizedAttackPowerTypes,
    weakRateTypes: memoizedWeakRateTypes,
    spellScaling,
    total: filteredRows.length,
  };
};

export default useWeaponTableRows;
