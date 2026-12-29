import { allAttributes, type Attributes } from "./attributes.ts";
import { validOptimizerAllocation, type AttributeInvestment } from "./attributeInvestment.ts";
export interface OptimizationUndo {
  before: Attributes;
  after: Attributes;
}
export const sameAllocation = (a: Attributes, b: Attributes) =>
  allAttributes.every((k) => a[k] === b[k]);
export function makeOptimizationUndo(
  before: Attributes,
  after: Attributes,
): OptimizationUndo | undefined {
  return sameAllocation(before, after) ? undefined : { before: { ...before }, after: { ...after } };
}
export function canUndoAllocation(
  history: OptimizationUndo | undefined,
  current: Attributes,
  investment: AttributeInvestment,
): boolean {
  return (
    !!history &&
    sameAllocation(history.after, current) &&
    validOptimizerAllocation(history.before, investment)
  );
}
