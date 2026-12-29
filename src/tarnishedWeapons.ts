export const tarnishedWeaponNames = [
  "Golden Order Flail",
  "Hefty Scimitar",
  "Idus Sword",
  "Leontiel's Greatsword",
  "Reed Great Katana",
  "Reverse-Bladed Sword",
  "Ritual Thrusting Shield",
  "Silver Grooved Shield",
] as const;

const normalize = (name: string) =>
  name.normalize("NFC").replace(/[’‘]/g, "'").trim().replace(/\s+/g, " ").toLowerCase();
const families = new Set(tarnishedWeaponNames.map(normalize));

export function isTarnishedWeapon(weapon: { weaponName: string }): boolean {
  return families.has(normalize(weapon.weaponName).replace(/^fated /, ""));
}
