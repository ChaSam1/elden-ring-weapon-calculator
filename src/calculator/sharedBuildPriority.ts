import type { Weapon } from "./weapon.ts";
import { WeaponType } from "./weaponTypes.ts";
import { allDamageTypes } from "./attackPowerTypes.ts";
import type { InvestmentPriority } from "./jointInvestment.ts";
import { hasStatusBuildup } from "./statusObjectives.ts";

export function isDedicatedCatalyst(weapon: Pick<Weapon, "weaponType">): boolean {
  return (
    weapon.weaponType === WeaponType.GLINTSTONE_STAFF ||
    weapon.weaponType === WeaponType.SACRED_SEAL ||
    weapon.weaponType === WeaponType.DUAL_CATALYST
  );
}

export function sharedWeaponChannels(weapon: Weapon, upgradeLevel: number) {
  return {
    ar:
      !isDedicatedCatalyst(weapon) &&
      allDamageTypes.some((t) => (weapon.attack[upgradeLevel][t] ?? 0) > 0),
    spell: !!(weapon.sorceryTool || weapon.incantationTool),
    ...(hasStatusBuildup(weapon, upgradeLevel) ? { status: true } : {}),
  };
}

export function sharedWeaponPriority(
  channels: { ar: boolean; spell: boolean; status?: boolean },
  requested: InvestmentPriority,
): InvestmentPriority {
  if (requested === "status" && channels.status) return "status";
  if (requested === "arStatus" && channels.ar && channels.status) return "arStatus";
  if (requested === "status" || requested === "arStatus")
    return channels.ar ? "ar" : channels.status ? "status" : channels.spell ? "spell" : "equal";
  return channels.ar && channels.spell
    ? requested
    : channels.ar
    ? "ar"
    : channels.spell
    ? "spell"
    : channels.status
    ? "status"
    : "equal";
}

// Priority order is lexicographic: weapon tier first, channel group second,
// max-min and geometric mean within each group. No group is empty.
export function groupSharedObjectives(
  entries: readonly { tier: number; priority: InvestmentPriority }[],
  requested: InvestmentPriority,
) {
  const tiers = [...new Set(entries.map((e) => e.tier))].sort((a, b) => a - b);
  const combined = requested === "equal" || requested === "arStatus";
  const channels: InvestmentPriority[] = combined
    ? [requested]
    : requested === "ar"
    ? ["ar", "spell", "status"]
    : requested === "spell"
    ? ["spell", "ar", "status"]
    : ["status", "ar", "spell"];
  return tiers.flatMap((tier) =>
    channels
      .map((channel) => ({
        tier,
        channel,
        indices: entries.flatMap((e, i) =>
          e.tier === tier && (combined || e.priority === channel) ? [i] : [],
        ),
      }))
      .filter((group) => group.indices.length > 0),
  );
}
