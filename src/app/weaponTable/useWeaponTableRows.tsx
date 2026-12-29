import { getStartingClass } from "../../calculator/startingClasses.ts";
import {
  availableAttributePoints,
  spentAttributePoints,
  type AttributeInvestment,
} from "../../calculator/attributeInvestment.ts";
import { measureWork } from "../performanceMetrics.ts";
import { useDeferredValue, useMemo } from "react";
import { useAttackRows } from "./useAttackRows.ts";
import type { AttackScenario } from "../../calculator/weaponBatch.ts";
import {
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
  backgroundCalculations: boolean;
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
  attributeInvestment: AttributeInvestment;
  includeDLC: boolean;
  includeTarnished: boolean;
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
  calculating: boolean;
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
  backgroundCalculations,
  ...options
}: WeaponTableRowsOptions): WeaponTableRowsResult => {
  // Defer filtering based on app state changes because this can be CPU intensive if done while
  // busy rendering
  const numericFilters = useDeferredValue(options.numericFilters);
  const pinnedKeys = useDeferredValue(options.pinnedKeys);
  const investmentInputs = useMemo(
    () => ({ invested: options.attributes, investment: options.attributeInvestment }),
    [options.attributes, options.attributeInvestment],
  );
  const deferredInputs = useDeferredValue(investmentInputs);
  const { invested, investment } = backgroundCalculations ? investmentInputs : deferredInputs;
  // Rune bonuses are prediction inputs only; real rows and filters use entered stats.
  const attributes = invested;
  const remainingAttributePoints = availableAttributePoints(invested, investment);
  const deferredTwoHanding = useDeferredValue(options.twoHanding);
  const twoHanding = backgroundCalculations ? options.twoHanding : deferredTwoHanding;
  const weaponTypes = useDeferredValue(options.weaponTypes);
  const affinityIds = useDeferredValue(options.affinityIds);
  const effectiveOnly = useDeferredValue(options.effectiveOnly);
  const includeDLC = useDeferredValue(options.includeDLC);
  const includeTarnished = useDeferredValue(options.includeTarnished);
  const deferredIncludeArcaneBonus = useDeferredValue(options.includeArcaneBonus);
  const includeArcaneBonus = backgroundCalculations
    ? options.includeArcaneBonus
    : deferredIncludeArcaneBonus;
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

  const scenario = useMemo<AttackScenario>(
    () => ({
      attributes,
      investedAttributes: invested,
      remainingAttributePoints,
      investmentPriority: investment.priority,
      runeBonuses: investment.graftedRunesEnabled ? investment.graftedRunes : undefined,
      startingMinimums: getStartingClass(investment.startingClass)?.attributes,
      investmentOverBudget:
        investment.budget !== null &&
        spentAttributePoints(invested, investment) > investment.budget,
      twoHanding,
      regularUpgradeLevel,
      specialUpgradeLevel,
      maxSpecialUpgradeLevel,
      disableTwoHandingAttackPowerBonus: regulationVersion.disableTwoHandingAttackPowerBonus,
      includeArcaneBonus,
      ineffectiveAttributePenalty: regulationVersion.ineffectiveAttributePenalty,
    }),
    [
      attributes,
      invested,
      investment,
      remainingAttributePoints,
      twoHanding,
      regularUpgradeLevel,
      specialUpgradeLevel,
      regulationVersion,
      includeArcaneBonus,
    ],
  );

  const effectiveAttributes = effectiveOnly ? attributes : undefined;
  const effectiveTwoHanding = effectiveOnly && twoHanding;
  const filteredWeapons = useMemo(() => {
    return measureWork("weapon filters", () =>
      filterWeapons(weapons, {
        weaponTypes: disableWeaponTypeFilter
          ? new Set()
          : new Set(weaponTypes.filter((weaponType) => allWeaponTypes.includes(weaponType))),
        affinityIds: new Set(
          affinityIds.filter((affinityId) => regulationVersion.affinityOptions.has(affinityId)),
        ),
        effectiveWithAttributes: effectiveAttributes,
        includeDLC,
        includeTarnished,
        twoHanding: effectiveTwoHanding,
        uninfusableWeaponTypes,
        selectedWeapons: selectedWeapons.reduce(
          (acc, weapon) => (acc.add(weapon.value), acc),
          new Set<string>(),
        ),
      }),
    );
  }, [
    weapons,
    disableWeaponTypeFilter,
    weaponTypes,
    affinityIds,
    regulationVersion,
    effectiveAttributes,
    includeDLC,
    includeTarnished,
    effectiveTwoHanding,
    uninfusableWeaponTypes,
    selectedWeapons,
  ]);

  const requiredWeapons = useMemo(() => {
    if (!pinnedKeys.length) return filteredWeapons;
    const pins = new Set(pinnedKeys);
    return [
      ...new Set([...filteredWeapons, ...weapons.filter((weapon) => pins.has(weaponKey(weapon)))]),
    ];
  }, [filteredWeapons, weapons, pinnedKeys]);
  const { rows: attackRows, pending: calculating } = useAttackRows(
    weapons,
    requiredWeapons,
    scenario,
    backgroundCalculations,
  );
  const calculatedRows = useMemo(
    () => (calculating ? [] : filteredWeapons.map((weapon) => attackRows.get(weapon)!)),
    [filteredWeapons, attackRows, calculating],
  );
  const filteredRows = useMemo(
    () =>
      measureWork("numeric filters", () =>
        calculatedRows.filter((row) => matchesNumeric(row, numericFilters)),
      ),
    [calculatedRows, numericFilters],
  );

  const [attackPowerTypes, weakRateTypes, spellScaling] = useMemo(() => {
    const includedDamageTypes = new Set<AttackPowerType>();
    const includedWeakRateTypes = new Set<WeakRateType>();
    let includeSpellScaling = false;
    for (const [weapon, weaponAttackResult] of filteredRows) {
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
    return [includedDamageTypes, includedWeakRateTypes, includeSpellScaling] as const;
  }, [filteredRows]);

  // Resolve pins even outside the current filters, in saved order.
  // Preserve the original preference for a filtered row if a key is duplicated.
  const pinnedRows = useMemo(() => {
    if (!pinnedKeys.length || calculating) return [];
    const pinnedSet = new Set(pinnedKeys);
    const selectedByKey = new Map<string, WeaponTableRowData>();
    for (const row of filteredRows) {
      const key = weaponKey(row[0]);
      if (pinnedSet.has(key)) selectedByKey.set(key, row);
    }
    const byKey = new Map<string, WeaponTableRowData>();
    for (const weapon of weapons) {
      const key = weaponKey(weapon);
      if (pinnedSet.has(key)) byKey.set(key, selectedByKey.get(key) ?? attackRows.get(weapon)!);
    }
    return pinnedKeys.flatMap((key) => {
      const row = byKey.get(key);
      return row ? [row] : [];
    });
  }, [weapons, pinnedKeys, attackRows, filteredRows, calculating]);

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

  const rowGroups = useMemo<WeaponTableRowGroup[]>(
    () =>
      measureWork("sort / group / paginate", () => {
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
                rows: sortWeapons(filteredRows, sortBy, reverse, secondarySort).slice(
                  offset,
                  limit,
                ),
              },
            ]
          : [];
      }),
    [filteredRows, reverse, sortBy, groupWeaponTypes, offset, limit, secondarySort],
  );

  return {
    rowGroups,
    allFilteredRows: filteredRows,
    pinnedRows,
    attackPowerTypes: memoizedAttackPowerTypes,
    weakRateTypes: memoizedWeakRateTypes,
    spellScaling,
    total: filteredRows.length,
    calculating,
  };
};

export default useWeaponTableRows;
