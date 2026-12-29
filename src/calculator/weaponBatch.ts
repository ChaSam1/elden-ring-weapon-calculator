import type { InvestmentPriority } from "./jointInvestment.ts";
import getWeaponAttack, {
  type Attributes,
  type Weapon,
  type WeaponAttackResult,
} from "./calculator.ts";

export interface AttackScenario {
  attributes: Attributes;
  investedAttributes?: Attributes;
  remainingAttributePoints?: number;
  investmentPriority?: InvestmentPriority;
  runeBonuses?: Attributes;
  startingMinimums?: Attributes;
  investmentOverBudget?: boolean;
  twoHanding: boolean;
  regularUpgradeLevel: number;
  specialUpgradeLevel: number;
  maxSpecialUpgradeLevel: number;
  disableTwoHandingAttackPowerBonus?: boolean;
  includeArcaneBonus: boolean;
  ineffectiveAttributePenalty?: number;
}

export function attackOptions(weapon: Weapon, scenario: AttackScenario) {
  const {
    attributes,
    investedAttributes,
    remainingAttributePoints,
    investmentPriority,
    runeBonuses,
    startingMinimums,
    investmentOverBudget,
    twoHanding,
    regularUpgradeLevel,
    specialUpgradeLevel,
    maxSpecialUpgradeLevel,
    disableTwoHandingAttackPowerBonus,
    includeArcaneBonus,
    ineffectiveAttributePenalty,
  } = scenario;
  return {
    weapon,
    attributes,
    investedAttributes,
    remainingAttributePoints,
    investmentPriority,
    runeBonuses,
    startingMinimums,
    investmentOverBudget,
    twoHanding,
    disableTwoHandingAttackPowerBonus,
    includeArcaneBonus,
    ineffectiveAttributePenalty,
    upgradeLevel:
      weapon.attack.length - 1 === maxSpecialUpgradeLevel
        ? specialUpgradeLevel
        : Math.min(regularUpgradeLevel, weapon.attack.length - 1),
  };
}

export function calculateCoreAttack(weapon: Weapon, scenario: AttackScenario): WeaponAttackResult {
  return getWeaponAttack({ ...attackOptions(weapon, scenario), skipScalingEfficiency: true });
}

export type BatchRequest =
  | { kind: "init"; weapons: readonly Weapon[] }
  | { kind: "calculate"; id: number; indices: number[]; scenario: AttackScenario }
  | { kind: "cancel"; id: number };
export type BatchResponse =
  | { id: number; ok: true; results: WeaponAttackResult[]; computeMs: number }
  | { id: number; ok: false; message: string };
