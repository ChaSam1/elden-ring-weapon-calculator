import { normalizePriority, type InvestmentPriority } from "./jointInvestment.ts";
import { normalizeReturns, type ReturnThresholds } from "./investmentEfficiency.ts";
import {
  allAttributes,
  minimumAttributes,
  runeAttributeMinimums,
  type Attribute,
  type Attributes,
} from "./attributes.ts";

import {
  getStartingClass,
  normalizeStartingClass,
  startingClassMinimums,
} from "./startingClasses.ts";

export interface LevelBudget {
  level: number;
  vigor: number;
  mind: number;
  endurance: number;
}
export const maxRuneLevel = 722;
export interface AttributeInvestment {
  levelBudget?: LevelBudget;
  startingClass: string;
  budget: number | null;
  priority: InvestmentPriority;
  strategy?: "maximum" | "efficient";
  returns?: ReturnThresholds;
  graftedRunesEnabled: boolean;
  graftedRunes: Attributes;
}
export const maxAttributeBudget = allAttributes.reduce(
  (sum, a) => sum + 99 - minimumAttributes[a],
  0,
);
const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const integer = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.max(min, Math.min(max, Math.trunc(value)))
    : fallback;
export function normalizeInvestment(value: unknown): AttributeInvestment {
  const input = record(value),
    runes = record(input.graftedRunes);
  const investment: AttributeInvestment = {
    startingClass: normalizeStartingClass(input.startingClass),
    budget:
      typeof input.budget === "number" && Number.isFinite(input.budget)
        ? integer(input.budget, 0, maxAttributeBudget, 0)
        : null,
    priority: normalizePriority(input.priority),
    ...(input.strategy === "efficient" || input.strategy === "maximum"
      ? { strategy: input.strategy }
      : {}),
    ...(input.returns !== undefined ? { returns: normalizeReturns(input.returns) } : {}),
    graftedRunesEnabled: input.graftedRunesEnabled === true,
    graftedRunes: {
      str: integer(runes.str, 0, 4, 0),
      dex: integer(runes.dex, 0, 4, 0),
      int: integer(runes.int, 0, 4, 0),
      fai: integer(runes.fai, 0, 4, 0),
      arc: integer(runes.arc, 0, 4, 0),
    },
  };
  const selected = getStartingClass(investment.startingClass);
  if (
    selected &&
    input.levelBudget !== undefined &&
    input.levelBudget !== null &&
    typeof input.levelBudget === "object" &&
    !Array.isArray(input.levelBudget)
  ) {
    const target = record(input.levelBudget);
    investment.levelBudget = {
      level: integer(target.level, selected.level, maxRuneLevel, selected.level),
      vigor: integer(target.vigor, 0, 99, selected.vigor),
      mind: integer(target.mind, 0, 99, selected.mind),
      endurance: integer(target.endurance, 0, 99, selected.endurance),
    };
    investment.budget = levelBudgetDetails(investment).budget;
  }
  return investment;
}
/** Strip legacy strategy/threshold preferences from user settings. */
export function normalizePlayerInvestment(value: unknown): AttributeInvestment {
  const investment = normalizeInvestment(value);
  delete investment.strategy;
  delete investment.returns;
  return investment;
}
// Non-offensive targets exclude free rune bonuses. They are minimum targets,
// so classes starting above one need not buy or remove any levels there.
export function levelBudgetDetails(investment: AttributeInvestment) {
  const c = getStartingClass(investment.startingClass),
    target = investment.levelBudget;
  if (!c || !target)
    return { earned: 0, reserved: 0, raw: 0, capacity: 0, budget: null as number | null };
  const earned = target.level - c.level;
  const reserved =
    Math.max(0, target.vigor - c.vigor) +
    Math.max(0, target.mind - c.mind) +
    Math.max(0, target.endurance - c.endurance);
  const raw = earned - reserved;
  const floors = investmentMinimums(investment);
  const capacity = allAttributes.reduce((n, a) => n + 99 - floors[a], 0);
  return { earned, reserved, raw, capacity, budget: raw < 0 ? null : Math.min(raw, capacity) };
}
export function investmentMinimums(investment?: AttributeInvestment): Attributes {
  return runeAttributeMinimums(
    investment?.graftedRunesEnabled ? investment.graftedRunes : undefined,
    startingClassMinimums(investment?.startingClass),
  );
}
export function spentAttributePoints(
  attributes: Attributes,
  investment?: AttributeInvestment,
): number {
  const floors = investmentMinimums(investment);
  return allAttributes.reduce((sum, a) => sum + Math.max(0, attributes[a] - floors[a]), 0);
}
export function availableAttributePoints(
  attributes: Attributes,
  investment: AttributeInvestment,
): number | undefined {
  return investment.budget === null
    ? undefined
    : Math.max(0, investment.budget - spentAttributePoints(attributes, investment));
}
export function maxInvestedAttribute(
  attributes: Attributes,
  investment: AttributeInvestment,
  a: Attribute,
): number {
  const remaining = availableAttributePoints(attributes, investment);
  // Do not silently rewrite existing stats when a budget is lowered. Permit reductions.
  return remaining === undefined
    ? 99
    : Math.min(99, Math.max(investmentMinimums(investment)[a], attributes[a]) + remaining);
}
// Stats are entered as in-game totals; no second application of rune bonuses.

// Validate a complete allocation before committing all five attributes atomically.
export function validOptimizerAllocation(stats: Attributes, investment: AttributeInvestment) {
  const floors = investmentMinimums(investment);
  return (
    investment.budget !== null &&
    allAttributes.every(
      (a) => Number.isInteger(stats[a]) && stats[a] >= floors[a] && stats[a] <= 99,
    ) &&
    spentAttributePoints(stats, investment) <= investment.budget
  );
}
