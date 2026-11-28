// Reforged wiki destinations are based on the uninfused weapon name, not on
// regulation IDs, so all affinities share the correct weapon article.
// Source: https://err.fandom.com/wiki/Weapons and linked/indexed articles.
const reforgedWiki = "https://err.fandom.com/wiki/";
const vanillaWiki = "https://eldenring.wiki.gg/wiki/";
const newArmaments = reforgedWiki + "Weapons#New_Armaments";
const fatedWhetblade = reforgedWiki + "Fated_Whetblade";
const normalize = (name: string) => name.normalize("NFC").replace(/[’‘]/g, "'").trim().replace(/\s+/g, " ").toLowerCase();
const page = (base: string, name: string) => base + encodeURIComponent(name.replaceAll(" ", "_")).replace(/'/g, "%27");

const directTitles = [
  "Avionette Pig Sticker",
  "Avionette Scimitars",
  "Broken Straight Sword",
  "Coilheart",
  "Crude Iron Claws",
  "Crystal Ringblade",
  "Disciple's Rotten Branch",
  "Fellthorn Clutches",
  "Fellthorn Stake",
  "Flamelost Greatblades",
  "Flamelost War Spear",
  "Flamelost War Sword",
  "Fury of Azash",
  "Goldvine Branchstaff",
  "Gladius of Ophidion",
  "Gracebound Cane Sword",
  "Gracebound Claws",
  "Gracebound Dagger",
  "Gracebound Greataxe",
  "Gracebound Greatshield",
  "Gracebound Greatsword",
  "Gracebound Halberd",
  "Gracebound Katana",
  "Gracebound Longbow",
  "Gracebound Mace",
  "Gracebound Round Shield",
  "Gracebound Staff",
  "Grave Spear",
  "Immortal Coil",
  "Iron Spike",
  "Lordsworn's Spear",
  "Mad Sun Shield",
  "Makar's Ceremonial Cleaver",
  "Marionette Short Sword",
  "Mohgwyn's Sacred Seal",
  "Night's Edge",
  "Nox Flowing Fist",
  "Pumpkin Sledge",
  "Putrescent Bonesmasher",
  "Red Wolf's Fang",
  "Rotten Crystal Ringblade",
  "Scepter of Serenity",
  "Snow Witch Scepter",
  "Starcaller Spire",
  "Suncatcher",
  "Sun Realm Sword",
  "Twinbird Caduceus",
  "Vulgar Militia Chain Sickle"
];
const indexTitles = [
  "Ambassador's Cudgel",
  "Ambassador's Greatsword",
  "Ambassador's Towershield",
  "Dawnglow Greatbolt"
];
const aliases = {
  "Avionette Scimitar": "Avionette Scimitars"
};
const renamedVanilla = {
  "Brass Dagger": "Erdsteel Dagger",
  "Zweihänder": "Zweihander",
  "Greatswords of Radahn": "Remembrance of a God and a Lord",
  "Scepter of the All-Knowing Staff": "Scepter of the All-Knowing",
  "Marionette Spiked Spear": "Spiked Spear",
  "Dragonscale Halberd": "Dragon Halberd",
  "Rotten Duelist Greataxe": "Rotten Greataxe",
  "Dark Glintstone Staff": "Carian Glintstone Staff"
};
const links = new Map<string, string>([
  ...directTitles.map(title => [normalize(title), page(reforgedWiki, title)] as const),
  ...indexTitles.map(title => [normalize(title), newArmaments] as const),
  ...Object.entries(aliases).map(([name, title]) => [normalize(name), page(reforgedWiki, title)] as const),
]);
const vanillaAliases = new Map(Object.entries(renamedVanilla).map(([name, title]) => [normalize(name), page(vanillaWiki, title)]));

// Reviewed against the v2.3.10.1 local name audit. These are vanilla
// article titles, even though Reforged displays different weapon names.
const reviewedVanillaAliases = new Map(Object.entries({
  "Backhand Blades": "Backhand Blade",
  "Curseblade's Cirques": "Curseblade's Cirque",
  "Dancing Blades of Ranah": "Dancing Blade of Ranah",
  "Horned Warrior's Swords": "Horned Warrior's Sword",
  "Ornamental Straight Swords": "Ornamental Straight Sword",
  "Smithscript Cirques": "Smithscript Cirque",
  "Starscourge Greatswords": "Starscourge Greatsword",
  "Poison Perfume Bottle": "Deadly Poison Perfume Bottle"
}).map(([name, title]) => [normalize(name), page(vanillaWiki, title)]));
// New or unresolved Reforged names without confirmed individual articles.
// Search rather than constructing an unverified article URL. Edge of Order
// is unresolved: the similarly named Nightreign relic is not a weapon page.
const reforgedSearchNames = new Map([
  "Asimi's Brand",
  "Black Moon Greatsword",
  "Edge of Order",
  "Fire Knight's Longsword",
  "Nox Ritual Dagger",
  "Stoneshield Claws"
].map(name => [normalize(name), name]));
const reforgedSearch = (name: string) => reforgedWiki + "Special:Search?query=" + encodeURIComponent(name).replace(/'/g, "%27");
// Official Tarnished Edition armaments have vanilla wiki articles despite
// being absent from the older v1.16.1 comparison database.
const tarnishedTitles = new Map([
  "Golden Order Flail",
  "Hefty Scimitar",
  "Idus Sword",
  "Leontiel's Greatsword",
  "Reed Great Katana",
  "Reverse-Bladed Sword",
  "Ritual Thrusting Shield",
  "Silver Grooved Shield"
].map(name => [normalize(name), page(vanillaWiki, name)]));

export function resolveWeaponWikiUrl(weapon: { weaponName: string; name: string; affinityId: number; url?: string | null }): string | null {
  // Respect explicit null entries (intentionally unlinked weapons).
  if (weapon.url === null) return null;
  const name = normalize(weapon.weaponName);
  if (name === normalize("Greatswords of Radahn")) return reforgedWiki + "Vanilla_Weapons_Changes";
  const known = links.get(name);
  if (known) return known;
  if (weapon.affinityId === 23 || /\bfated\b/i.test(weapon.name) || /\bfated\b/i.test(weapon.weaponName)) return fatedWhetblade;
  // Allow the family overview for a new Gracebound/Ambassador item whose
  // individual page has not been added to this mapping yet.
  if (/^(gracebound |ambassador's )/.test(name)) return newArmaments;
  const searchName = reforgedSearchNames.get(name);
  if (searchName) return reforgedSearch(searchName);
  const reviewed = reviewedVanillaAliases.get(name) ?? tarnishedTitles.get(name);
  if (reviewed) return reviewed;
  if (weapon.url !== undefined) {
    // Older explicit overrides occasionally omitted the /wiki/ path.
    if (/^https:\/\/eldenring\.wiki\.gg\/(?!wiki\/)[^/?#]+$/.test(weapon.url)) {
      return weapon.url.replace("https://eldenring.wiki.gg/", vanillaWiki);
    }
    return weapon.url;
  }
  return vanillaAliases.get(name) ?? page(vanillaWiki, weapon.weaponName);
}
