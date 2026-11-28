import { allAttributes, type Attribute, type Attributes } from "./attributes.ts";
import { AttackPowerType, allDamageTypes, allStatusTypes } from "./attackPowerTypes.ts";
import type { Weapon } from "./weapon.ts";
import { makeScalingEfficiency, type ScalingEfficiencyDisplay } from "./scalingEfficiency.ts";
import { WeaponType } from "./weaponTypes.ts";

interface WeaponAttackOptions {
  traceContributions?: boolean;
  skipScalingEfficiency?: boolean;
  weapon: Weapon;
  attributes: Attributes;
  twoHanding?: boolean;
  upgradeLevel: number;
  disableTwoHandingAttackPowerBonus?: boolean;
  includeArcaneBonus?: boolean;
  ineffectiveAttributePenalty?: number;
}

export interface NextPointARGain {
  gain: number;
  displayedGain: number;
  level: number;
  atLimit: boolean;
  requirementMet: boolean;
}
export interface WeaponAttackResult {
  evaluateWeaponScenario?: (attributes: Partial<Attributes>, upgrade?: number, trace?: boolean) => WeaponAttackResult;
  attributeARContributions?: Partial<Record<AttackPowerType, Partial<Record<Attribute, number>>>>;
  getNextPointARGain?: (attribute: Attribute) => NextPointARGain | undefined;
  getScalingEfficiency?: (type?: AttackPowerType, attribute?: Attribute) => ScalingEfficiencyDisplay | undefined;
  getSpellScalingEfficiency?: (type: AttackPowerType) => ScalingEfficiencyDisplay | undefined;
  attributeBonusMultipliers?: {
    poise: number;
    critical: number;
    staminaCost: number;
  };
  upgradeLevel: number;
  baseAttackPower: Partial<Record<AttackPowerType, number>>;
  attackPower: Partial<Record<AttackPowerType, number>>;
  scalingPercent: Partial<Record<AttackPowerType, number>>;
  spellScaling: Partial<Record<AttackPowerType, number>>;
  guardCutRate: Partial<Record<AttackPowerType, number>>;
  stability: number;
  ineffectiveAttributes: Attribute[];
  ineffectiveAttackPowerTypes: AttackPowerType[];
}

/**
 * Adjust a set of character attributes to take into account the 50% Strength bonus when two
 * handing a weapon
 */
export function adjustAttributesForTwoHanding({
  twoHanding = false,
  weapon,
  attributes,
}: {
  twoHanding?: boolean;
  weapon: Weapon;
  attributes: Attributes;
}): Attributes {
  let twoHandingBonus = twoHanding;

  // Paired weapons do not get the two handing bonus
  if (weapon.paired) {
    twoHandingBonus = false;
  }

  // Bows and ballistae can only be two handed
  if (
    weapon.weaponType === WeaponType.LIGHT_BOW ||
    weapon.weaponType === WeaponType.BOW ||
    weapon.weaponType === WeaponType.GREATBOW ||
    weapon.weaponType === WeaponType.BALLISTA
  ) {
    twoHandingBonus = true;
  }

  if (twoHandingBonus) {
    return {
      ...attributes,
      str: Math.floor(attributes.str * 1.5),
    };
  }

  return attributes;
}

/**
 * Determine the damage for a weapon with the given player stats
 */
export default function getWeaponAttack({
  weapon,
  attributes,
  twoHanding,
  upgradeLevel,
  disableTwoHandingAttackPowerBonus,
  includeArcaneBonus,
  ineffectiveAttributePenalty = 0.4,
  skipScalingEfficiency = false,
  traceContributions = false,
}: WeaponAttackOptions): WeaponAttackResult {
  const adjustedAttributes = adjustAttributesForTwoHanding({ twoHanding, weapon, attributes });

  const ineffectiveAttributes = (Object.entries(weapon.requirements) as [Attribute, number][])
    .filter(([attribute, requirement]) => adjustedAttributes[attribute] < requirement)
    .map(([attribute]) => attribute);

  const attributeARContributions: WeaponAttackResult["attributeARContributions"] = traceContributions ? {} : undefined;
  const ineffectiveAttackPowerTypes: AttackPowerType[] = [];

  const baseAttackPower: Partial<Record<AttackPowerType, number>> = {};
  const attackPower: Partial<Record<AttackPowerType, number>> = {};
  const scalingPercent: Partial<Record<AttackPowerType, number>> = {};
  const spellScaling: Partial<Record<AttackPowerType, number>> = {};
  const guardCutRate: Partial<Record<AttackPowerType, number>> = {};
  const stability = weapon.stability ? weapon.stability[upgradeLevel] : 0;

  for (const attackPowerType of [...allDamageTypes, ...allStatusTypes]) {
    const isDamageType = allDamageTypes.includes(attackPowerType);

    guardCutRate[attackPowerType] = weapon.guardCutRate[upgradeLevel][attackPowerType];

    const currentBaseAttackPower = weapon.attack[upgradeLevel][attackPowerType] ?? 0;
    // This weapon's AttackElementCorrectParam determines what attributes each damage type scales
    // with
    const scalingAttributes = weapon.attackElementCorrect[attackPowerType] ?? {};

    const influences =
      weapon.attackElementInfluence?.[attackPowerType] ?? {};

    const hasInfluence =
      isDamageType && Object.keys(influences).length > 0;

    let lowestContribution = 0;
    let totalScaling = 1;

    const ineffective = isDamageType &&
      ineffectiveAttributes.some(
        (attribute) => scalingAttributes[attribute]
      );

    if (ineffective && hasInfluence) {
      ineffectiveAttackPowerTypes.push(attackPowerType);
    }

    if (ineffective && !hasInfluence) {
      // If the requirements for this damage type are not met, a penalty is subtracted instead
      // of a scaling bonus being added
      totalScaling = 1 - ineffectiveAttributePenalty;
      ineffectiveAttackPowerTypes.push(attackPowerType);
    } else {
      // Otherwise, the scaling multiplier is equal to the sum of the corrected attribute values
      // multiplied by the scaling for that attribute
      const effectiveAttributes =
        !disableTwoHandingAttackPowerBonus && isDamageType ? adjustedAttributes : attributes;
      for (const attribute of allAttributes) {
        const scalingBeforeAttribute = totalScaling;
        const attributeCorrect = scalingAttributes[attribute];
        if (attributeCorrect) {
          let scaling: number;
          if (attributeCorrect === true) {
            scaling = weapon.attributeScaling[upgradeLevel][attribute] ?? 0;
          } else {
            scaling =
              (attributeCorrect * (weapon.attributeScaling[upgradeLevel][attribute] ?? 0)) /
              (weapon.attributeScaling[0][attribute] ?? 0);
          }

          if (hasInfluence) {
            const influence = influences[attribute] ?? 1;

            const normal = scaling
              ? weapon.calcCorrectGraphs[attackPowerType][effectiveAttributes[attribute]] * scaling
              : 0;

            const contribution = ineffectiveAttributes.includes(attribute)
              ? (1 - ineffectiveAttributePenalty) * influence - 1
              : influence - 1 + normal * influence;

            totalScaling += contribution;
            lowestContribution = Math.min(lowestContribution, contribution);
          } else if (scaling) {
            totalScaling +=
              weapon.calcCorrectGraphs[attackPowerType][effectiveAttributes[attribute]] * scaling;
          }
        }
        if (attributeARContributions && isDamageType) {
          const contributions = attributeARContributions[attackPowerType] ??= {};
          contributions[attribute] = (totalScaling - scalingBeforeAttribute) * currentBaseAttackPower;
        }
      }
    }

    // The final scaling multiplier modifies the attack power for this damage type as a
    // percentage boost, e.g. 0.5 adds +50% of the base attack power
    if (hasInfluence) {
      totalScaling = Math.max(totalScaling, 1 + lowestContribution);
    }

    if (currentBaseAttackPower) {
  let adjustedBaseAttackPower = currentBaseAttackPower;

  if (includeArcaneBonus && !isDamageType && weapon.statusAdditionalCalcCorrectGraph) {
    adjustedBaseAttackPower *=
      100 * weapon.statusAdditionalCalcCorrectGraph[adjustedAttributes["arc"]];
  }

  baseAttackPower[attackPowerType] = adjustedBaseAttackPower;
  attackPower[attackPowerType] = adjustedBaseAttackPower * totalScaling;
}

    if (isDamageType && (weapon.sorceryTool || weapon.incantationTool)) {
      spellScaling[attackPowerType] = 100 * totalScaling;
    }
    
    scalingPercent[attackPowerType] = (totalScaling - 1) * 100
  }

  const result: WeaponAttackResult = {
    attributeARContributions,
    evaluateWeaponScenario: undefined,
    getNextPointARGain: undefined,
    getScalingEfficiency: undefined,
    attributeBonusMultipliers: weapon.attributeBonuses
      ? {
          poise: weapon.attributeBonuses.poise[
            Math.max(1, Math.min(99, Math.trunc(attributes.str)))
          ] ?? 1,
          critical: weapon.attributeBonuses.critical[
            Math.max(1, Math.min(99, Math.trunc(attributes.dex)))
          ] ?? 1,
          staminaCost: weapon.attributeBonuses.staminaCost[
            Math.max(1, Math.min(99, Math.trunc(attributes.dex)))
          ] ?? 1,
        }
      : undefined,
    upgradeLevel,
    baseAttackPower,
    scalingPercent,
    attackPower,
    guardCutRate,
    stability,
    spellScaling,
    ineffectiveAttributes,
    ineffectiveAttackPowerTypes,
  };
  return skipScalingEfficiency ? result : attachWeaponAnalysis({ weapon, attributes, twoHanding, upgradeLevel, disableTwoHandingAttackPowerBonus, includeArcaneBonus, ineffectiveAttributePenalty }, result);
}

/** Reattach lazy analysis to a core result without recalculating base AR. */
export function attachWeaponAnalysis({ weapon, attributes, twoHanding, upgradeLevel, disableTwoHandingAttackPowerBonus, includeArcaneBonus, ineffectiveAttributePenalty = 0.4 }: WeaponAttackOptions, result: WeaponAttackResult): WeaponAttackResult {
  const { attackPower, ineffectiveAttributes, ineffectiveAttackPowerTypes } = result;
  let nextPointCache: Map<Attribute, NextPointARGain | undefined> | undefined;
  let spellEfficiency: ReturnType<typeof makeScalingEfficiency> | undefined;
  const requirementStrength = (level: number) => adjustAttributesForTwoHanding({
    weapon, twoHanding, attributes: { ...attributes, str: level },
  }).str;
  const effectiveStrength = (level: number) => disableTwoHandingAttackPowerBonus ? level : requirementStrength(level);
  return {
    ...result,
    evaluateWeaponScenario: (changes, level = upgradeLevel, trace = false) => getWeaponAttack({
      weapon, attributes: { ...attributes, ...changes }, twoHanding,
      upgradeLevel: Math.max(0, Math.min(weapon.attack.length - 1, Math.trunc(level))),
      disableTwoHandingAttackPowerBonus, includeArcaneBonus, ineffectiveAttributePenalty,
      skipScalingEfficiency: true, traceContributions: trace,
    }),
    getNextPointARGain: (attribute) => {
      nextPointCache ??= new Map();
      if (nextPointCache.has(attribute)) return nextPointCache.get(attribute);
      const level = attributes[attribute];
      let result: NextPointARGain | undefined;
      if (Number.isInteger(level) && level >= 1 && level <= 99) {
        const total = allDamageTypes.reduce<number>((sum, type) => sum + (attackPower[type] ?? 0), 0);
        if (Number.isFinite(total)) {
          if (level === 99) {
            result = { gain: 0, displayedGain: 0, level, atLimit: true, requirementMet: false };
          } else {
            const next = getWeaponAttack({
              weapon, attributes: { ...attributes, [attribute]: level + 1 },
              twoHanding, upgradeLevel, disableTwoHandingAttackPowerBonus,
              includeArcaneBonus, ineffectiveAttributePenalty, skipScalingEfficiency: true,
            });
            const nextTotal = allDamageTypes.reduce<number>((sum, type) => sum + (next.attackPower[type] ?? 0), 0);
            if (Number.isFinite(nextTotal)) {
              const delta = nextTotal - total;
              result = {
                gain: Math.abs(delta) < 1e-8 ? 0 : delta,
                displayedGain: Math.floor(nextTotal + 1e-9) - Math.floor(total + 1e-9),
                level, atLimit: false,
                requirementMet: ineffectiveAttributes.includes(attribute) && !next.ineffectiveAttributes.includes(attribute),
              };
            }
          }
        }
      }
      nextPointCache.set(attribute, result);
      return result;
    },
    ...(weapon.sorceryTool || weapon.incantationTool ? { getSpellScalingEfficiency: (type: AttackPowerType) => {
      spellEfficiency ??= makeScalingEfficiency({
        weapon, attributes, upgradeLevel, ineffectiveAttackPowerTypes,
        requirementStrength, effectiveStrength, metric: "spell",
        evaluate: candidate => getWeaponAttack({
          weapon, attributes: candidate, twoHanding, upgradeLevel,
          disableTwoHandingAttackPowerBonus, includeArcaneBonus, ineffectiveAttributePenalty,
          skipScalingEfficiency: true,
        }).spellScaling,
      });
      return spellEfficiency(type);
    } } : {}),
    getScalingEfficiency: makeScalingEfficiency({
      weapon, attributes, upgradeLevel, ineffectiveAttackPowerTypes,
      requirementStrength: level => adjustAttributesForTwoHanding({
        weapon, twoHanding, attributes: { ...attributes, str: level },
      }).str,
      effectiveStrength: level => disableTwoHandingAttackPowerBonus ? level :
        adjustAttributesForTwoHanding({ weapon, twoHanding, attributes: { ...attributes, str: level } }).str,
      evaluate: candidate => getWeaponAttack({
        weapon, attributes: candidate, twoHanding, upgradeLevel,
        disableTwoHandingAttackPowerBonus, includeArcaneBonus, ineffectiveAttributePenalty,
        skipScalingEfficiency: true,
      }).attackPower,
    }),
  };
}

export * from "./attributes.ts";
export * from "./attackPowerTypes.ts";
export * from "./weapon.ts";
export * from "./weaponTypes.ts";
