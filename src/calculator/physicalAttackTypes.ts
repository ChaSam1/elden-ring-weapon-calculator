export const physicalAttackTypes = ["standard", "strike", "slash", "pierce"] as const;
export type PhysicalAttackType = typeof physicalAttackTypes[number];
// Reforged repurposes the vanilla Standard slot as True damage. Keep the
// serialized key stable for existing databases and future extractions.
export function physicalAttackTypeLabel(type: PhysicalAttackType): string {
  return type === "standard" ? "True" : type.charAt(0).toUpperCase() + type.slice(1);
}
const fields = [
  "isNormalAttackType",
  "isBlowAttackType",
  "isSlashAttackType",
  "isThrustAttackType",
] as const;
// These are the equipment-menu attack-type flags, not individual move properties.
// Missing or unexpected metadata remains unknown; never guess based on category.
export function readPhysicalAttackTypes(
  row: Record<string, number>,
): PhysicalAttackType[] | undefined {
  if (!fields.every((field) => row[field] === 0 || row[field] === 1)) return undefined;
  return physicalAttackTypes.filter((_, index) => row[fields[index]] === 1);
}
