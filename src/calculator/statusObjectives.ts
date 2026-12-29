import { allStatusTypes, AttackPowerType } from "./attackPowerTypes.ts";
import type { Weapon } from "./weapon.ts";
import type { WeaponAttackResult } from "./calculator.ts";
import type { Attribute } from "./attributes.ts";

export const statusMetricEntries = [
  [AttackPowerType.POISON, "poison", "Poison"],
  [AttackPowerType.SCARLET_ROT, "rot", "Scarlet rot"],
  [AttackPowerType.BLEED, "bleed", "Blood loss"],
  [AttackPowerType.FROST, "frost", "Frost"],
  [AttackPowerType.SLEEP, "sleep", "Sleep"],
  [AttackPowerType.MADNESS, "madness", "Madness"],
  [AttackPowerType.DEATH_BLIGHT, "deathBlight", "Death blight"],
] as const;
export type StatusMetricKey = typeof statusMetricEntries[number][1];
export type StatusMetrics = Partial<Record<StatusMetricKey, number>>;

export function statusTypes(weapon: Weapon, upgrade: number) {
  return allStatusTypes.filter((type) => (weapon.attack[upgrade]?.[type] ?? 0) > 0);
}
export function hasStatusBuildup(weapon: Weapon, upgrade: number) {
  return statusTypes(weapon, upgrade).length > 0;
}
export function statusMetrics(
  weapon: Weapon,
  result: WeaponAttackResult,
  effective = true,
): StatusMetrics {
  const metrics: StatusMetrics = {};
  for (const [type, key] of statusMetricEntries) {
    if ((weapon.attack[result.upgradeLevel]?.[type] ?? 0) > 0) {
      metrics[key] = effective
        ? result.effectiveStatusBuildup?.[type] ?? result.attackPower[type] ?? 0
        : result.nativeStatusBuildup?.[type] ?? result.attackPower[type] ?? 0;
    }
  }
  return metrics;
}
// The extra Arcane multiplier can multiply another attribute's scaling.
// In that case the independent-stat DP assumption is not safe.
export function statusIsAdditive(weapon: Weapon, upgrade: number, arcaneBonus: boolean) {
  return (
    !arcaneBonus ||
    !weapon.statusAdditionalCalcCorrectGraph ||
    statusTypes(weapon, upgrade).every((type) =>
      Object.entries(weapon.attackElementCorrect[type] ?? {}).every(
        ([attribute, correct]) =>
          attribute === "arc" ||
          !correct ||
          !weapon.attributeScaling[upgrade][attribute as Attribute],
      ),
    )
  );
}
export function statusUsesAttribute(
  weapon: Weapon,
  upgrade: number,
  attribute: Attribute,
  arcaneBonus: boolean,
) {
  return statusTypes(weapon, upgrade).some(
    (type) =>
      !!weapon.attackElementCorrect[type]?.[attribute] ||
      (attribute === "arc" && arcaneBonus && !!weapon.statusAdditionalCalcCorrectGraph),
  );
}
