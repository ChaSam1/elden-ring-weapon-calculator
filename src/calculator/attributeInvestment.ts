import { normalizePriority, type InvestmentPriority } from "./jointInvestment.ts";
import { allAttributes, minimumAttributes, runeAttributeMinimums, type Attribute, type Attributes } from "./attributes.ts";

import { normalizeStartingClass, startingClassMinimums } from "./startingClasses.ts";

export interface AttributeInvestment {
  startingClass: string;
  budget: number | null;
  priority: InvestmentPriority;
  graftedRunesEnabled: boolean;
  graftedRunes: Attributes;
}
export const maxAttributeBudget = allAttributes.reduce((sum, a) => sum + 99 - minimumAttributes[a], 0);
const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const integer = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.max(min, Math.min(max, Math.trunc(value))) : fallback;
export function normalizeInvestment(value: unknown): AttributeInvestment {
  const input = record(value), runes = record(input.graftedRunes);
  return {
    startingClass: normalizeStartingClass(input.startingClass),
    budget: typeof input.budget === "number" && Number.isFinite(input.budget)
      ? integer(input.budget, 0, maxAttributeBudget, 0) : null,
    priority: normalizePriority(input.priority),
    graftedRunesEnabled: input.graftedRunesEnabled === true,
    graftedRunes: { str: integer(runes.str, 0, 4, 0), dex: integer(runes.dex, 0, 4, 0),
      int: integer(runes.int, 0, 4, 0), fai: integer(runes.fai, 0, 4, 0), arc: integer(runes.arc, 0, 4, 0) },
  };
}
export function investmentMinimums(investment?: AttributeInvestment): Attributes {
  return runeAttributeMinimums(investment?.graftedRunesEnabled ? investment.graftedRunes : undefined, startingClassMinimums(investment?.startingClass));
}
export function spentAttributePoints(attributes: Attributes, investment?: AttributeInvestment): number {
  const floors = investmentMinimums(investment);
  return allAttributes.reduce((sum, a) => sum + Math.max(0, attributes[a] - floors[a]), 0);
}
export function availableAttributePoints(attributes: Attributes, investment: AttributeInvestment): number | undefined {
  return investment.budget === null ? undefined : Math.max(0, investment.budget - spentAttributePoints(attributes, investment));
}
export function maxInvestedAttribute(attributes: Attributes, investment: AttributeInvestment, a: Attribute): number {
  const remaining = availableAttributePoints(attributes, investment);
  // Do not silently rewrite existing stats when a budget is lowered. Permit reductions.
  return remaining === undefined ? 99 : Math.min(99, Math.max(investmentMinimums(investment)[a], attributes[a]) + remaining);
}
// Stats are entered as in-game totals; no second application of rune bonuses.

// Validate a complete allocation before committing all five attributes atomically.
export function validOptimizerAllocation(stats: Attributes, investment: AttributeInvestment) {
  const floors=investmentMinimums(investment);
  return investment.budget!==null && allAttributes.every(a=>Number.isInteger(stats[a])&&stats[a]>=floors[a]&&stats[a]<=99) && spentAttributePoints(stats,investment)<=investment.budget;
}
