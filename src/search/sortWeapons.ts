import { getTotalDamageAttackPower } from "../app/uiUtils.ts";
import { type WeaponTableRowData } from "../app/weaponTable/WeaponTable.tsx";
import { type Attribute, AttackPowerType } from "../calculator/calculator.ts";
import { WeakRateType } from "../calculator/weakRates.ts";

import {
  insightMetric,
  isInsightMetric,
  type InsightMetric,
} from "../app/weaponTable/weaponInsights.ts";
export type SortBy =
  | InsightMetric
  | "name"
  | "totalAttack"
  | "poise"
  | "effectivePoise"
  | "effectiveCrit"
  | "effectiveStamCost"
  | "stamDmg"
  | "stamCost"
  | "weight"
  | "weightRate"
  | "bowDist"
  | "crit"
  | `${AttackPowerType}Attack`
  | "sortBy"
  | `${AttackPowerType}SpellScaling`
  | `${Attribute}Scaling`
  | `${Attribute}NextPointAR`
  | `${Attribute}Requirement`
  | `${AttackPowerType}GuardCutRate`
  | `${WeakRateType}WeakRate`
  | "stability";

/**
 * Sort and paginate a filtered list of weapons for display in the weapon table
 */
import type { SecondarySort } from "../app/weaponTable/tablePreferences.ts";
export function sortWeapons(
  rows: readonly WeaponTableRowData[],
  sortBy: SortBy,
  reverse: boolean,
  secondary?: SecondarySort,
): WeaponTableRowData[] {
  const getSortValueFor = (sortBy: SortBy): ((row: WeaponTableRowData) => number | string) => {
    if (isInsightMetric(sortBy)) return (row) => -(insightMetric(row, sortBy) ?? -Infinity);
    if (sortBy === "name") {
      return ([weapon]) => `${weapon.weaponName},${weapon.affinityId.toString().padStart(4, "0")}`;
    }

    if (sortBy === "totalAttack") {
      return ([, { attackPower }]) => -getTotalDamageAttackPower(attackPower);
    }

    if (sortBy === "effectivePoise") {
      return ([weapon, result]) =>
        -(weapon.poise * 10 * (result.attributeBonusMultipliers?.poise ?? 1));
    }

    if (sortBy === "effectiveCrit") {
      return ([weapon, result]) =>
        -((weapon.crit + 100) * (result.attributeBonusMultipliers?.critical ?? 1));
    }

    if (sortBy === "effectiveStamCost") {
      return ([weapon, result]) =>
        -(weapon.stamCost * 100 * (result.attributeBonusMultipliers?.staminaCost ?? 1));
    }

    if (sortBy === "poise") {
      return ([weapon]) => -weapon.poise;
    }

    if (sortBy === "stamDmg") {
      return ([weapon]) => -weapon.stamDmg;
    }

    if (sortBy === "stamCost") {
      return ([weapon]) => -weapon.stamCost;
    }

    if (sortBy === "weight") {
      return ([weapon]) => -weapon.weight;
    }

    if (sortBy === "weightRate") {
      return ([weapon]) => -weapon.weightRate;
    }

    if (sortBy === "crit") {
      return ([weapon]) => -weapon.crit;
    }

    if (sortBy === "bowDist") {
      return ([weapon]) => (weapon.bowDist == -1 ? 999999 : -weapon.bowDist);
    }

    if (sortBy === "stability") {
      return ([, { stability }]) => -stability;
    }

    if (sortBy.endsWith("Attack")) {
      const attackPowerType = +sortBy.slice(0, -1 * "Attack".length) as AttackPowerType;
      return ([, { attackPower }]) => -(attackPower[attackPowerType] ?? 0);
    }

    if (sortBy.endsWith("SpellScaling")) {
      const attackPowerType = +sortBy.slice(0, -1 * "SpellScaling".length) as AttackPowerType;
      return ([, { spellScaling }]) => -(spellScaling[attackPowerType] ?? 0);
    }

    if (sortBy.endsWith("NextPointAR")) {
      const attribute = sortBy.slice(0, -"NextPointAR".length) as Attribute;
      return ([, result]) => -(result.getNextPointARGain?.(attribute)?.gain ?? 0);
    }
    if (sortBy.endsWith("Scaling")) {
      const attribute = sortBy.slice(0, -1 * "Scaling".length) as Attribute;
      return ([weapon, { upgradeLevel }]) =>
        -(weapon.attributeScaling[upgradeLevel][attribute] ?? 0);
    }

    if (sortBy.endsWith("Requirement")) {
      const attribute = sortBy.slice(0, -1 * "Requirement".length) as Attribute;
      return ([weapon]) => -(weapon.requirements[attribute] ?? 0);
    }

    if (sortBy.endsWith("GuardCutRate")) {
      const attackPowerType = +sortBy.slice(0, -1 * "GuardCutRate".length) as AttackPowerType;
      return ([, { guardCutRate }]) => -(guardCutRate[attackPowerType] ?? 0);
    }

    if (sortBy.endsWith("WeakRate")) {
      const weakRateType = +sortBy.slice(0, -1 * "WeakRate".length) as WeakRateType;
      return ([weapon]) => -weapon.weakRate[weakRateType];
    }

    return () => "";
  };
  if (rows.length < 2) return [...rows];
  const primary = getSortValueFor(sortBy);
  const tie = secondary && secondary.key !== sortBy ? getSortValueFor(secondary.key) : undefined;
  const compare = (a: number | string, b: number | string) =>
    a === b ? 0 : a > b ? 1 : a < b ? -1 : 0;
  // Compute primary keys once, and secondary keys only for rows that actually tie.
  const decorated = rows.map((row) => ({
    row,
    primary: primary(row),
    secondary: undefined as number | string | undefined,
  }));
  return decorated
    .sort((a, b) => {
      const order = compare(a.primary, b.primary) * (reverse ? -1 : 1);
      if (order || !tie) return order;
      a.secondary ??= tie(a.row);
      b.secondary ??= tie(b.row);
      return compare(a.secondary, b.secondary) * (secondary?.reverse ? -1 : 1);
    })
    .map((entry) => entry.row);
}
