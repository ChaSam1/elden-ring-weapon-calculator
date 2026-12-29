import { createContext, useContext } from "react";
import type { Attribute } from "../calculator/attributes.ts";

// A local display preference. Native titles avoid adding a tooltip component per cell.
export const ControlHelpContext = createContext(false);
const enabledTitle = (description?: string) => description;
const disabledTitle: typeof enabledTitle = () => undefined;
export function useHelpTitle() {
  return useContext(ControlHelpContext) ? enabledTitle : disabledTitle;
}

export const attributeDescriptions: Record<Attribute, string> = {
  str: "Strength: affects compatible weapon and spell scaling, wielding requirements and Reforged's effective poise bonus.",
  dex: "Dexterity: affects compatible weapon and spell scaling, wielding requirements, and Reforged's critical and stamina cost bonuses.",
  int: "Intelligence: affects compatible weapon and spell scaling and wielding requirements.",
  fai: "Faith: affects compatible weapon and spell scaling and wielding requirements.",
  arc: "Arcane: affects compatible weapon and spell scaling, requirements and eligible status buildup.",
};
export const controlDescriptions: Record<string, string> = {
  "Two handing":
    "Apply two-handed Strength requirements (1.5× where applicable). Reforged does not use the vanilla two-handed Strength AR bonus; the separate combat damage bonus is not modeled.",
  "Group by type":
    "Group matching weapons by weapon category instead of showing one combined list.",
  "Numeric scaling":
    "Replace letter grades (S, A, B, C, D, E) with the numeric scaling coefficient derived from regulation.bin at the selected upgrade level, displayed as a percentage-style number (e.g. 1.365 → 136.5). This is not the amount of AR gained.",
  "Show damage split":
    "Show separate physical, magic, fire, lightning and holy attack values in addition to total AR.",
  "Split base and scaling damage":
    "Display base damage and attribute-derived scaling as separate values (e.g. 60 + 165) in each applicable damage column, rather than their sum.",
  "Show scaling damage as percentage":
    "Show scaling contribution as a percentage of base damage rather than raw scaling AR. Total AR remains an attack rating.",
  "Include Arcane buildup bonus":
    "Include Arcane's additional status buildup scaling where supported by the weapon and regulation data.",
  "Scaling efficiency colours":
    "Colour AR scaling contributions, attribute scaling and spell scaling by marginal gains: efficient, diminishing, severe or capped.",
  "Scaling efficiency tooltips":
    "Show numerical next-point gains and estimated soft, practical and mathematical hard caps when hovering scaling values.",
  "Background calculations":
    "Use a background worker for sufficiently large uncached weapon calculations to reduce main-thread work. Results use the same calculator.",
  "Calculator help tooltips":
    "Show explanations for calculator controls and column headings when hovering. Independent of scaling efficiency tooltips; saved on this browser.",
  "Include DLC weapons": "Include weapons marked as DLC in the database.",
  "Effective only":
    "Exclude weapons with unmet attribute requirements in the normal filtered list. Explicit weapon selections override this filter.",
};
export const groupHelp: Record<string, string> = {
  attack: "Weapon attack rating (AR) before enemy defenses. Not final hit damage.",
  spellScaling: "Casting scaling values used by supported spells.",
  statusEffects: "Status buildup values, not direct damage.",
  scaling: "Attribute scaling coefficients at the selected upgrade level.",
  insightMetrics: "Efficiency ratios and remaining AR potential for weapon comparison.",
  nextPointAR: "Marginal AR from the next point invested in each attribute.",
  requirements: "Minimum stats needed to wield the weapon effectively.",
  misc: "Base weapon properties from the regulation data.",
  effectiveAttributes: "Properties adjusted by current Reforged attribute bonuses.",
  weakRate: "Weapon damage modifiers against specific enemy categories.",
  guardCutRate: "Damage and buildup negation when guarding, plus stability.",
};
const specificColumns: Record<string, string> = {
  name: "Weapon name and selected upgrade level; linked names open their reference page.",
  totalAttack:
    "Total attack rating across damage types, before enemy defenses and conditional combat multipliers.",
  spellScaling: "Spell scaling used for a weapon's supported casting type; not final spell damage.",
  crit: "Base critical rating before the Dexterity attribute bonus.",
  poise: "Base weapon poise damage rating before the Strength attribute bonus.",
  stamDmg: "Weapon stamina damage rating against guarding targets.",
  weight: "Weapon weight.",
  stamCost: "Base relative stamina cost modifier, expressed as a percentage.",
  bowDist: "Weapon range modifier.",
  effectiveCrit: "Critical rating including the current Dexterity bonus.",
  effectivePoise: "Poise rating including the current Strength bonus.",
  effectiveStamCost: "Relative stamina cost including the current Dexterity reduction.",
  weightRate: "Weight modifier from regulation data.",
  stability: "Guard stability (guard boost); higher values reduce stamina lost when blocking.",
  arPerWeight: "Total AR per unit of weapon weight.",
  poisePerWeight: "Effective poise per unit of weapon weight.",
  arPerStamina:
    "Relative AR efficiency divided by effective stamina cost modifier, not actual stamina points.",
  poisePerStamina:
    "Relative poise efficiency divided by effective stamina cost modifier, not actual stamina points.",
  guardPerWeight: "Physical guard negation per unit weight.",
  maxWeaponAR:
    "AR with all five offensive attributes at 99, keeping upgrade and hand settings fixed.",
  remainingWeaponAR: "Additional AR available at all five offensive attributes at 99.",
  scalingSaturation:
    "Current scaling AR as a percentage of scaling AR at all five offensive attributes at 99.",
};
export function columnHelp(group: string, key: string): string {
  if (specificColumns[key]) return specificColumns[key];
  if (key.endsWith("SpellScaling"))
    return "Spell scaling for this casting damage type, before spell-specific multipliers.";
  if (key.endsWith("NextPointAR"))
    return "Unrounded change in total AR from investing one additional point in this attribute.";
  if (key.endsWith("Requirement"))
    return "Minimum attribute required to wield this weapon effectively; red indicates an unmet requirement.";
  if (key.endsWith("Scaling"))
    return "Weapon scaling coefficient for this attribute at the selected upgrade, shown as a grade or numeric value.";
  if (key.endsWith("GuardCutRate"))
    return "Percentage of this damage or buildup negated while guarding.";
  if (key.endsWith("WeakRate")) return "Damage modifier against this enemy category.";
  if (group === "statusEffects")
    return "Amount of this status buildup from the weapon, not immediate damage or proc damage.";
  if (group === "attack")
    return "Attack rating for this damage type; display may show base and scaling separately or as a percentage.";
  return "Weapon statistic from the current regulation and calculator settings.";
}
