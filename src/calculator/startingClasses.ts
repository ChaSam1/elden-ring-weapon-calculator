import { minimumAttributes, type Attributes } from "./attributes.ts";

// Reforged class values supplied by the maintainer, not vanilla origins.
// The extra unlabeled column in the pasted table is excluded.
interface StartingClass {
  id: string;
  label: string;
  level: number;
  vigor: number;
  mind: number;
  endurance: number;
  attributes: Attributes;
}
export const startingClasses: readonly StartingClass[] = [
  {
    id: "vagabond",
    label: "Vagabond",
    level: 10,
    vigor: 15,
    mind: 10,
    endurance: 11,
    attributes: { str: 14, dex: 13, int: 9, fai: 9, arc: 8 },
  },
  {
    id: "warrior",
    label: "Warrior",
    level: 10,
    vigor: 13,
    mind: 12,
    endurance: 11,
    attributes: { str: 10, dex: 16, int: 10, fai: 8, arc: 9 },
  },
  {
    id: "hero",
    label: "Hero",
    level: 10,
    vigor: 15,
    mind: 9,
    endurance: 13,
    attributes: { str: 16, dex: 10, int: 7, fai: 9, arc: 10 },
  },
  {
    id: "bandit",
    label: "Bandit",
    level: 10,
    vigor: 11,
    mind: 11,
    endurance: 13,
    attributes: { str: 9, dex: 14, int: 9, fai: 8, arc: 14 },
  },
  {
    id: "astrologer",
    label: "Astrologer",
    level: 10,
    vigor: 11,
    mind: 16,
    endurance: 10,
    attributes: { str: 8, dex: 12, int: 16, fai: 7, arc: 9 },
  },
  {
    id: "prophet",
    label: "Prophet",
    level: 10,
    vigor: 11,
    mind: 15,
    endurance: 9,
    attributes: { str: 11, dex: 10, int: 7, fai: 16, arc: 10 },
  },
  {
    id: "samurai",
    label: "Samurai",
    level: 10,
    vigor: 12,
    mind: 11,
    endurance: 14,
    attributes: { str: 12, dex: 15, int: 9, fai: 8, arc: 8 },
  },
  {
    id: "prisoner",
    label: "Prisoner",
    level: 10,
    vigor: 11,
    mind: 13,
    endurance: 11,
    attributes: { str: 10, dex: 14, int: 14, fai: 7, arc: 9 },
  },
  {
    id: "confessor",
    label: "Confessor",
    level: 10,
    vigor: 12,
    mind: 13,
    endurance: 10,
    attributes: { str: 12, dex: 12, int: 8, fai: 14, arc: 8 },
  },
  {
    id: "wretch",
    label: "Wretch",
    level: 10,
    vigor: 10,
    mind: 10,
    endurance: 10,
    attributes: { str: 10, dex: 10, int: 10, fai: 10, arc: 10 },
  },
  {
    id: "perfumer",
    label: "Perfumer",
    level: 10,
    vigor: 10,
    mind: 12,
    endurance: 11,
    attributes: { str: 9, dex: 14, int: 10, fai: 7, arc: 16 },
  },
  {
    id: "scout",
    label: "Scout",
    level: 10,
    vigor: 12,
    mind: 11,
    endurance: 12,
    attributes: { str: 12, dex: 11, int: 10, fai: 10, arc: 11 },
  },
  {
    id: "gladiator",
    label: "Gladiator",
    level: 10,
    vigor: 12,
    mind: 9,
    endurance: 13,
    attributes: { str: 14, dex: 14, int: 9, fai: 6, arc: 12 },
  },
  {
    id: "guide",
    label: "Guide",
    level: 10,
    vigor: 13,
    mind: 15,
    endurance: 11,
    attributes: { str: 9, dex: 11, int: 10, fai: 14, arc: 6 },
  },
  {
    id: "heavy",
    label: "Heavy",
    level: 10,
    vigor: 13,
    mind: 10,
    endurance: 14,
    attributes: { str: 15, dex: 11, int: 8, fai: 9, arc: 9 },
  },
  {
    id: "idus",
    label: "Idus",
    level: 10,
    vigor: 12,
    mind: 12,
    endurance: 11,
    attributes: { str: 13, dex: 15, int: 8, fai: 11, arc: 7 },
  },
];
export function getStartingClass(value: unknown): StartingClass | undefined {
  return startingClasses.find((c) => c.id === value);
}
export function normalizeStartingClass(value: unknown): string {
  return getStartingClass(value)?.id ?? "unrestricted";
}
export function startingClassMinimums(value: unknown): Attributes {
  return getStartingClass(value)?.attributes ?? minimumAttributes;
}
