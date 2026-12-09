import type { Weapon } from "./weapon.ts";
import { WeaponType } from "./weaponTypes.ts";
import { allDamageTypes } from "./attackPowerTypes.ts";
import type { InvestmentPriority } from "./jointInvestment.ts";

export function isDedicatedCatalyst(weapon: Pick<Weapon, "weaponType">): boolean {
  return weapon.weaponType === WeaponType.GLINTSTONE_STAFF ||
    weapon.weaponType === WeaponType.SACRED_SEAL ||
    weapon.weaponType === WeaponType.DUAL_CATALYST;
}

export function sharedWeaponChannels(weapon: Weapon, upgradeLevel: number) {
  return {
    ar: !isDedicatedCatalyst(weapon) && allDamageTypes.some(t => (weapon.attack[upgradeLevel][t] ?? 0) > 0),
    spell: !!(weapon.sorceryTool || weapon.incantationTool),
  };
}

export function sharedWeaponPriority(channels: {ar:boolean;spell:boolean}, requested: InvestmentPriority): InvestmentPriority {
  return channels.ar && channels.spell ? requested : channels.ar ? "ar" : channels.spell ? "spell" : "equal";
}

// Priority order is lexicographic: weapon tier first, channel group second,
// max-min and geometric mean within each group. No group is empty.
export function groupSharedObjectives(entries: readonly {tier:number;priority:InvestmentPriority}[], requested: InvestmentPriority) {
  const tiers=[...new Set(entries.map(e=>e.tier))].sort((a,b)=>a-b);
  const channels:InvestmentPriority[]=requested==="equal"?["equal"]:requested==="ar"?["ar","spell"]:["spell","ar"];
  return tiers.flatMap(tier=>channels.map(channel=>({tier,channel,indices:entries.flatMap((e,i)=>e.tier===tier&&(requested==="equal"||e.priority===channel)?[i]:[])})).filter(group=>group.indices.length>0));
}
