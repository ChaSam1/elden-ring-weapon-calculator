import type { Weapon } from "../../calculator/weapon.ts";
import { WeaponType } from "../../calculator/weaponTypes.ts";

// Presentation only. Casting flags alone cannot distinguish a weapon catalyst
// from a dedicated casting tool. Never alter the underlying objective or AR.
export function isDedicatedCatalyst(weapon: Pick<Weapon, "weaponType">): boolean {
  return weapon.weaponType === WeaponType.GLINTSTONE_STAFF ||
    weapon.weaponType === WeaponType.SACRED_SEAL ||
    weapon.weaponType === WeaponType.DUAL_CATALYST;
}
