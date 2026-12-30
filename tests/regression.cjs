// Runs against the current repository; no old installer or backup required.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require(process.env.ERR_TYPESCRIPT_PATH || "typescript");
const { makeFixture } = require("./fixture.cjs");
const root = path.resolve(__dirname, "..");
const compactSource = (s) =>
  s
    .replace(/\s+/g, "")
    .replace(/,([})\]])/g, "$1")
    .replace(/\(([A-Za-z_$][\w$]*)\)=>/g, "$1=>");
const modules = new Map();
function load(relative) {
  const file = path.resolve(root, relative);
  if (file.endsWith(".webp")) return file;
  if (modules.has(file)) return modules.get(file).exports;
  const compiled = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    fileName: file,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
    reportDiagnostics: true,
  });
  assert.equal(
    compiled.diagnostics.filter((d) => d.category === ts.DiagnosticCategory.Error).length,
    0,
    file,
  );
  const mod = { exports: {} };
  modules.set(file, mod);
  new Function("require", "module", "exports", compiled.outputText)(
    (id) => {
      if (id.startsWith(".")) return load(path.resolve(path.dirname(file), id));
      throw Error("Unexpected browser dependency in pure-module test: " + id);
    },
    mod,
    mod.exports,
  );
  return mod.exports;
}
const plain = (value) =>
  Object.fromEntries(Object.entries(value).filter(([, v]) => typeof v !== "function"));
const calc = load("src/calculator/calculator.ts");
const batch = load("src/calculator/weaponBatch.ts");
const pack = load("src/regulationPacking.ts");
const { decodeRegulationData } = load("src/regulationData.ts");
const insights = load("src/app/weaponTable/weaponInsights.ts");
const prefs = load("src/app/weaponTable/tablePreferences.ts");
const { sortWeapons } = load("src/search/sortWeapons.ts");
const fixture = JSON.parse(JSON.stringify(makeFixture()));
const packed = pack.packRegulationData(fixture);
assert.deepEqual(pack.parseRegulationData(JSON.stringify(packed)), fixture);
const weapons = decodeRegulationData(fixture, { statusAdditionalCalcCorrectGraphId: 1007 });
assert.deepEqual(
  decodeRegulationData(pack.parseRegulationData(JSON.stringify(packed)), {
    statusAdditionalCalcCorrectGraphId: 1007,
  }),
  weapons,
);
assert.equal(weapons.length, 150);
const rows = [];
for (let i = 0; i < weapons.length; i++) {
  const weapon = weapons[i];
  const scenario = {
    attributes: { str: 8 + (i % 92), dex: 10 + (i % 90), int: 11, fai: 25, arc: 40 },
    regularUpgradeLevel: i % 26,
    specialUpgradeLevel: i % 11,
    maxSpecialUpgradeLevel: 10,
    twoHanding: i % 2 === 0,
    disableTwoHandingAttackPowerBonus: i % 3 === 0,
    includeArcaneBonus: i % 2 === 0,
    ineffectiveAttributePenalty: 0.5,
  };
  const options = batch.attackOptions(weapon, scenario);
  const sync = calc.default(options);
  const hydrated = calc.attachWeaponAnalysis(
    options,
    structuredClone(batch.calculateCoreAttack(weapon, scenario)),
  );
  assert.deepEqual(plain(hydrated), plain(sync), "core result " + i);
  if (i % 10 === 0) {
    for (const attr of calc.allAttributes) {
      assert.deepEqual(hydrated.getNextPointARGain(attr), sync.getNextPointARGain(attr));
      assert.deepEqual(
        hydrated.getScalingEfficiency(undefined, attr),
        sync.getScalingEfficiency(undefined, attr),
      );
    }
    assert.deepEqual(
      plain(hydrated.evaluateWeaponScenario({ str: 99 }, options.upgradeLevel, true)),
      plain(sync.evaluateWeaponScenario({ str: 99 }, options.upgradeLevel, true)),
    );
  }
  rows.push([weapon, sync]);
}
// Selected fixed baseline values from the pre-refactor source, rounded for portability.
const baseline = [0, 10, 99, 149].map((i) => {
  const row = rows[i],
    result = row[1];
  return [
    insights.totalAR(result),
    insights.effectivePoise(row),
    insights.effectiveCrit(row),
    insights.effectiveStamina(row),
    result.getNextPointARGain("str").gain,
  ].map((n) => Number(n.toFixed(7)));
});
assert.deepEqual(baseline, [
  [98.7581216, 56.1, 110.25, 1.0395, 0],
  [280.2807565, 57.475, 115.5, 1.029, 0.2518519],
  [248.70755, 57.0625, 114.975, 1.03005, 0],
  [510.5617474, 63.9375, 141.225, 0.97755, 0.7364578],
]);
const sorted = sortWeapons(rows, "totalAttack", false);
assert.equal(sorted.length, rows.length);
for (let i = 1; i < sorted.length; i++)
  assert(insights.totalAR(sorted[i - 1][1]) >= insights.totalAR(sorted[i][1]));
assert(rows.filter((r) => insights.matchesNumeric(r, { maxWeight: 3 })).length === 0);
const profile = insights.getARProfile(rows[10][1], "str", 8);
assert.equal(profile.length, 92);
assert.equal(profile, insights.getARProfile(rows[10][1], "str", 8));
console.log(
  "PASS: 150 decoded weapons, 150 core/hydrated results, 75 attribute pairs (marginal gains and caps), baseline, sorting, filters and graph cache.",
);

// Offensive point budgets and Grafted Rune bonuses.
const inv = load("src/calculator/attributeInvestment.ts");
const eff = load("src/calculator/scalingEfficiency.ts");
const investment = inv.normalizeInvestment({
  budget: 20,
  graftedRunesEnabled: true,
  graftedRunes: { str: 4, dex: 8, int: -2, fai: 2.8, arc: "4" },
});
assert.deepEqual(investment.graftedRunes, { str: 4, dex: 4, int: 0, fai: 2, arc: 0 });
const invested = { ...calc.minimumAttributes, str: 18, dex: 15 };
assert.equal(inv.spentAttributePoints(invested), 15);
assert.equal(inv.spentAttributePoints(invested, investment), 7);
assert.equal(inv.availableAttributePoints(invested, investment), 13);
assert.equal(inv.maxInvestedAttribute(invested, investment, "str"), 31);
assert.equal(inv.maxInvestedAttribute(invested, { ...investment, budget: 5 }, "str"), 18);
assert.equal(inv.availableAttributePoints(invested, { ...investment, budget: 5 }), 0);
assert.equal(inv.availableAttributePoints(invested, inv.normalizeInvestment(null)), undefined);
assert.deepEqual(inv.investmentMinimums(investment), { str: 12, dex: 14, int: 7, fai: 8, arc: 6 });
assert.equal(inv.spentAttributePoints(inv.investmentMinimums(investment), investment), 0);
assert.deepEqual(
  inv.investmentMinimums({ ...investment, graftedRunesEnabled: false }),
  calc.minimumAttributes,
);
const linear = Array.from({ length: 100 }, (_, n) => n * 2);
assert.deepEqual(eff.affordableScaling(linear, 40, 3), { rate: 2, potential: 6, end: 43 });
assert.deepEqual(eff.affordableScaling(linear, 98, 10), { rate: 2, potential: 2, end: 99 });
assert.deepEqual(eff.affordableScaling(linear, 40, 0), { rate: 0, potential: 0, end: 40 });
assert.equal(eff.affordableStage(2, 2), "efficient");
assert.equal(eff.affordableStage(1.5, 2), "diminishing");
assert.equal(eff.affordableStage(0.8, 2), "severe");
assert.equal(eff.affordableStage(0, 2), "capped");
const investmentWeapon = weapons[10];
const investmentScenario = {
  attributes: { str: 50, dex: 50, int: 50, fai: 50, arc: 50 },
  investedAttributes: { str: 46, dex: 48, int: 50, fai: 50, arc: 50 },
  remainingAttributePoints: 3,
  regularUpgradeLevel: 10,
  specialUpgradeLevel: 4,
  maxSpecialUpgradeLevel: 10,
  twoHanding: false,
  disableTwoHandingAttackPowerBonus: true,
  includeArcaneBonus: false,
};
const invOpts = batch.attackOptions(investmentWeapon, investmentScenario);
const invSync = calc.default(invOpts),
  invHydrated = calc.attachWeaponAnalysis(
    invOpts,
    structuredClone(batch.calculateCoreAttack(investmentWeapon, investmentScenario)),
  );
assert.deepEqual(plain(invSync), plain(invHydrated));
const unrestricted = calc.default({ ...invOpts, remainingAttributePoints: undefined });
assert.deepEqual(invSync.attackPower, unrestricted.attackPower);
assert.deepEqual(invSync.spellScaling, unrestricted.spellScaling);
const exhausted = calc.default({ ...invOpts, remainingAttributePoints: 0 });
let testedBudget = 0;
for (const a of calc.allAttributes) {
  const actual = invSync.getScalingEfficiency(undefined, a);
  assert.deepEqual(actual, invHydrated.getScalingEfficiency(undefined, a));
  if (actual) {
    testedBudget++;
    assert.match(actual.title, /3 point\(s\) available/);
    assert.match(exhausted.getScalingEfficiency(undefined, a).title, /0 point\(s\) available/);
    assert.match(exhausted.getScalingEfficiency(undefined, a).title, /transfers are checked/);
  }
}
assert(testedBudget > 0);
console.log(
  "PASS: point-budget limits, free rune bonuses, effective stat cap, affordable scaling and core/hydrated equivalence.",
);

// Spell efficiency must use the spell multiplier, not melee base AR.
const magic = calc.AttackPowerType.MAGIC,
  holy = calc.AttackPowerType.HOLY;
const curve = Array.from(
  { length: 150 },
  (_, i) => Math.min(i, 40) * 0.02 + Math.max(0, Math.min(i, 60) - 40) * 0.008,
);
const caster = {
  ...weapons[1],
  sorceryTool: true,
  incantationTool: true,
  paired: false,
  requirements: { int: 10, fai: 10 },
  attack: [{ 0: 25 }],
  attributeScaling: [{ int: 1, fai: 1 }],
  attackElementInfluence: undefined,
  attackElementCorrect: { [magic]: { int: true }, [holy]: { int: true, fai: true } },
  calcCorrectGraphs: { ...weapons[1].calcCorrectGraphs, [magic]: curve, [holy]: curve },
};
const spellOptions = {
  weapon: caster,
  attributes: { str: 20, dex: 20, int: 20, fai: 20, arc: 20 },
  upgradeLevel: 0,
  disableTwoHandingAttackPowerBonus: true,
};
const spellAt = (changes, weapon = caster) =>
  calc.default({ ...spellOptions, weapon, attributes: { ...spellOptions.attributes, ...changes } });
const early = spellAt({});
assert.equal(early.attackPower[magic], undefined);
assert.equal(early.getScalingEfficiency(magic), undefined);
assert.equal(early.getSpellScalingEfficiency(magic).stage, "efficient");
assert.equal(early.getSpellScalingEfficiency(magic), early.getSpellScalingEfficiency(magic));
assert.match(
  early.getSpellScalingEfficiency(magic).title,
  /Next point: \+2\.00 spell scaling \(\+2 displayed\)/,
);
assert.equal(spellAt({ int: 45 }).getSpellScalingEfficiency(magic).stage, "severe");
assert.equal(spellAt({ int: 60, fai: 20 }).getSpellScalingEfficiency(holy).stage, "efficient");
assert.equal(spellAt({ int: 60, fai: 60 }).getSpellScalingEfficiency(holy).stage, "capped");
assert.equal(spellAt({ int: 7 }).getSpellScalingEfficiency(magic), undefined);
assert.equal(early.getSpellScalingEfficiency(calc.AttackPowerType.FIRE), undefined);
assert.equal(
  spellAt({}, { ...caster, sorceryTool: false, incantationTool: false }).getSpellScalingEfficiency,
  undefined,
);
// Relative soft caps with gains still above the practical minimum.
const highCurve = Array.from(
  { length: 150 },
  (_, i) =>
    Math.min(i, 30) * 0.05 + Math.max(0, Math.min(i, 55) - 30) * 0.03 + Math.max(0, i - 55) * 0.015,
);
const high = { ...caster, calcCorrectGraphs: { ...caster.calcCorrectGraphs, [magic]: highCurve } };
assert.equal(spellAt({ int: 35 }, high).getSpellScalingEfficiency(magic).stage, "efficient");
assert.equal(spellAt({ int: 65 }, high).getSpellScalingEfficiency(magic).stage, "diminishing");
assert.equal(spellAt({ int: 99 }, high).getSpellScalingEfficiency(magic).stage, "capped");
// Influenced scaling must agree with the real calculator, including display rounding.
const special = { ...caster, attackElementInfluence: { [magic]: { int: 0.75 } } };
const specialResult = spellAt({}, special);
const delta = spellAt({ int: 21 }, special).spellScaling[magic] - specialResult.spellScaling[magic];
assert.match(
  specialResult.getSpellScalingEfficiency(magic).title,
  new RegExp("Next point: \\+" + delta.toFixed(2).replace(".", "\\.") + " spell scaling"),
);
const core = calc.default({ ...spellOptions, skipScalingEfficiency: true });
assert.equal(core.getSpellScalingEfficiency, undefined);
const hydratedSpell = calc.attachWeaponAnalysis(spellOptions, structuredClone(core));
assert.deepEqual(plain(hydratedSpell), plain(early));
assert.deepEqual(
  hydratedSpell.getSpellScalingEfficiency(magic),
  early.getSpellScalingEfficiency(magic),
);
console.log(
  "PASS: spell scaling cap stages, zero melee base, hybrid scaling, unmet requirements, influence, rounding and core/hydrated equivalence.",
);
const budgetSpell = calc.default({ ...spellOptions, remainingAttributePoints: 2 });
assert.equal(budgetSpell.getSpellScalingEfficiency(holy).stage, "diminishing");
assert.match(budgetSpell.getSpellScalingEfficiency(holy).title, /2 point\(s\) available/);
assert.match(budgetSpell.getSpellScalingEfficiency(holy).title, /Best overall plan found/);
const noBudgetSpell = calc.default({ ...spellOptions, remainingAttributePoints: 0 });
assert.notEqual(noBudgetSpell.getSpellScalingEfficiency(holy).stage, "capped");
assert.deepEqual(noBudgetSpell.spellScaling, early.spellScaling);
const spellBudgetHydrated = calc.attachWeaponAnalysis(
  { ...spellOptions, remainingAttributePoints: 2 },
  structuredClone(
    calc.default({ ...spellOptions, remainingAttributePoints: 2, skipScalingEfficiency: true }),
  ),
);
assert.deepEqual(
  spellBudgetHydrated.getSpellScalingEfficiency(holy),
  budgetSpell.getSpellScalingEfficiency(holy),
);
const uneven = {
  ...caster,
  attack: [{ [magic]: 100, [holy]: 100 }],
  attributeScaling: [{ int: 1, fai: 0.1 }],
  attackElementCorrect: { [magic]: { int: true }, [holy]: { fai: true } },
};
const unevenBudget = calc.default({ ...spellOptions, weapon: uneven, remainingAttributePoints: 3 });
assert.equal(unevenBudget.getScalingEfficiency(undefined, "int").stage, "diminishing");
assert.equal(unevenBudget.getScalingEfficiency(undefined, "fai").stage, "severe");
assert.equal(unevenBudget.getScalingEfficiency(holy).stage, "severe");
const adjusted = calc.default({
  ...spellOptions,
  attributes: { ...spellOptions.attributes, int: 24 },
});
assert(adjusted.spellScaling[magic] > early.spellScaling[magic]);
assert.deepEqual(
  invSync.attributeBonusMultipliers,
  calc.default({ ...invOpts, attributes: invOpts.investedAttributes }).attributeBonusMultipliers,
);
console.log(
  "PASS: budget-aware hybrid spell scaling and relative AR ranking; invested passive attributes preserved.",
);

const settings = load("src/app/settingsValidation.ts");
assert.deepEqual(
  settings.normalizeAppPatch({ attributeInvestment: investment }, ["reforged"], new Set([0]))
    .attributeInvestment,
  investment,
);
assert.deepEqual(
  settings.normalizeAppPatch(
    {
      attributes: { str: -1, dex: 101 },
      sortBy: "invalid",
      upgradeLevel: 100,
      regulationVersionName: "no",
    },
    ["reforged"],
    new Set([0]),
  ),
  { attributes: { str: 8, dex: 99 }, upgradeLevel: 25 },
);
assert.deepEqual(
  settings.normalizeNumericFilters({ minAR: -1, maxWeight: 0, minCrit: 120, maxStamina: "10" }),
  { maxWeight: 0, minCrit: 120 },
);
assert.deepEqual(
  settings.normalizePresets(
    JSON.parse(
      '{"__proto__":{"hidden":[],"layout":{}},"valid":{"hidden":["x","x"],"layout":{"compact":true}}}',
    ),
  ),
  { valid: { hidden: ["x"], layout: settings.normalizeLayoutSettings({ compact: true }) } },
);
const supportedAffinities = new Set([0, -1, 23]);
for (const retired of ["latest", "vanilla", "convergence", "clevers"]) {
  assert.deepEqual(
    settings.normalizeReforgedAppPatch(
      {
        regulationVersionName: retired,
        attributes: { str: 42 },
        affinityIds: [23],
        selectedWeapons: [{ label: "Old", value: "Old", type: "Old" }],
      },
      supportedAffinities,
    ),
    {
      attributes: { str: 42 },
      regulationVersionName: "reforged",
      affinityIds: [0, -1],
      selectedWeapons: [],
    },
  );
}
assert.deepEqual(
  settings.normalizeReforgedAppPatch(
    { regulationVersionName: "reforged", attributes: { str: 42 }, affinityIds: [23] },
    supportedAffinities,
  ),
  { regulationVersionName: "reforged", attributes: { str: 42 }, affinityIds: [23] },
);
assert.deepEqual(
  settings.normalizeReforgedAppPatch({ regulationVersionName: "invalid" }, supportedAffinities),
  {},
);
console.log("PASS: retired regulation migration and Reforged preference preservation.");
const visibility = load("src/app/weaponTable/columnVisibility.ts");
assert.deepEqual(visibility.loadHiddenColumns(), visibility.defaultHiddenColumns);
const { resolveTableColumns } = load("src/app/weaponTable/resolveTableColumns.ts");
const col = (key) => ({ key, header: key, render: () => null });
const groups = [
  { key: "name", columns: [col("name")], sx: { minWidth: 320 } },
  {
    key: "attack",
    columns: [col("0Attack"), col("2Attack"), col("totalAttack")],
    sx: { width: 300 },
  },
  { key: "misc", columns: [col("weight")], sx: { width: 100 } },
];
const layout = {
  ...prefs.defaultLayout,
  hideEmpty: true,
  frozen: ["attack:totalAttack"],
  groupOrder: ["misc", "attack"],
};
const resolved = resolveTableColumns(groups, new Set(["name:name"]), layout, new Set([0]), true);
assert.deepEqual(
  resolved.map((g) => g.key),
  ["name", "frozen:attack:totalAttack", "misc", "attack"],
);
assert.deepEqual(
  resolved.at(-1).columns.map((c) => c.key),
  ["0Attack"],
);
assert.equal(resolved[1].sx.left, 320);
assert.equal(groups[1].columns.length, 3);
assert.deepEqual(
  resolveTableColumns(
    groups,
    new Set(["misc:weight"]),
    prefs.defaultLayout,
    new Set([0]),
    false,
  ).map((g) => g.key),
  ["name", "attack"],
);
const geo = load("src/app/weaponTable/virtualRowGeometry.ts");
const offsets = geo.rowOffsets([20, 40, 60], new Map([[1, 50]]));
assert.deepEqual(offsets, [0, 20, 70, 130]);
assert.deepEqual(geo.virtualRange(offsets, 21, 5, 0), { start: 1, end: 2, before: 20, after: 60 });
assert.equal(geo.rowIndexAt(offsets, 999), 2);
const memo = load("src/app/weaponTable/rowMemo.ts");
assert(memo.equalWinnerSets(new Set(["weight"]), new Set(["weight"])));
assert(!memo.equalWinnerSets(new Set(["weight"]), new Set(["crit"])));
console.log(
  "PASS: settings, presets, column defaults, visibility, ordering, freezing, virtual row geometry and row memoization.",
);
console.log(
  "Regression suite passed. Synthetic tests only; run TypeScript, Vite build and browser checks separately.",
);

// Wiki routing is independent of weapon calculation and database encoding.
const { resolveWeaponWikiUrl } = load("src/weaponWikiLinks.ts");
const wiki = (weaponName, name = weaponName, affinityId = 0, url) =>
  resolveWeaponWikiUrl({ weaponName, name, affinityId, url });
assert.equal(
  wiki("Gracebound Dagger", "Heavy Gracebound Dagger", 1),
  "https://err.fandom.com/wiki/Gracebound_Dagger",
);
assert.equal(
  wiki(
    "Gracebound Staff",
    "Gracebound Staff",
    -1,
    "https://eldenring.wiki.gg/wiki/Gracebound_Staff",
  ),
  "https://err.fandom.com/wiki/Gracebound_Staff",
);
assert.equal(wiki("Mohgwyn’s Sacred Seal"), "https://err.fandom.com/wiki/Mohgwyn%27s_Sacred_Seal");
assert.equal(wiki("Avionette Scimitar"), "https://err.fandom.com/wiki/Avionette_Scimitars");
assert.equal(wiki("Ambassador's Cudgel"), "https://err.fandom.com/wiki/Ambassador%27s_Cudgel");
assert.equal(
  wiki("Longsword", "Fated Longsword", 23),
  "https://err.fandom.com/wiki/Fated_Whetblade",
);
assert.equal(
  wiki("Fire Knight's Fated Longsword"),
  "https://err.fandom.com/wiki/Fire_Knight%27s_Longsword",
);
assert.equal(wiki("Longsword", "Heavy Longsword", 1), "https://eldenring.wiki.gg/wiki/Longsword");
assert.equal(wiki("Brass Dagger"), "https://eldenring.wiki.gg/wiki/Erdsteel_Dagger");
assert.equal(
  wiki("Example", "Example", 0, "https://eldenring.wiki.gg/Example"),
  "https://eldenring.wiki.gg/wiki/Example",
);
assert.equal(
  wiki("Example", "Example", 0, "https://eldenring.wiki.gg/wiki/Special_Article"),
  "https://eldenring.wiki.gg/wiki/Special_Article",
);
assert.equal(wiki("Gracebound Dagger", "Gracebound Dagger", 0, null), null);
const wikiFixture = structuredClone(fixture);
wikiFixture.weapons[0].weaponName = "Gracebound Dagger";
wikiFixture.weapons[0].name = "Heavy Gracebound Dagger";
delete wikiFixture.weapons[0].url;
assert.equal(
  decodeRegulationData(wikiFixture, { statusAdditionalCalcCorrectGraphId: 1007 })[0].url,
  "https://err.fandom.com/wiki/Gracebound_Dagger",
);
console.log(
  "PASS: Reforged wiki routes, affinity variants, explicit overrides, fallback and decoder integration.",
);

// Follow-up review of the 29 v2.3.10.1 wiki audit candidates.
assert.equal(
  wiki("Backhand Blades", "Heavy Backhand Blades", 1, "https://eldenring.wiki.gg/wiki/Old_Name"),
  "https://eldenring.wiki.gg/wiki/Backhand_Blade",
);
assert.equal(
  wiki(
    "Curseblade's Cirques",
    "Heavy Curseblade's Cirques",
    1,
    "https://eldenring.wiki.gg/wiki/Old_Name",
  ),
  "https://eldenring.wiki.gg/wiki/Curseblade%27s_Cirque",
);
assert.equal(
  wiki(
    "Dancing Blades of Ranah",
    "Heavy Dancing Blades of Ranah",
    1,
    "https://eldenring.wiki.gg/wiki/Old_Name",
  ),
  "https://eldenring.wiki.gg/wiki/Dancing_Blade_of_Ranah",
);
assert.equal(
  wiki(
    "Horned Warrior's Swords",
    "Heavy Horned Warrior's Swords",
    1,
    "https://eldenring.wiki.gg/wiki/Old_Name",
  ),
  "https://eldenring.wiki.gg/wiki/Horned_Warrior%27s_Sword",
);
assert.equal(
  wiki(
    "Ornamental Straight Swords",
    "Heavy Ornamental Straight Swords",
    1,
    "https://eldenring.wiki.gg/wiki/Old_Name",
  ),
  "https://eldenring.wiki.gg/wiki/Ornamental_Straight_Sword",
);
assert.equal(
  wiki(
    "Smithscript Cirques",
    "Heavy Smithscript Cirques",
    1,
    "https://eldenring.wiki.gg/wiki/Old_Name",
  ),
  "https://eldenring.wiki.gg/wiki/Smithscript_Cirque",
);
assert.equal(
  wiki(
    "Starscourge Greatswords",
    "Heavy Starscourge Greatswords",
    1,
    "https://eldenring.wiki.gg/wiki/Old_Name",
  ),
  "https://eldenring.wiki.gg/wiki/Starscourge_Greatsword",
);
assert.equal(
  wiki(
    "Poison Perfume Bottle",
    "Heavy Poison Perfume Bottle",
    1,
    "https://eldenring.wiki.gg/wiki/Old_Name",
  ),
  "https://eldenring.wiki.gg/wiki/Deadly_Poison_Perfume_Bottle",
);
assert.equal(wiki("Asimi's Brand"), "https://err.fandom.com/wiki/Asimi%27s_Brand");
assert.equal(wiki("Black Moon Greatsword"), "https://err.fandom.com/wiki/Black_Moon_Greatsword");
assert.equal(wiki("Edge of Order"), "https://err.fandom.com/wiki/Edge_of_Order");
assert.equal(
  wiki("Fire Knight's Longsword"),
  "https://err.fandom.com/wiki/Fire_Knight%27s_Longsword",
);
assert.equal(wiki("Nox Ritual Dagger"), "https://err.fandom.com/wiki/Nox_Ritual_Dagger");
assert.equal(wiki("Stoneshield Claws"), "https://err.fandom.com/wiki/Stoneshield_Claws");
assert.equal(wiki("Golden Order Flail"), "https://eldenring.wiki.gg/wiki/Golden_Order_Flail");
assert.equal(wiki("Hefty Scimitar"), "https://eldenring.wiki.gg/wiki/Hefty_Scimitar");
assert.equal(wiki("Idus Sword"), "https://eldenring.wiki.gg/wiki/Idus_Sword");
assert.equal(
  wiki("Leontiel's Greatsword"),
  "https://eldenring.wiki.gg/wiki/Leontiel%27s_Greatsword",
);
assert.equal(wiki("Reed Great Katana"), "https://eldenring.wiki.gg/wiki/Reed_Great_Katana");
assert.equal(wiki("Reverse-Bladed Sword"), "https://eldenring.wiki.gg/wiki/Reverse-Bladed_Sword");
assert.equal(
  wiki("Ritual Thrusting Shield"),
  "https://eldenring.wiki.gg/wiki/Ritual_Thrusting_Shield",
);
assert.equal(wiki("Silver Grooved Shield"), "https://eldenring.wiki.gg/wiki/Silver_Grooved_Shield");
assert.equal(wiki("Greatswords of Radahn"), "https://err.fandom.com/wiki/Vanilla_Weapons_Changes");
assert.equal(
  wiki("Fire Knight's Longsword", "Fire Knight's Fated Longsword", 23),
  "https://err.fandom.com/wiki/Fire_Knight%27s_Longsword",
);
console.log(
  "PASS: reviewed wiki aliases, Tarnished Edition routes, six supplied Reforged articles and merged Radahn weapons.",
);

// Direct article routing and no misleading search redirects.
assert.equal(wiki("Ambassador's Cudgel"), "https://err.fandom.com/wiki/Ambassador%27s_Cudgel");
assert.equal(
  wiki("Ambassador's Greatsword"),
  "https://err.fandom.com/wiki/Ambassador%27s_Greatsword",
);
assert.equal(
  wiki("Ambassador's Towershield"),
  "https://err.fandom.com/wiki/Ambassador%27s_Towershield",
);
assert.equal(wiki("Dawnglow Greatbolt"), "https://err.fandom.com/wiki/Dawnglow_Greatbolt");
assert.equal(
  wiki("Asimi's Brand", "Heavy Asimi's Brand", 1, "https://err.fandom.com/wiki/Asimi%27s_Brand"),
  "https://err.fandom.com/wiki/Asimi%27s_Brand",
);
assert.equal(
  wiki(
    "Black Moon Greatsword",
    "Heavy Black Moon Greatsword",
    1,
    "https://err.fandom.com/wiki/Black_Moon_Greatsword",
  ),
  "https://err.fandom.com/wiki/Black_Moon_Greatsword",
);
assert.equal(
  wiki("Edge of Order", "Heavy Edge of Order", 1, "https://err.fandom.com/wiki/Edge_of_Order"),
  "https://err.fandom.com/wiki/Edge_of_Order",
);
assert.equal(
  wiki(
    "Fire Knight's Longsword",
    "Heavy Fire Knight's Longsword",
    1,
    "https://err.fandom.com/wiki/Fire_Knight%27s_Longsword",
  ),
  "https://err.fandom.com/wiki/Fire_Knight%27s_Longsword",
);
assert.equal(
  wiki(
    "Nox Ritual Dagger",
    "Heavy Nox Ritual Dagger",
    1,
    "https://err.fandom.com/wiki/Nox_Ritual_Dagger",
  ),
  "https://err.fandom.com/wiki/Nox_Ritual_Dagger",
);
assert.equal(
  wiki(
    "Stoneshield Claws",
    "Heavy Stoneshield Claws",
    1,
    "https://err.fandom.com/wiki/Stoneshield_Claws",
  ),
  "https://err.fandom.com/wiki/Stoneshield_Claws",
);
assert.equal(
  wiki("Ambassador's Fated Greatsword", "Ambassador's Fated Greatsword", 23),
  "https://err.fandom.com/wiki/Ambassador%27s_Greatsword",
);
assert.equal(wiki("Gracebound Unknown Weapon"), null);
assert.equal(
  wiki("Example", "Example", 0, "https://err.fandom.com/wiki/Special:Search?query=Example"),
  null,
);
const noArticleFixture = structuredClone(fixture);
noArticleFixture.weapons[0].weaponName = "Black Moon Greatsword";
noArticleFixture.weapons[0].name = "Black Moon Greatsword";
delete noArticleFixture.weapons[0].url;
assert.equal(
  decodeRegulationData(noArticleFixture, { statusAdditionalCalcCorrectGraphId: 1007 })[0].url,
  "https://err.fandom.com/wiki/Black_Moon_Greatsword",
);
console.log(
  "PASS: direct Reforged article routing, affinity variants, no search redirects, and unmapped article handling.",
);

// Verify new article links even when old explicit URLs are present.
assert.equal(
  wiki(
    "Black Moon Greatsword",
    "Heavy Black Moon Greatsword",
    1,
    "https://err.fandom.com/wiki/Special:Search?query=old",
  ),
  "https://err.fandom.com/wiki/Black_Moon_Greatsword",
);
assert.equal(
  wiki(
    "Asimi's Brand",
    "Heavy Asimi's Brand",
    1,
    "https://err.fandom.com/wiki/Special:Search?query=old",
  ),
  "https://err.fandom.com/wiki/Asimi%27s_Brand",
);
assert.equal(
  wiki(
    "Edge of Order",
    "Heavy Edge of Order",
    1,
    "https://err.fandom.com/wiki/Special:Search?query=old",
  ),
  "https://err.fandom.com/wiki/Edge_of_Order",
);
assert.equal(
  wiki(
    "Fire Knight's Longsword",
    "Heavy Fire Knight's Longsword",
    1,
    "https://err.fandom.com/wiki/Special:Search?query=old",
  ),
  "https://err.fandom.com/wiki/Fire_Knight%27s_Longsword",
);
assert.equal(
  wiki(
    "Nox Ritual Dagger",
    "Heavy Nox Ritual Dagger",
    1,
    "https://err.fandom.com/wiki/Special:Search?query=old",
  ),
  "https://err.fandom.com/wiki/Nox_Ritual_Dagger",
);
assert.equal(
  wiki(
    "Stoneshield Claws",
    "Heavy Stoneshield Claws",
    1,
    "https://err.fandom.com/wiki/Special:Search?query=old",
  ),
  "https://err.fandom.com/wiki/Stoneshield_Claws",
);
console.log("PASS: six maintainer-supplied direct wiki articles and affinity routing.");

// Whole-weapon priority and joint budget guidance: all candidate evaluations use
// the real core calculator, not a sum of independent stat-cap estimates.
const joint = load("src/calculator/jointInvestment.ts");
assert.equal(inv.normalizeInvestment({ priority: "bad" }).priority, "equal");
assert.equal(inv.normalizeInvestment({ priority: "spell" }).priority, "spell");
assert.equal(joint.availablePriority("spell", true, false), "equal");
assert.equal(joint.availablePriority("ar", false, true), "equal");
assert.equal(joint.availablePriority("spell", true, true), "spell");
const phys = calc.AttackPowerType.PHYSICAL;
const flatLinear = Array.from({ length: 150 }, (_, i) => i * 0.02);
const hybridWeapon = {
  ...caster,
  incantationTool: false,
  requirements: {},
  attack: [{ [phys]: 100 }],
  attributeScaling: [{ str: 1, int: 1 }],
  attackElementCorrect: { [phys]: { str: true }, [magic]: { int: true } },
  calcCorrectGraphs: { ...caster.calcCorrectGraphs, [phys]: flatLinear, [magic]: flatLinear },
};
const hybridOpts = { ...spellOptions, weapon: hybridWeapon, remainingAttributePoints: 0 };
const arPriority = calc.default({ ...hybridOpts, investmentPriority: "ar" });
const spellPriority = calc.default({ ...hybridOpts, investmentPriority: "spell" });
const equalPriority = calc.default(hybridOpts);
assert.deepEqual(arPriority.attackPower, spellPriority.attackPower);
assert.deepEqual(arPriority.spellScaling, equalPriority.spellScaling);
assert.equal(arPriority.getScalingEfficiency(undefined, "str").stage, "efficient");
assert.equal(spellPriority.getScalingEfficiency(undefined, "int").stage, "efficient");
assert.match(
  arPriority.getScalingEfficiency(undefined, "str").title,
  /Best overall plan found:\nSTR 20 → 2[1-5]/,
);
assert.match(
  spellPriority.getSpellScalingEfficiency(magic).title,
  /Best overall plan found:[\s\S]*INT 20 → 2[1-5]/,
);
assert.match(equalPriority.getScalingEfficiency(undefined, "int").title, /Equal priority/);
assert.equal(arPriority.getScalingEfficiency(undefined, "str").stage, "efficient");
assert.match(arPriority.getScalingEfficiency().title, /0 new point\(s\)/);
assert.deepEqual(joint.objectiveAvailability(hybridWeapon, equalPriority), {
  ar: true,
  spell: true,
});
const onlySpell = { ...hybridWeapon, attack: [{}] };
const onlyAR = { ...hybridWeapon, sorceryTool: false };
assert.deepEqual(
  joint.objectiveAvailability(onlySpell, calc.default({ ...hybridOpts, weapon: onlySpell })),
  { ar: false, spell: true },
);
assert.deepEqual(
  joint.objectiveAvailability(onlyAR, calc.default({ ...hybridOpts, weapon: onlyAR })),
  { ar: true, spell: false },
);
assert.match(
  calc
    .default({ ...hybridOpts, weapon: onlySpell, investmentPriority: "ar" })
    .getSpellScalingEfficiency(magic).title,
  /^Spell scaling priority/,
);
assert.match(
  calc
    .default({ ...hybridOpts, weapon: onlyAR, investmentPriority: "spell" })
    .getScalingEfficiency().title,
  /^AR priority/,
);
const over = calc.default({ ...hybridOpts, investmentOverBudget: true });
assert.equal(over.getScalingEfficiency(undefined, "str").stage, "capped");
assert.match(over.getScalingEfficiency(undefined, "str").title, /exceeds budget/);
const pairWeapon = {
  ...hybridWeapon,
  sorceryTool: false,
  requirements: { str: 21, int: 21 },
  attributeScaling: [{ str: 1, int: 1 }],
  attackElementCorrect: { [phys]: { str: true, int: true } },
};
const pairedBase = { ...calc.minimumAttributes, str: 20, int: 20 };
const pairResult = calc.default({
  ...hybridOpts,
  weapon: pairWeapon,
  attributes: pairedBase,
  remainingAttributePoints: 2,
});
assert.match(
  pairResult.getScalingEfficiency(undefined, "str").title,
  /STR 20 → 21, INT 20 → 2[1-5]/,
);
assert.match(pairResult.getScalingEfficiency(undefined, "int").title, /2 new point\(s\)/);
// An entered 99 is already the total; runes cannot maintain a 99 requirement after a transfer.
const runeInvested = { ...calc.minimumAttributes, str: 99 };
const runeBonuses = { ...Object.fromEntries(calc.allAttributes.map((a) => [a, 0])), str: 4 };
const runeWeapon = {
  ...hybridWeapon,
  sorceryTool: false,
  requirements: { str: 99 },
  attributeScaling: [{ dex: 1 }],
  attackElementCorrect: { [phys]: { dex: true } },
};
const runeResult = calc.default({
  ...hybridOpts,
  weapon: runeWeapon,
  attributes: runeInvested,
  investedAttributes: runeInvested,
  runeBonuses,
  remainingAttributePoints: 0,
});
assert.equal(runeResult.getScalingEfficiency(undefined, "dex").stage, "capped");
assert.doesNotMatch(runeResult.getScalingEfficiency(undefined, "dex").title, /STR 99 →/);
const jointCore = calc.default({
  ...hybridOpts,
  investmentPriority: "spell",
  skipScalingEfficiency: true,
});
const jointHydrated = calc.attachWeaponAnalysis(
  { ...hybridOpts, investmentPriority: "spell" },
  structuredClone(jointCore),
);
assert.deepEqual(
  jointHydrated.getSpellScalingEfficiency(magic),
  spellPriority.getSpellScalingEfficiency(magic),
);
assert.deepEqual(
  jointHydrated.getScalingEfficiency(undefined, "int"),
  spellPriority.getScalingEfficiency(undefined, "int"),
);
console.log(
  "PASS: joint allocations, priority selection, zero-budget transfers, combined requirements, rune caps, over-budget handling and hydration.",
);
// Runes are a hypothetical forecast, never a modifier of ordinary weapon results.
const forecastRunes = { str: 4, dex: 0, int: 3, fai: 0, arc: 0 };
const forecastOpts = { ...hybridOpts, runeBonuses: forecastRunes };
const forecast = calc.default(forecastOpts);
const noForecast = calc.default(hybridOpts);
assert.deepEqual(plain(forecast), plain(noForecast));
for (const a of calc.allAttributes)
  assert.deepEqual(forecast.getNextPointARGain(a), noForecast.getNextPointARGain(a));
assert.deepEqual(
  plain(forecast.evaluateWeaponScenario({ int: 40 }, 0, true)),
  plain(noForecast.evaluateWeaponScenario({ int: 40 }, 0, true)),
);
const forecastScenario = {
  ...investmentScenario,
  attributes: hybridOpts.attributes,
  investedAttributes: hybridOpts.attributes,
  remainingAttributePoints: 0,
  runeBonuses: forecastRunes,
};
const forecastBatchOptions = batch.attackOptions(hybridWeapon, forecastScenario);
const forecastBatch = calc.default(forecastBatchOptions);
const forecastCore = batch.calculateCoreAttack(hybridWeapon, forecastScenario);
assert.deepEqual(
  forecastCore,
  batch.calculateCoreAttack(hybridWeapon, { ...forecastScenario, runeBonuses: undefined }),
);
const forecastHydrated = calc.attachWeaponAnalysis(
  forecastBatchOptions,
  structuredClone(forecastCore),
);
assert.deepEqual(
  forecastHydrated.getScalingEfficiency(undefined, "str"),
  forecastBatch.getScalingEfficiency(undefined, "str"),
);
assert.deepEqual(
  forecastHydrated.getSpellScalingEfficiency(magic),
  forecastBatch.getSpellScalingEfficiency(magic),
);
// Forecasts use the entered total and protect only base + rune, not the entire entered stat.
const expected = joint.makeJointInvestment({
  weapon: hybridWeapon,
  invested: hybridOpts.attributes,
  runeBonuses: forecastRunes,
  remaining: 0,
  priority: "equal",
  current: noForecast,
  evaluate: (attributes) =>
    calc.default({ ...hybridOpts, attributes, skipScalingEfficiency: true }),
});
assert(
  forecast
    .getScalingEfficiency(undefined, "str")
    .title.includes(expected("ar", undefined, "str").title),
);
assert(forecast.getSpellScalingEfficiency(magic).title.includes(expected("spell", magic).title));
assert.match(
  forecast.getSpellScalingEfficiency(magic).title,
  /entered stats already include rune bonuses/,
);
const freeForecast = calc.default({ ...forecastOpts, remainingAttributePoints: undefined });
const freeReference = calc.default({ ...hybridOpts, remainingAttributePoints: undefined });
assert.deepEqual(plain(freeForecast), plain(freeReference));
assert.equal(
  freeForecast.getScalingEfficiency(undefined, "str").stage,
  freeReference.getScalingEfficiency(undefined, "str").stage,
);
assert(
  freeForecast
    .getSpellScalingEfficiency(magic)
    .title.includes(freeReference.getSpellScalingEfficiency(magic).title),
);
const reqForecast = calc.default({
  ...forecastOpts,
  weapon: { ...hybridWeapon, requirements: { str: hybridOpts.attributes.str + 2 } },
});
assert(reqForecast.ineffectiveAttributes.includes("str"));
const onlyDex = {
  ...hybridWeapon,
  sorceryTool: false,
  requirements: {},
  attributeScaling: [{ dex: 1 }],
  attackElementCorrect: { [phys]: { dex: true } },
};
const intRunes = { str: 0, dex: 0, int: 4, fai: 0, arc: 0 };
const intInvestment = inv.normalizeInvestment({
  budget: 133,
  graftedRunesEnabled: true,
  graftedRunes: intRunes,
});
const screenshotStats = { str: 43, dex: 22, int: 11, fai: 45, arc: 49 };
assert.equal(inv.spentAttributePoints(screenshotStats, intInvestment), 129);
assert.equal(inv.availableAttributePoints(screenshotStats, intInvestment), 4);
assert.equal(
  inv.maxInvestedAttribute(
    { ...calc.minimumAttributes, int: 10 },
    { ...intInvestment, budget: 0 },
    "int",
  ),
  11,
);
const floorStats = { ...calc.minimumAttributes, int: 11 };
const floorOpts = {
  ...hybridOpts,
  weapon: onlyDex,
  attributes: floorStats,
  runeBonuses: intRunes,
  remainingAttributePoints: 0,
};
const floorResult = calc.default(floorOpts);
assert.equal(floorResult.getScalingEfficiency(undefined, "dex").stage, "capped");
assert.match(
  floorResult.getScalingEfficiency(undefined, "dex").title,
  /INT minimum 11 \(entered 11\)/,
);
const transferable = calc.default({ ...floorOpts, attributes: { ...floorStats, int: 13 } });
assert.equal(transferable.getScalingEfficiency(undefined, "dex").stage, "efficient");
assert.match(transferable.getScalingEfficiency(undefined, "dex").title, /INT 13 → 11/);
assert.doesNotMatch(
  transferable.getScalingEfficiency(undefined, "dex").title,
  /INT 13 → (?:7|8|9|10)\b/,
);
const invalidFloor = calc.default({
  ...floorOpts,
  attributes: { ...floorStats, int: 10 },
  remainingAttributePoints: 5,
});
assert.equal(invalidFloor.getScalingEfficiency(undefined, "dex").stage, "capped");
assert.match(
  invalidFloor.getScalingEfficiency(undefined, "dex").title,
  /below rune-adjusted minimum/,
);
console.log(
  "PASS: rune-inclusive totals, protected donor floors, paid-point budget, unchanged core and spell values, cap and worker hydration.",
);

// Class-specific floors compose with runes and survive the share/storage sanitizer.
const classData = load("src/calculator/startingClasses.ts");
assert.equal(classData.startingClasses.length, 16);
for (const c of classData.startingClasses) {
  // Wretch is RL10 with 80 starting stat points, per maintainer correction.
  assert.equal(c.level, 10, c.id);
  assert.equal(
    c.vigor + c.mind + c.endurance + Object.values(c.attributes).reduce((a, b) => a + b, 0),
    c.id === "wretch" ? 80 : 79 + c.level,
    c.id,
  );
  const config = inv.normalizeInvestment({ startingClass: c.id, budget: 0 });
  assert.deepEqual(inv.investmentMinimums(config), c.attributes);
  assert.equal(inv.spentAttributePoints(c.attributes, config), 0);
  assert.deepEqual(
    settings.normalizeAppPatch({ attributeInvestment: config }, ["reforged"], new Set([0]))
      .attributeInvestment,
    config,
  );
}
assert.equal(inv.normalizeInvestment({ startingClass: "invalid" }).startingClass, "unrestricted");
assert.equal(inv.normalizeInvestment({}).startingClass, "unrestricted");
const heroClass = inv.normalizeInvestment({
  startingClass: "hero",
  budget: 0,
  graftedRunesEnabled: true,
  graftedRunes: intRunes,
});
const heroFloors = inv.investmentMinimums(heroClass);
assert.deepEqual(heroFloors, { str: 16, dex: 10, int: 11, fai: 9, arc: 10 });
assert.equal(inv.spentAttributePoints(heroFloors, heroClass), 0);
assert.equal(inv.spentAttributePoints({ ...heroFloors, int: 13 }, heroClass), 2);
assert.equal(inv.maxInvestedAttribute({ ...heroFloors, int: 10 }, heroClass, "int"), 11);
const classOpts = {
  ...floorOpts,
  attributes: heroFloors,
  startingMinimums: classData.startingClassMinimums("hero"),
};
const classResult = calc.default(classOpts);
assert.equal(classResult.getScalingEfficiency(undefined, "dex").stage, "capped");
assert.match(classResult.getScalingEfficiency(undefined, "dex").title, /STR minimum 16/);
assert.deepEqual(
  plain(classResult),
  plain(calc.default({ ...classOpts, startingMinimums: undefined })),
);
const classTransfer = calc.default({ ...classOpts, attributes: { ...heroFloors, int: 13 } });
assert.equal(classTransfer.getScalingEfficiency(undefined, "dex").stage, "efficient");
assert.match(classTransfer.getScalingEfficiency(undefined, "dex").title, /INT 13 → 11/);
assert.doesNotMatch(
  classTransfer.getScalingEfficiency(undefined, "dex").title,
  /INT 13 → (?:7|8|9|10)\b/,
);
const classInvalid = calc.default({ ...classOpts, attributes: { ...heroFloors, str: 15 } });
assert.match(
  classInvalid.getScalingEfficiency(undefined, "dex").title,
  /below class\/rune-adjusted minimum/,
);
const classScenario = {
  ...investmentScenario,
  attributes: heroFloors,
  investedAttributes: heroFloors,
  startingMinimums: classData.startingClassMinimums("hero"),
  runeBonuses: intRunes,
  remainingAttributePoints: 0,
};
const classBatchOpts = batch.attackOptions(onlyDex, classScenario);
assert.deepEqual(classBatchOpts.startingMinimums, classScenario.startingMinimums);
const classSync = calc.default(classBatchOpts);
const classHydrated = calc.attachWeaponAnalysis(
  classBatchOpts,
  structuredClone(batch.calculateCoreAttack(onlyDex, classScenario)),
);
assert.deepEqual(plain(classSync), plain(classHydrated));
assert.deepEqual(
  classSync.getScalingEfficiency(undefined, "dex"),
  classHydrated.getScalingEfficiency(undefined, "dex"),
);
console.log(
  "PASS: 16 starting classes, class and rune floors, paid budget, share/storage validation, legal transfers and hydration.",
);

// Verify the new full-budget optimizer against an independent brute-force oracle.
{
  const opt = load("src/calculator/attributeOptimizer.ts");
  const runes = { str: 4, dex: 4, int: 4, fai: 4, arc: 4 };
  const investment = inv.normalizeInvestment({
    startingClass: "hero",
    budget: 8,
    graftedRunesEnabled: true,
    graftedRunes: runes,
  });
  const floors = inv.investmentMinimums(investment);
  const current = { ...floors, str: floors.str + 3, int: floors.int + 3, arc: floors.arc + 2 };
  const scenario = {
    ...classScenario,
    attributes: current,
    regularUpgradeLevel: 0,
    specialUpgradeLevel: 0,
    twoHanding: false,
    disableTwoHandingAttackPowerBonus: true,
  };
  const holy = calc.AttackPowerType.HOLY;
  const dual = {
    ...hybridWeapon,
    incantationTool: true,
    attributeScaling: [{ str: 1, int: 1, fai: 1 }],
    attackElementCorrect: { ...hybridWeapon.attackElementCorrect, [holy]: { fai: true } },
    calcCorrectGraphs: { ...hybridWeapon.calcCorrectGraphs, [holy]: flatLinear },
  };
  // An actual clamp can switch regimes: two negative influence terms at low stats.
  const nonlinear = {
    ...dual,
    attributeScaling: [{ str: 1, int: 1, fai: 1 }],
    attackElementCorrect: { ...dual.attackElementCorrect, [phys]: { str: true, int: true } },
    attackElementInfluence: { [phys]: { str: 0.25, int: 0.25 } },
  };
  const get = (w, stats) =>
    calc.default({
      ...batch.attackOptions(w, scenario),
      attributes: stats,
      investedAttributes: stats,
      skipScalingEfficiency: true,
    });
  const rawAR = (r) => calc.allDamageTypes.reduce((n, t) => n + (r.attackPower[t] ?? 0), 0);
  const relative = (v, b) => (100 * (v - b)) / Math.max(1, Math.abs(b));
  function brute(w, config, locks, minimumLocks = {}) {
    const reference = get(w, current),
      ar = rawAR(reference) > 0,
      channels = [...(w.sorceryTool ? [magic] : []), ...(w.incantationTool ? [holy] : [])];
    const arOn = ar && (config.priority !== "spell" || !channels.length),
      spellOn = channels.length > 0 && (config.priority !== "ar" || !ar);
    const score = (r) =>
      ((arOn ? relative(rawAR(r), rawAR(reference)) : 0) +
        (spellOn
          ? channels.reduce(
              (n, t) => n + relative(r.spellScaling[t], reference.spellScaling[t]),
              0,
            ) / channels.length
          : 0)) /
      (Number(arOn) + Number(spellOn));
    let maximum = -Infinity;
    const attrs = { ...floors };
    function enumerate(i, left) {
      if (i === 5) {
        const r = get(w, attrs);
        if (!r.ineffectiveAttributes.length) maximum = Math.max(maximum, score(r));
        return;
      }
      const a = calc.allAttributes[i];
      for (let k = 0; k <= left; k++) {
        attrs[a] = floors[a] + k;
        if (
          attrs[a] > 99 ||
          attrs[a] < (minimumLocks[a] ?? 0) ||
          (locks.includes(a) && attrs[a] !== current[a])
        )
          continue;
        enumerate(i + 1, left - k);
      }
    }
    enumerate(0, config.budget);
    return maximum;
  }
  for (const w of [hybridWeapon, dual, nonlinear, onlySpell, onlyAR])
    for (const priority of ["equal", "ar", "spell"])
      for (const locked of [[], ["int"]]) {
        const config = { ...investment, priority };
        const result = opt.optimizeAttributes({ weapon: w, scenario, investment: config, locked });
        assert(
          Math.abs(result.objectiveGain - brute(w, config, locked)) < 1e-7,
          `${w.name}/${priority}/${locked}`,
        );
        assert(opt.validOptimizerAllocation(result.stats, config));
        assert.equal(result.minimums.dex, floors.dex);
        assert(locked.every((a) => result.stats[a] === current[a]));
        assert.equal(
          result.method,
          w === nonlinear && priority !== "spell" ? "exhaustive search" : "dynamic programming",
        );
        assert(!get(w, result.stats).ineffectiveAttributes.length);
        assert.deepEqual(result.optimal, opt.optimizerMetrics(w, get(w, result.stats)));
        assert(result.efficiency <= 100 + 1e-8);
      }
  const arResult = opt.optimizeAttributes({
    weapon: hybridWeapon,
    scenario,
    investment: { ...investment, priority: "ar" },
    locked: [],
  });
  const spellResult = opt.optimizeAttributes({
    weapon: hybridWeapon,
    scenario,
    investment: { ...investment, priority: "spell" },
    locked: [],
  });
  assert(arResult.stats.str > spellResult.stats.str);
  assert(spellResult.stats.int > arResult.stats.int);
  const eq = opt.makeOptimizerObjective(hybridWeapon, get(hybridWeapon, current), "equal");
  assert(
    Math.abs(
      eq.score({ ...eq.current, ar: eq.current.ar * 1.1, sorcery: eq.current.sorcery * 1.2 }) - 15,
    ) < 1e-8,
  );
  const dualEq = opt.makeOptimizerObjective(dual, get(dual, current), "equal");
  assert(
    Math.abs(
      dualEq.score({
        ...dualEq.current,
        ar: dualEq.current.ar * 1.1,
        sorcery: dualEq.current.sorcery * 1.2,
        incantation: dualEq.current.incantation * 1.4,
      }) - 20,
    ) < 1e-8,
  );
  const requireWeapon = { ...hybridWeapon, requirements: { str: 34, int: 13 } };
  assert.throws(
    () => opt.optimizeAttributes({ weapon: requireWeapon, scenario, investment, locked: ["str"] }),
    /Cannot meet STR/,
  );
  const needTwoHands = opt.optimizeAttributes({
    weapon: requireWeapon,
    scenario: { ...scenario, twoHanding: true },
    investment,
    locked: [],
  });
  assert.equal(needTwoHands.minimums.str, 23);
  assert(needTwoHands.stats.int >= 13);
  assert.throws(
    () => opt.optimizeAttributes({ weapon: requireWeapon, scenario, investment, locked: [] }),
    /Not enough paid points/,
  );
  assert.throws(
    () =>
      opt.optimizeAttributes({
        weapon: hybridWeapon,
        scenario,
        investment: { ...investment, budget: null },
        locked: [],
      }),
    /Enable/,
  );
  assert.throws(
    () =>
      opt.optimizeAttributes({
        weapon: hybridWeapon,
        scenario,
        investment: { ...investment, budget: 0 },
        locked: [],
      }),
    /over-budget/,
  );
  assert.throws(
    () =>
      opt.optimizeAttributes({
        weapon: hybridWeapon,
        scenario: { ...scenario, attributes: { ...current, int: 7 } },
        investment,
        locked: [],
      }),
    /minimums/,
  );
  const capped = { str: 99, dex: 99, int: 99, fai: 99, arc: 99 };
  const cappedBudget = inv.spentAttributePoints(capped, investment);
  const allLocked = opt.optimizeAttributes({
    weapon: hybridWeapon,
    scenario: { ...scenario, attributes: capped },
    investment: { ...investment, budget: cappedBudget },
    locked: [...calc.allAttributes],
  });
  assert.deepEqual(allLocked.stats, capped);
  assert.equal(allLocked.objectiveGain, 0);
  console.log(
    "PASS: exact budget optimizer versus brute-force oracle, three percentage priorities, dual casting, nonlinear influence, class/rune floors, locks, requirements, invalid budgets and stat caps.",
  );
  // Custom minimums are lower bounds, not exact locks. A formerly feasible
  // current allocation may violate a newly imposed floor.
  const minimumLocks = { int: current.int + 1 };
  for (const w of [hybridWeapon, dual, nonlinear])
    for (const priority of ["equal", "ar", "spell"]) {
      const config = { ...investment, priority };
      const result = opt.optimizeAttributes({
        weapon: w,
        scenario,
        investment: config,
        locked: [],
        minimumLocks,
      });
      assert(result.stats.int >= minimumLocks.int);
      assert.equal(result.minimums.int, minimumLocks.int);
      assert.equal(result.efficiency, undefined);
      assert(Math.abs(result.objectiveGain - brute(w, config, [], minimumLocks)) < 1e-7);
      const ref = opt.makeOptimizerObjective(w, get(w, current), priority);
      for (const stats of result.alternatives) {
        assert(opt.validOptimizerAllocation(stats, config));
        assert(stats.int >= minimumLocks.int);
        assert(
          Math.abs(ref.score(opt.optimizerMetrics(w, get(w, stats))) - result.objectiveGain) <=
            1e-7,
        );
      }
    }
  assert.throws(
    () =>
      opt.optimizeAttributes({
        weapon: hybridWeapon,
        scenario,
        investment,
        locked: ["int"],
        minimumLocks,
      }),
    /exact lock/,
  );
  assert.throws(
    () =>
      opt.optimizeAttributes({
        weapon: hybridWeapon,
        scenario,
        investment,
        locked: [],
        minimumLocks: { int: 99 },
      }),
    /Not enough/,
  );
  assert.throws(
    () =>
      opt.optimizeAttributes({
        weapon: hybridWeapon,
        scenario,
        investment,
        locked: [],
        minimumLocks: { int: 3.5 },
      }),
    /Invalid minimum/,
  );
  const canIncrease = opt.optimizeAttributes({
    weapon: hybridWeapon,
    scenario,
    investment: { ...investment, priority: "ar" },
    locked: [],
    minimumLocks: { str: floors.str + 1 },
  });
  assert(canIncrease.stats.str > floors.str + 1);
  // Flat objective with many ties: verify all returned plans, including
  // nonlinear paths and budget/lock legality. Never promise all ties.
  const neutral = {
    ...onlyAR,
    requirements: {},
    attributeScaling: [{}],
    attackElementCorrect: { [phys]: {} },
    attackElementInfluence: undefined,
  };
  for (const w of [neutral, { ...neutral, attackElementInfluence: { [phys]: { str: 0.5 } } }]) {
    const config = { ...investment, priority: "ar" };
    const result = opt.optimizeAttributes({
      weapon: w,
      scenario,
      investment: config,
      locked: ["int"],
    });
    assert.deepEqual(result.stats, { ...floors, int: current.int });
    assert.equal(result.alternatives.length, 0); // no equal-cost distinct flat allocation
    const keys = new Set([JSON.stringify(result.stats)]);
    for (const stats of result.alternatives) {
      assert(!keys.has(JSON.stringify(stats)));
      keys.add(JSON.stringify(stats));
      assert.equal(stats.int, current.int);
      assert(opt.validOptimizerAllocation(stats, config));
      assert(Math.abs(rawAR(get(w, stats)) - rawAR(get(w, result.stats))) < 1e-7);
    }
  }
  // The comparison uses exactly the ordinary weapon engine and the table's
  // existing effective-stat conventions, including real status buildup.
  const comparisonWeapon = weapons[10];
  for (const stats of [current, arResult.stats, spellResult.stats]) {
    const result = get(comparisonWeapon, stats),
      row = [comparisonWeapon, result];
    const m = opt.optimizerTradeoffs(comparisonWeapon, scenario, stats);
    assert.equal(m.ar, insights.totalAR(result));
    assert.equal(m.poise, insights.effectivePoise(row));
    assert.equal(m.critical, insights.effectiveCrit(row));
    assert.equal(m.stamina, insights.effectiveStamina(row) * 100);
    for (const status of m.statuses)
      assert.equal(status.value, result.attackPower[status.type] ?? 0);
  }
  const undo = load("src/calculator/optimizerUndo.ts");
  const history = undo.makeOptimizationUndo(current, arResult.stats);
  assert(history);
  assert(undo.canUndoAllocation(history, arResult.stats, investment));
  assert(!undo.canUndoAllocation(history, current, investment));
  assert(!undo.canUndoAllocation(history, arResult.stats, { ...investment, budget: 0 }));
  assert.equal(undo.makeOptimizationUndo(current, current), undefined);
  assert.deepEqual(history.before, current);
  assert.notEqual(history.before, current);
  assert.deepEqual(
    settings.normalizeReforgedAppPatch({ optimizationUndo: history }, new Set([0])),
    {},
  );
  console.log(
    "PASS: minimum locks versus brute-force, tied alternatives, exact-lock conflicts, comparison metrics and undo guards.",
  );
}
// Verify the standalone worker's serializable message contract in a Node harness.
{
  const messages = [];
  global.self = {
    postMessage: (message) => messages.push(structuredClone(message)),
    onmessage: null,
  };
  try {
    load("src/app/weaponTable/attributeOptimizer.worker.ts");
    const investment = inv.normalizeInvestment({
      startingClass: "hero",
      budget: 2,
      graftedRunesEnabled: true,
      graftedRunes: intRunes,
    });
    const request = {
      weapon: onlyDex,
      scenario: {
        ...classScenario,
        attributes: { ...heroFloors, int: 13 },
        regularUpgradeLevel: 0,
        specialUpgradeLevel: 0,
      },
      investment,
      locked: [],
    };
    self.onmessage({ data: structuredClone(request) });
    assert.equal(messages.at(-1).kind, "result");
    assert.equal(messages.at(-1).result.stats.dex, 12);
    assert.equal(messages.at(-1).result.stats.int, 11);
    self.onmessage({ data: { ...request, investment: { ...investment, budget: 0 } } });
    assert.equal(messages.at(-1).kind, "error");
  } finally {
    delete global.self;
  }
  console.log(
    "PASS: optimizer worker message contract and error response (Node harness, not browser integration).",
  );
}

// Starting class comparison must use one fixed reference, not the candidate
// class's own baseline. Compare all classes against independent enumeration.
{
  const opt = load("src/calculator/attributeOptimizer.ts");
  const investment = inv.normalizeInvestment({
    startingClass: "hero",
    budget: 3,
    graftedRunesEnabled: true,
    graftedRunes: { str: 4, dex: 4, int: 4, fai: 4, arc: 4 },
  });
  const current = { ...inv.investmentMinimums(investment), str: 23 };
  const scenario = {
    ...classScenario,
    attributes: current,
    regularUpgradeLevel: 0,
    specialUpgradeLevel: 0,
    twoHanding: false,
    disableTwoHandingAttackPowerBonus: true,
  };
  const get = (w, stats) =>
    calc.default({
      ...batch.attackOptions(w, scenario),
      attributes: stats,
      investedAttributes: stats,
      skipScalingEfficiency: true,
    });
  const holy = calc.AttackPowerType.HOLY;
  const dual = {
    ...hybridWeapon,
    incantationTool: true,
    attributeScaling: [{ str: 1, int: 1, fai: 1 }],
    attackElementCorrect: { ...hybridWeapon.attackElementCorrect, [holy]: { fai: true } },
    calcCorrectGraphs: { ...hybridWeapon.calcCorrectGraphs, [holy]: flatLinear },
  };
  const nonlinear = { ...dual, attackElementInfluence: { [phys]: { str: 0.25 } } };
  for (const weapon of [hybridWeapon, dual, nonlinear, onlyDex])
    for (const priority of ["equal", "ar", "spell"]) {
      const request = {
        weapon,
        scenario,
        investment: { ...investment, priority },
        locked: [],
        minimumLocks: { dex: 15 },
      };
      const original = structuredClone(request),
        progress = [];
      const rows = opt.compareStartingClasses(request, (p) => progress.push(p));
      assert.deepEqual(request, original);
      assert.equal(rows.length, 16);
      assert.equal(new Set(rows.map((r) => r.id)).size, 16);
      assert.equal(progress[0].completed, 0);
      assert.equal(progress.at(-1).completed, 15);
      const objective = opt.makeOptimizerObjective(weapon, get(weapon, current), priority);
      const scores = [];
      for (const row of rows) {
        const config = { ...investment, startingClass: row.id };
        const floors = inv.investmentMinimums(config);
        const stats = { ...floors };
        let max = -Infinity;
        const enumerate = (i, left) => {
          if (i === 5) {
            const r = get(weapon, stats);
            if (!r.ineffectiveAttributes.length && stats.dex >= 15)
              max = Math.max(max, objective.score(opt.optimizerMetrics(weapon, r)));
            return;
          }
          const a = calc.allAttributes[i];
          for (let k = 0; k <= left; k++) {
            stats[a] = floors[a] + k;
            enumerate(i + 1, left - k);
          }
        };
        enumerate(0, 3);
        if (!Number.isFinite(max)) {
          assert(!row.result);
          assert(row.reason);
          continue;
        }
        assert(row.result, row.id);
        assert(Math.abs(row.result.objectiveGain - max) < 1e-7, `${row.id}/${priority}`);
        assert(inv.validOptimizerAllocation(row.result.stats, config));
        assert.deepEqual(row.result.current, objective.current);
        scores.push(max);
      }
      const best = Math.max(...scores);
      assert(rows[0].best);
      for (const row of rows)
        assert.equal(row.best, !!row.result && Math.abs(row.result.objectiveGain - best) <= 1e-7);
    }
  const locked = opt.compareStartingClasses({
    weapon: onlyDex,
    scenario,
    investment,
    locked: ["int"],
  });
  assert(locked.find((r) => r.id === "astrologer").reason);
  assert(locked.find((r) => r.id === "hero").result);
  const tied = opt.compareStartingClasses({
    weapon: { ...onlyDex, attributeScaling: [{}], attackElementCorrect: { [phys]: {} } },
    scenario,
    investment,
    locked: [],
  });
  assert.equal(tied.filter((r) => r.best).length, 16);
  assert.throws(
    () =>
      opt.compareStartingClasses({
        weapon: onlyDex,
        scenario,
        investment: { ...investment, budget: 0 },
        locked: [],
      }),
    /correct/,
  );
  const messages = [];
  global.self = { postMessage: (m) => messages.push(structuredClone(m)), onmessage: null };
  try {
    load("src/app/weaponTable/classComparison.worker.ts");
    self.onmessage({ data: { weapon: onlyDex, scenario, investment, locked: [] } });
    assert.equal(messages.at(-1).kind, "result");
    assert.equal(messages.at(-1).rows.length, 16);
  } finally {
    delete global.self;
  }
  console.log(
    "PASS: all-class comparison versus brute-force, shared percentage baseline, three priorities, nonlinear/dual casting, ties, infeasible locks, immutable settings and worker contract.",
  );
}

// Rune Level budgets reserve non-offensive points independently per class.
{
  const opt = load("src/calculator/attributeOptimizer.ts");
  const levelBudget = { level: 150, vigor: 60, mind: 15, endurance: 30 };
  const config = inv.normalizeInvestment({
    startingClass: "hero",
    budget: 999,
    levelBudget,
    graftedRunesEnabled: true,
    graftedRunes: { str: 4, dex: 4, int: 4, fai: 4, arc: 4 },
  });
  assert.equal(config.budget, 72); // 140 earned - (45+6+17)
  assert.equal(inv.levelBudgetDetails(config).reserved, 68);
  assert.equal(inv.normalizeInvestment({ ...config, startingClass: "astrologer" }).budget, 71); // 49+0+20
  assert.equal(inv.normalizeInvestment({ ...config, graftedRunesEnabled: false }).budget, 72);
  assert.deepEqual(inv.normalizeInvestment(config), config);
  assert.deepEqual(
    settings.normalizeAppPatch({ attributeInvestment: config }, ["reforged"], new Set([0]))
      .attributeInvestment,
    config,
  );
  assert.equal(
    inv.normalizeInvestment({ ...config, levelBudget: { ...levelBudget, level: 10 } }).budget,
    null,
  );
  const capped = inv.normalizeInvestment({
    ...config,
    levelBudget: { level: 722, vigor: 0, mind: 0, endurance: 0 },
  });
  assert.equal(capped.budget, 423); // 495 - Hero 52 - 20 rune points
  assert.equal(
    inv.normalizeInvestment({ ...config, levelBudget: undefined, budget: 98 }).budget,
    98,
  );
  assert.equal(
    inv.normalizeInvestment({
      ...config,
      startingClass: "wretch",
      levelBudget: { level: 10, vigor: 10, mind: 10, endurance: 10 },
    }).budget,
    0,
  );
  const small = inv.normalizeInvestment({
    ...config,
    levelBudget: { level: 14, vigor: 15, mind: 9, endurance: 13 },
  });
  const scenario = {
    ...classScenario,
    attributes: inv.investmentMinimums(small),
    regularUpgradeLevel: 0,
    specialUpgradeLevel: 0,
    twoHanding: false,
  };
  const rows = opt.compareStartingClasses({
    weapon: onlyDex,
    scenario,
    investment: small,
    locked: [],
  });
  assert.equal(rows.length, 16);
  assert.equal(rows.find((r) => r.id === "hero").result.budget, 4);
  assert(rows.find((r) => r.id === "astrologer").reason);
  for (const r of rows) {
    const c = inv.normalizeInvestment({ ...small, startingClass: r.id });
    if (r.result) {
      assert.equal(r.result.budget, c.budget);
      assert(inv.validOptimizerAllocation(r.result.stats, c));
    } else if (c.budget === null) assert.match(r.reason, /non-offensive/);
  }
  assert(rows.some((r) => r.best));
  const impossible = inv.normalizeInvestment({
    ...small,
    levelBudget: { level: 10, vigor: 99, mind: 99, endurance: 99 },
  });
  assert(
    opt
      .compareStartingClasses({ weapon: onlyDex, scenario, investment: impossible, locked: [] })
      .every((r) => !r.result && !r.best),
  );
  console.log(
    "PASS: automatic Rune Level budgets, non-offensive targets, class-specific budgets, rune protection, caps, invalid targets, settings and manual fallback.",
  );
}

// Keep sibling optimizer jobs in separate React key namespaces so scenario
// changes cannot leave an obsolete job mounted through duplicate keys.
{
  const source = fs.readFileSync(
    path.join(root, "src/app/weaponTable/AttributeOptimizer.tsx"),
    "utf8",
  );
  assert.equal((source.match(/<OptimizerJob\b/g) || []).length, 1);
  assert.equal((source.match(/<StartingClassComparison\b/g) || []).length, 1);
  assert(compactSource(source).includes(compactSource('<OptimizerJob key={"optimizer:"+jobKey}')));
  assert(
    compactSource(source).includes(
      compactSource('<StartingClassComparison key={"class-comparison:"+jobKey}'),
    ),
  );
  console.log(
    "PASS: distinct React keys for optimizer and starting-class comparison (source guard).",
  );
}

// Shared builds: test independent exhaustive allocation, strict tiers, weak
// absolute gains, minimum-cost ties, requirement conflicts and worker messages.
{
  const multi = load("src/calculator/multiWeaponOptimizer.ts");
  const opt = load("src/calculator/attributeOptimizer.ts");
  const search = load("src/calculator/sharedBuildSearch.ts");
  const investment = inv.normalizeInvestment({ startingClass: "hero", budget: 6 });
  const floors = inv.investmentMinimums(investment);
  const scenario = {
    ...classScenario,
    attributes: floors,
    regularUpgradeLevel: 0,
    specialUpgradeLevel: 0,
    twoHanding: false,
    disableTwoHandingAttackPowerBonus: true,
  };
  const sword = (name, a, curve, requirements = {}) => ({
    ...hybridWeapon,
    name,
    weaponName: name,
    sorceryTool: false,
    incantationTool: false,
    requirements,
    attack: [{ [phys]: 100 }],
    attributeScaling: [{ [a]: 1 }],
    attackElementCorrect: { [phys]: { [a]: true } },
    calcCorrectGraphs: { ...hybridWeapon.calcCorrectGraphs, [phys]: curve },
    attackElementInfluence: undefined,
  });
  const a = sword("Test A", "str", flatLinear),
    b = sword("Test B", "dex", flatLinear);
  const capA = sword(
    "Cap A",
    "str",
    flatLinear.map((v, i) => (i <= floors.str + 2 ? v : flatLinear[floors.str + 2])),
  );
  const capB = sword(
    "Cap B",
    "dex",
    flatLinear.map((v, i) => (i <= floors.dex + 2 ? v : flatLinear[floors.dex + 2])),
  );
  const nonlinear = {
    ...a,
    attributeScaling: [{ str: 1, dex: 1 }],
    attackElementCorrect: { [phys]: { str: true, dex: true } },
    attackElementInfluence: { [phys]: { str: 0.25, dex: 0.25 } },
  };
  const get = (w, stats) =>
    calc.default({
      ...batch.attackOptions(w, scenario),
      attributes: stats,
      investedAttributes: stats,
      skipScalingEfficiency: true,
    });
  const request = (w1, w2, tier2 = 1, priority = "ar") => ({
    weapons: [
      { id: "a", weapon: w1, tier: 1 },
      { id: "b", weapon: w2, tier: tier2 },
    ],
    scenario,
    investment: { ...investment, priority },
    locked: [],
    minimumLocks: {},
  });
  function oracle(req) {
    const reference = { str: 99, dex: 99, int: 99, fai: 99, arc: 99 };
    // Independent channel selection and grouping for the exhaustive oracle.
    const channels = req.weapons.map(({ weapon }) => ({
      ar:
        ![57, 59, 61].includes(weapon.weaponType) &&
        calc.allDamageTypes.some((t) => (get(weapon, reference).baseAttackPower[t] ?? 0) > 0),
      spell: !!(weapon.sorceryTool || weapon.incantationTool),
    }));
    const requested = req.investment.priority;
    const mode =
      (requested === "ar" && !channels.some((c) => c.ar)) ||
      (requested === "spell" && !channels.some((c) => c.spell))
        ? "equal"
        : requested;
    const modes = channels.map((c) => (c.ar && c.spell ? mode : c.ar ? "ar" : "spell"));
    const baseline = req.weapons.map((w, i) =>
      opt.makeOptimizerObjective(w.weapon, get(w.weapon, reference), modes[i]),
    );
    const tiers = [...new Set(req.weapons.map((w) => w.tier))].sort((a, b) => a - b);
    const groups = tiers.flatMap((t) =>
      (mode === "equal" ? ["equal"] : [mode, mode === "ar" ? "spell" : "ar"])
        .map((channel) =>
          req.weapons.flatMap((w, i) =>
            w.tier === t && (mode === "equal" || modes[i] === channel) ? [i] : [],
          ),
        )
        .filter((g) => g.length),
    );
    let best,
      paid = Infinity;
    const stats = { ...floors };
    const visit = (i, left) => {
      if (i === 5) {
        if (
          req.locked.some((a) => stats[a] !== floors[a]) ||
          calc.allAttributes.some((a) => stats[a] < (req.minimumLocks[a] ?? 0))
        )
          return;
        const results = req.weapons.map((w) => get(w.weapon, stats));
        if (results.some((r) => r.ineffectiveAttributes.length)) return;
        const values = results.map((r, i) =>
          Math.max(0, 100 + baseline[i].score(opt.optimizerMetrics(req.weapons[i].weapon, r))),
        );
        const scores = groups.flatMap((g) => {
          const arr = g.map((i) => values[i]);
          return [
            Math.min(...arr),
            arr.some((v) => v === 0)
              ? 0
              : Math.pow(
                  arr.reduce((n, v) => n * v, 1),
                  1 / arr.length,
                ),
          ];
        });
        const used = investment.budget - left,
          cmp = best ? search.compareBuildScores(scores, best) : 1;
        if (cmp > 0 || (cmp === 0 && used < paid)) {
          best = scores;
          paid = used;
        }
        return;
      }
      const k = calc.allAttributes[i];
      for (let n = 0; n <= left; n++) {
        stats[k] = floors[k] + n;
        visit(i + 1, left - n);
      }
    };
    visit(0, investment.budget);
    return { best, paid, groups };
  }
  for (const [w1, w2] of [
    [a, b],
    [capA, capB],
    [nonlinear, b],
    [hybridWeapon, b],
  ])
    for (const tier of [1, 2])
      for (const priority of ["ar", "spell", "equal"]) {
        const req = request(w1, w2, tier, priority),
          expected = oracle(req),
          snapshot = structuredClone(req);
        const result = multi.optimizeMultiWeaponBuild(req);
        assert.deepEqual(req, snapshot);
        assert(inv.validOptimizerAllocation(result.stats, req.investment));
        assert.equal(
          search.compareBuildScores(
            result.tiers.flatMap((t) => [t.score, t.balance]),
            expected.best,
          ),
          0,
        );
        assert.equal(result.paidPoints, expected.paid);
        assert.equal(result.weapons.length, 2);
        const reapplied = multi.optimizeMultiWeaponBuild({
          ...req,
          scenario: { ...req.scenario, attributes: result.stats, investedAttributes: result.stats },
        });
        assert.deepEqual(reapplied.stats, result.stats);
        assert.equal(
          search.compareBuildScores(
            reapplied.tiers.flatMap((t) => [t.score, t.balance]),
            result.tiers.flatMap((t) => [t.score, t.balance]),
          ),
          0,
        );
        assert.equal(
          result.method,
          w1 === nonlinear
            ? "exhaustive search"
            : expected.groups.some((g) => g.length > 1)
            ? "bounded balance search"
            : "dynamic programming",
        );
      }
  // Dedicated catalysts have incidental AR, but only casting participates.
  const { WeaponType } = load("src/calculator/weaponTypes.ts");
  const seal = {
    ...b,
    name: "Test seal",
    weaponType: WeaponType.SACRED_SEAL,
    incantationTool: true,
    attack: [{ [phys]: 100 }],
    attributeScaling: [{ str: 1, dex: 1 }],
    attackElementCorrect: { [phys]: { str: true }, [holy]: { dex: true } },
    calcCorrectGraphs: {
      ...b.calcCorrectGraphs,
      [holy]: flatLinear.map((v) => Math.max(0, v - flatLinear[floors.dex])),
    },
  };
  const mixedSword = sword(
    "Mixed sword",
    "str",
    flatLinear.map((v) => Math.max(0, v - flatLinear[floors.str])),
  );
  const mixed = {};
  for (const priority of ["ar", "spell", "equal"]) {
    const req = request(mixedSword, seal, 1, priority),
      r = multi.optimizeMultiWeaponBuild(req),
      expected = oracle(req);
    assert.equal(
      search.compareBuildScores(
        r.tiers.flatMap((t) => [t.score, t.balance]),
        expected.best,
      ),
      0,
    );
    assert.equal(r.weapons[1].priority, "spell");
    assert.deepEqual(
      multi.optimizeMultiWeaponBuild({ ...req, scenario: { ...scenario, attributes: r.stats } })
        .stats,
      r.stats,
    );
    mixed[priority] = r;
  }
  assert.equal(mixed.ar.stats.str, floors.str + 6);
  assert.equal(mixed.spell.stats.dex, floors.dex + 6);
  assert(mixed.equal.stats.str > floors.str && mixed.equal.stats.dex > floors.dex);
  assert(mixed.ar.weapons[0].optimal.ar > mixed.equal.weapons[0].optimal.ar);
  assert(mixed.spell.weapons[1].optimal.incantation > mixed.equal.weapons[1].optimal.incantation);
  assert.deepEqual(
    mixed.ar.tiers.map((t) => t.channel),
    ["ar", "spell"],
  );
  assert.deepEqual(
    mixed.spell.tiers.map((t) => t.channel),
    ["spell", "ar"],
  );
  assert.deepEqual(
    mixed.equal.tiers.map((t) => t.channel),
    ["equal"],
  );
  assert.deepEqual(
    multi.buildPriorityAvailability([{ id: "s", weapon: seal, tier: 1 }], scenario),
    { ar: false, spell: true },
  );
  assert.equal(
    multi.optimizeMultiWeaponBuild(request(mixedSword, seal, 2, "spell")).stats.str,
    floors.str + 6,
  );
  for (const type of [WeaponType.GLINTSTONE_STAFF, WeaponType.DUAL_CATALYST]) {
    const tool = { ...seal, weaponType: type };
    assert.deepEqual(
      multi.buildPriorityAvailability([{ id: "s", weapon: tool, tier: 1 }], scenario),
      { ar: false, spell: true },
    );
  }
  console.log(
    "PASS: shared channel priority, dedicated casting, Equal balance, strict tiers and stable reapplication.",
  );
  // Published Frenzied Gracebound Cane Sword and Frenzied Flame Seal curves.
  // Same all-99 references and legal floors as the reported RL200 Guide build.
  const priorityPlan = load("src/calculator/sharedBuildPriority.ts");
  const balanceSearch = load("src/calculator/balancedBuildSearch.ts");
  const frCurve = (n, first) => {
    const stages = [
      [0, 0, first],
      [30, 0.775, -2.7],
      [50, 0.98, -2.6],
      [80, 0.99, -1],
      [99, 1, 1],
    ];
    for (let i = 1; i < stages.length; i++) {
      const [x, y, p] = stages[i - 1],
        [xx, yy] = stages[i];
      if (n <= xx) {
        const q = (n - x) / (xx - x);
        return y + (yy - y) * (p > 0 ? q ** p : 1 - (1 - q) ** -p);
      }
    }
    return 1;
  };
  const frRaw = ({ str, dex, int, fai }) => [
    69 * 0.6249999 * (1 + 0.625 * (frCurve(str, 1.5) + frCurve(dex, 1.5))) +
      69 *
        1.2499999 *
        (1 +
          0.625 * (frCurve(str, 1.5) + frCurve(dex, 1.5) + frCurve(int, 1.5) + frCurve(fai, 1.5))),
    100 *
      (1 +
        0.575 * (frCurve(str, 1.6) + frCurve(dex, 1.6) + frCurve(int, 1.6)) +
        1.175 * frCurve(fai, 1.6)),
  ];
  const frMin = { str: 15, dex: 15, int: 15, fai: 30, arc: 10 },
    frMax = { str: 99, dex: 99, int: 99, fai: 99, arc: 99 },
    frCurrent = { str: 41, dex: 42, int: 39, fai: 39, arc: 10 };
  const frRefs = frRaw(frMax),
    frEval = (stats) => frRaw(stats).map((v, i) => (100 * v) / frRefs[i]);
  for (const mode of ["ar", "spell", "equal"]) {
    const groups = priorityPlan
      .groupSharedObjectives(
        [
          { tier: 1, priority: "ar" },
          { tier: 1, priority: "spell" },
        ],
        mode,
      )
      .map((g) => g.indices);
    const opts = {
      minimums: frMin,
      maximums: frMax,
      current: frCurrent,
      extra: 86,
      additive: true,
      active: ["str", "dex", "int", "fai"],
      evaluate: frEval,
      groups,
    };
    const r = balanceSearch.searchBalancedBuild(opts);
    const oracle = balanceSearch.searchBalancedBuild({ ...opts, additive: false });
    assert.equal(search.compareBuildScores(r.scores, oracle.scores), 0);
    assert.deepEqual(
      balanceSearch.searchBalancedBuild({ ...opts, current: r.stats }).stats,
      r.stats,
    );
    const [ar, spell] = frRaw(r.stats);
    assert(Math.abs(ar - (mode === "ar" ? 385.8002135 : 384.8160704)) < 0.00001);
    assert(Math.abs(spell - (mode === "ar" ? 374.7008385 : 376.2781354)) < 0.00001);
  }
  console.log(
    "PASS: reported Frenzied sword/seal curves, all three modes and exhaustive allocation comparison.",
  );

  const balanced = multi.optimizeMultiWeaponBuild(request(capA, capB));
  assert.equal(balanced.stats.str, floors.str + 2);
  assert.equal(balanced.stats.dex, floors.dex + 2);
  assert.equal(balanced.paidPoints, 4);
  const ranked = multi.optimizeMultiWeaponBuild(request(a, b, 2));
  assert.equal(ranked.stats.str, floors.str + 6);
  assert.equal(ranked.stats.dex, floors.dex);
  const constrained = {
    ...request(a, { ...b, requirements: { dex: floors.dex + 2 } }, 2),
    minimumLocks: { int: floors.int + 1 },
  };
  const locked = multi.optimizeMultiWeaponBuild(constrained);
  assert(locked.stats.dex >= floors.dex + 2);
  assert(locked.stats.int >= floors.int + 1);
  assert.throws(
    () => multi.optimizeMultiWeaponBuild({ ...constrained, locked: ["dex"] }),
    /requirement/,
  );
  assert.throws(
    () => multi.optimizeMultiWeaponBuild({ ...request(a, b), minimumLocks: { int: 99 } }),
    /Not enough/,
  );
  assert.throws(
    () =>
      multi.optimizeMultiWeaponBuild({
        ...request(a, b),
        weapons: [
          { id: "a", weapon: a, tier: 1 },
          { id: "a", weapon: b, tier: 1 },
        ],
      }),
    /distinct/,
  );
  const neutral = { ...a, attributeScaling: [{}], attackElementCorrect: { [phys]: {} } };
  const noGain = opt.optimizeAttributes({
    weapon: neutral,
    scenario: { ...scenario, attributes: { ...floors, str: floors.str + 3 } },
    investment,
    locked: [],
  });
  assert.equal(noGain.paidPoints, 0);
  assert.deepEqual(noGain.stats, floors);
  const cappedResult = opt.optimizeAttributes({ weapon: capA, scenario, investment, locked: [] });
  assert.equal(cappedResult.paidPoints, 2);
  const equalCost = {
    ...a,
    attributeScaling: [{ str: 1, dex: 1 }],
    attackElementCorrect: { [phys]: { str: true, dex: true } },
  };
  const tiedResult = opt.optimizeAttributes({
    weapon: equalCost,
    scenario,
    investment,
    locked: [],
  });
  assert(tiedResult.alternatives.length > 0);
  for (const stats of tiedResult.alternatives) {
    assert.equal(inv.spentAttributePoints(stats, investment), tiedResult.paidPoints);
    assert(
      Math.abs(opt.optimizerMetrics(equalCost, get(equalCost, stats)).ar - tiedResult.optimal.ar) <
        1e-7,
    );
  }
  // A one-point plateau is worth crossing when it unlocks a later gain.
  const bridge = sword(
    "Bridge",
    "str",
    flatLinear.map((_, i) => (i <= floors.str + 1 ? 0 : 0.05)),
  );
  const bridgeResult = opt.optimizeAttributes({ weapon: bridge, scenario, investment, locked: [] });
  assert.equal(bridgeResult.paidPoints, 2);
  assert(bridgeResult.optimal.ar > bridgeResult.current.ar);
  const weak = sword(
    "Weak",
    "str",
    flatLinear.map((v) => v / 2),
  );
  const weakResult = calc.default({
    ...batch.attackOptions(weak, scenario),
    investedAttributes: floors,
    runeBonuses: undefined,
    startingMinimums: floors,
    investmentOverBudget: false,
    investmentPriority: "ar",
    remainingAttributePoints: 1,
  });
  assert.equal(weakResult.getScalingEfficiency(undefined, "str").stage, "diminishing");
  assert.equal(eff.affordableStage(1, 1), "diminishing");
  assert.equal(eff.affordableStage(2, 2, 1), "diminishing");
  assert.equal(eff.affordableStage(2, 2, 2), "efficient");
  const messages = [];
  global.self = { postMessage: (m) => messages.push(structuredClone(m)), onmessage: null };
  try {
    load("src/app/weaponTable/multiWeaponOptimizer.worker.ts");
    self.onmessage({ data: request(capA, capB) });
    assert.equal(messages.at(-1).kind, "result");
    assert.equal(messages.at(-1).result.paidPoints, 4);
    self.onmessage({ data: { ...request(a, b), weapons: [] } });
    assert.equal(messages.at(-1).kind, "error");
  } finally {
    delete global.self;
  }
  console.log(
    "PASS: multi-weapon shared allocations, exhaustive oracle, three priorities, strict tiers, locks, minimum paid cost, weak gains and worker contract.",
  );
}

// Keep draft state outside the conditionally mounted multi-weapon tab.
{
  const dialog = fs.readFileSync(path.join(root, "src/app/weaponTable/WeaponInsights.tsx"), "utf8");
  const build = fs.readFileSync(
    path.join(root, "src/app/weaponTable/MultiWeaponBuild.tsx"),
    "utf8",
  );
  assert(
    compactSource(dialog).includes(
      compactSource("useState<MultiWeaponBuildDraft>({entries:[],locked:[],minimumLocks:{}})"),
    ),
  );
  assert(
    compactSource(dialog).includes(
      compactSource("draft={multiWeaponDraft} setDraft={setMultiWeaponDraft}"),
    ),
  );
  assert(
    compactSource(build).includes(compactSource("const {entries,locked,minimumLocks}=draft;")),
  );
  assert(!compactSource(build).includes(compactSource("const [entries,setEntries]=useState")));
  assert(
    compactSource(build).includes(
      compactSource("setDraft({entries:[],locked:[],minimumLocks:{}})"),
    ),
  );
  assert(compactSource(build).includes(compactSource("worker.current?.terminate()")));
  console.log(
    "PASS: multi-weapon draft ownership and reset wiring (source guard; browser lifecycle check separately).",
  );
}

// Full catalog discovery and draft resolution are independent of filtered rows.
{
  const { resolveBuildWeapons, searchBuildWeapons } = load(
    "src/app/weaponTable/multiWeaponCatalog.ts",
  );
  const nagakiba = { name: "Quality Nagakiba", weaponName: "Nagakiba", affinityId: 3 };
  const fated = { name: "Fated Great Katana", weaponName: "Great Katana", affinityId: 23 };
  const keen = { name: "Keen Nagakiba", weaponName: "Nagakiba", affinityId: 2 };
  const id = (w) => insights.weaponKey(w);
  const catalog = new Map([nagakiba, fated, keen].map((w) => [id(w), w]));
  const entries = [
    { id: id(nagakiba), tier: 1 },
    { id: id(fated), tier: 2 },
  ];
  assert.deepEqual(searchBuildWeapons(catalog, [], "  QUALITY NAGAKIBA  "), [
    [id(nagakiba), nagakiba],
  ]);
  assert.deepEqual(searchBuildWeapons(catalog, entries, "nagakiba"), [[id(keen), keen]]);
  assert.deepEqual(resolveBuildWeapons(catalog, entries), [
    { ...entries[0], weapon: nagakiba },
    { ...entries[1], weapon: fated },
  ]);
  assert.equal(resolveBuildWeapons(new Map([[id(fated), fated]]), entries).length, 1); // actual database absence
  assert.equal(
    searchBuildWeapons(
      new Map(Array.from({ length: 250 }, (_, i) => [String(i), { name: "test " + i }])),
      [],
      "",
    ).length,
    200,
  );
  const source = (f) => fs.readFileSync(path.join(root, f), "utf8");
  assert(
    compactSource(source("src/app/App.tsx")).includes(compactSource("weaponCatalog={weapons}")),
  );
  assert(
    compactSource(source("src/app/weaponTable/WeaponTable.tsx")).includes(
      compactSource("<InsightsTools weaponCatalog={weaponCatalog}"),
    ),
  );
  assert(
    compactSource(source("src/app/weaponTable/WeaponInsights.tsx")).includes(
      compactSource("setDraft={setMultiWeaponDraft} weaponCatalog={weaponCatalog}"),
    ),
  );
  const build = source("src/app/weaponTable/MultiWeaponBuild.tsx");
  assert(
    compactSource(build).includes(compactSource("new Map(weaponCatalog.map(w=>[weaponKey(w),w]))")),
  );
  assert(compactSource(build).includes(compactSource("resolveBuildWeapons(catalog,entries)")));
  assert(compactSource(build).includes(compactSource("entries.length!==weapons.length")));
  assert(!compactSource(build).includes(compactSource("Weapon no longer matches filters")));
  console.log(
    "PASS: complete-catalog build search, exact affinity identity, missing-data guard and unfiltered prop wiring.",
  );
}

// Shared priority availability and class comparisons retain the original reference.
{
  const multi = load("src/calculator/multiWeaponOptimizer.ts"),
    search = load("src/calculator/sharedBuildSearch.ts");
  const investment = inv.normalizeInvestment({
    startingClass: "hero",
    budget: 4,
    priority: "spell",
  });
  const floors = inv.investmentMinimums(investment);
  const scenario = {
    ...classScenario,
    attributes: floors,
    regularUpgradeLevel: 0,
    specialUpgradeLevel: 0,
    twoHanding: false,
  };
  const a = { ...onlyDex, name: "A", sorceryTool: false, incantationTool: false, requirements: {} },
    b = {
      ...a,
      name: "B",
      attributeScaling: [{ str: 1 }],
      attackElementCorrect: { [phys]: { str: true } },
    };
  const req = {
    weapons: [
      { id: "a", weapon: a, tier: 1 },
      { id: "b", weapon: b, tier: 2 },
    ],
    scenario,
    investment,
    locked: [],
    minimumLocks: {},
  };
  assert.deepEqual(multi.buildPriorityAvailability(req.weapons, scenario), {
    ar: true,
    spell: false,
  });
  assert.equal(multi.effectiveBuildPriority(req), "equal");
  assert.deepEqual(
    multi.buildPriorityAvailability([{ id: "s", weapon: onlySpell, tier: 1 }], scenario),
    { ar: false, spell: true },
  );
  assert.deepEqual(
    multi.buildPriorityAvailability(
      [...req.weapons, { id: "s", weapon: hybridWeapon, tier: 1 }],
      scenario,
    ),
    { ar: true, spell: true },
  );
  const before = structuredClone(req),
    rows = multi.compareBuildStartingClasses(req);
  assert.deepEqual(req, before);
  assert.equal(rows.length, 16);
  assert(rows.some((r) => r.best));
  const own = rows.find((r) => r.id === "hero").result,
    ordinary = multi.optimizeMultiWeaponBuild(req);
  assert.deepEqual(own, ordinary);
  for (const row of rows) {
    if (!row.result) continue;
    const config = inv.normalizeInvestment({ ...investment, startingClass: row.id });
    assert(inv.validOptimizerAllocation(row.result.stats, config));
    assert.deepEqual(
      row.result.weapons.map((w) => w.current),
      ordinary.weapons.map((w) => w.current),
    );
    assert.equal(row.result.budget, 4);
    assert.equal(
      row.best,
      search.compareBuildScores(
        row.result.tiers.flatMap((t) => [t.score, t.balance]),
        rows[0].result.tiers.flatMap((t) => [t.score, t.balance]),
      ) === 0,
    );
  }
  const automatic = inv.normalizeInvestment({
    ...investment,
    levelBudget: { level: 15, vigor: 15, mind: 10, endurance: 12 },
  });
  const autoReq = { ...req, investment: automatic };
  for (const row of multi.compareBuildStartingClasses(autoReq)) {
    const config = inv.normalizeInvestment({ ...automatic, startingClass: row.id });
    if (row.result) {
      assert.equal(row.result.budget, config.budget);
      assert(inv.validOptimizerAllocation(row.result.stats, config));
    } else assert(row.reason);
  }
  const impossible = multi.compareBuildStartingClasses({ ...req, minimumLocks: { int: 99 } });
  assert(impossible.every((r) => !r.result && !r.best && r.reason));
  const flat = { ...a, attributeScaling: [{}], attackElementCorrect: { [phys]: {} } };
  const tied = multi.compareBuildStartingClasses({
    ...req,
    weapons: [
      { id: "a", weapon: flat, tier: 1 },
      { id: "b", weapon: flat, tier: 2 },
    ],
  });
  assert(tied.every((r) => r.best && r.result.paidPoints === 0));
  const messages = [];
  global.self = { postMessage: (m) => messages.push(structuredClone(m)), onmessage: null };
  try {
    load("src/app/weaponTable/multiWeaponClassComparison.worker.ts");
    self.onmessage({ data: req });
    assert.equal(messages.at(-1).kind, "result");
    assert.equal(messages.at(-1).rows.length, 16);
  } finally {
    delete global.self;
  }
  const ui = fs.readFileSync(path.join(root, "src/app/weaponTable/MultiWeaponBuild.tsx"), "utf8");
  assert(compactSource(ui).includes(compactSource('<MenuItem value="spell" disabled={!spell}>')));
  assert(compactSource(ui).includes(compactSource('key={"shared-class:"+key}')));
  assert(compactSource(ui).includes(compactSource('key={"shared-build:"+key}')));
  console.log(
    "PASS: shared priority availability, all-class comparison, fixed reference, class budgets, ties, infeasible classes and worker contract.",
  );
}

// Dedicated casting-tool display is based on type, not name or casting flags.
{
  const { isDedicatedCatalyst } = load("src/app/weaponTable/optimizerDisplay.ts");
  const { WeaponType } = load("src/calculator/weaponTypes.ts");
  for (const weaponType of [
    WeaponType.GLINTSTONE_STAFF,
    WeaponType.SACRED_SEAL,
    WeaponType.DUAL_CATALYST,
  ])
    assert.equal(isDedicatedCatalyst({ weaponType }), true);
  for (const weaponType of [
    WeaponType.DAGGER,
    WeaponType.STRAIGHT_SWORD,
    WeaponType.THRUSTING_SWORD,
    WeaponType.HAND_TO_HAND,
  ])
    assert.equal(
      isDedicatedCatalyst({ weaponType, sorceryTool: true, incantationTool: true }),
      false,
    );
  for (const file of [
    "AttributeOptimizer.tsx",
    "StartingClassComparison.tsx",
    "MultiWeaponBuild.tsx",
    "MultiWeaponClassComparison.tsx",
  ]) {
    const source = fs.readFileSync(path.join(root, "src/app/weaponTable", file), "utf8");
    assert(compactSource(source).includes(compactSource("isDedicatedCatalyst(")), file);
  }
  console.log("PASS: dedicated catalyst display classification and optimizer UI guards.");
}

// Build synergy recommendations use the real engine and only the requested categories.
{
  const { readPhysicalAttackTypes } = load("src/calculator/physicalAttackTypes.ts");
  const rec = load("src/calculator/buildRecommendations.ts");
  const { WeaponType } = load("src/calculator/weaponTypes.ts");
  assert.deepEqual(
    readPhysicalAttackTypes({
      isNormalAttackType: 1,
      isBlowAttackType: 1,
      isSlashAttackType: 0,
      isThrustAttackType: 1,
    }),
    ["standard", "strike", "pierce"],
  );
  assert.equal(readPhysicalAttackTypes({ isNormalAttackType: 1 }), undefined);
  const make = (name, overrides = {}) => ({
    ...onlyDex,
    name,
    weaponName: name,
    weaponType: WeaponType.KATANA,
    affinityId: 0,
    variant: undefined,
    physicalAttackTypes: ["pierce"],
    requirements: {},
    sorceryTool: false,
    incantationTool: false,
    ...overrides,
  });
  const a = make("A"),
    a2 = { ...a, name: "Keen A", affinityId: 2 },
    b = make("B", { physicalAttackTypes: ["strike"] }),
    c = make("C", { physicalAttackTypes: ["slash"] }),
    d = make("D", { weaponType: WeaponType.SPEAR }),
    e = make("E", { physicalAttackTypes: undefined }),
    f = make("F", { requirements: { dex: 99 } }),
    g = make("G"),
    h = make("H");
  const staff = {
    ...onlySpell,
    name: "Staff",
    weaponName: "Staff",
    weaponType: WeaponType.GLINTSTONE_STAFF,
    affinityId: -1,
    requirements: {},
    incantationTool: false,
    sorceryTool: true,
  };
  const hybrid = make("Hybrid", { sorceryTool: true });
  assert.equal(rec.recommendationGroup(hybrid), "weaponCatalyst");
  assert.equal(rec.recommendationGroup(staff), "staff");
  const filters = {
    groups: ["melee", "staff"],
    physical: ["strike", "pierce"],
    categories: [WeaponType.KATANA],
  };
  assert(rec.matchesRecommendationFilters(a, filters));
  assert(rec.matchesRecommendationFilters(b, filters));
  assert(!rec.matchesRecommendationFilters(c, filters));
  assert(!rec.matchesRecommendationFilters(d, filters));
  assert(!rec.matchesRecommendationFilters(e, filters));
  assert(rec.matchesRecommendationFilters(staff, filters));
  assert(!rec.matchesRecommendationFilters(hybrid, filters));
  const investment = inv.normalizeInvestment({ startingClass: "hero", budget: 8, priority: "ar" });
  const floors = inv.investmentMinimums(investment),
    stats = { ...floors, dex: floors.dex + 2 };
  const scenario = {
    ...classScenario,
    attributes: stats,
    investedAttributes: stats,
    regularUpgradeLevel: 0,
    specialUpgradeLevel: 0,
    twoHanding: false,
  };
  const result = rec.recommendBuild({
    catalog: [a, a2, b, c, d, e, f, g, h, staff, hybrid],
    scenario,
    investment,
    filters,
    excludedIds: [rec.recommendationKey(g)],
    selectedFamilies: ["H"],
  });
  assert.deepEqual(
    new Set(result.items.filter((w) => w.group === "melee").map((w) => w.family)),
    new Set(["A", "B"]),
  );
  assert.equal(result.items.filter((w) => w.group === "staff").length, 1);
  assert(!result.items.some((w) => w.family === "F" || w.family === "G" || w.family === "H"));
  for (const w of result.items) assert(Number.isFinite(w.score));
  console.log(
    "PASS: synergy recommendation metadata, OR/AND filters, catalyst bypass, exclusions, legal requirements and family deduplication.",
  );
}

// Build Synergy full-catalog discovery and Reforged terminology.
{
  const { recommendationExcludedIds, recommendationKey, recommendBuild } = load(
    "src/calculator/buildRecommendations.ts",
  );
  const { physicalAttackTypeLabel } = load("src/calculator/physicalAttackTypes.ts");
  const { WeaponType } = load("src/calculator/weaponTypes.ts");
  const a = {
    ...onlyDex,
    name: "Discovery A",
    weaponName: "Discovery A",
    weaponType: WeaponType.KATANA,
    affinityId: 0,
    requirements: {},
    sorceryTool: false,
    incantationTool: false,
    physicalAttackTypes: ["standard"],
  };
  const b = { ...a, name: "Discovery B", weaponName: "Discovery B" };
  assert.deepEqual(recommendationExcludedIds([a, b], false), []);
  assert.deepEqual(
    recommendationExcludedIds([a, a, b], true),
    [recommendationKey(a), recommendationKey(b)].sort(),
  );
  assert.equal(physicalAttackTypeLabel("standard"), "True");
  assert.equal(physicalAttackTypeLabel("strike"), "Strike");
  const investment = inv.normalizeInvestment({ startingClass: "hero", budget: 8, priority: "ar" });
  const floors = inv.investmentMinimums(investment),
    stats = { ...floors, dex: floors.dex + 2 };
  const scenario = {
    ...classScenario,
    attributes: stats,
    investedAttributes: stats,
    regularUpgradeLevel: 0,
    specialUpgradeLevel: 0,
    twoHanding: false,
  };
  const request = {
    catalog: [a, b],
    scenario,
    investment,
    filters: { groups: ["melee"], physical: ["standard"], categories: [] },
    selectedFamilies: [a.weaponName],
  };
  const broad = recommendBuild({
    ...request,
    excludedIds: recommendationExcludedIds([a, b], false),
  });
  assert.deepEqual(
    broad.items.map((w) => w.family),
    [b.weaponName],
  );
  const narrow = recommendBuild({
    ...request,
    excludedIds: recommendationExcludedIds([a, b], true),
  });
  assert.equal(narrow.items.length, 0);
  console.log("PASS: full-catalog discovery, explicit exclusion and True damage display.");
}

// Recommendation table exclusion is strictly opt-in in both optimizers.
{
  const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
  const ui = read("src/app/weaponTable/BuildRecommendations.tsx");
  assert(
    compactSource(ui).includes(
      compactSource("const [excludeCurrent,setExcludeCurrent]=useState(false);"),
    ),
  );
  assert(
    compactSource(ui).includes(compactSource("setExcludeCurrent(false);update(initialFilters())")),
  );
  assert(
    compactSource(ui).includes(compactSource("enabled&&excludeCurrent?recommendationExcludedIds(")),
  );
  for (const f of [
    "src/app/App.tsx",
    "src/app/weaponTable/WeaponTable.tsx",
    "src/app/weaponTable/WeaponInsights.tsx",
    "src/app/weaponTable/BuildRecommendations.tsx",
  ])
    assert(!compactSource(read(f)).includes(compactSource("hasRecommendationFilters")), f);
  const dialog = read("src/app/weaponTable/WeaponInsights.tsx");
  assert(
    compactSource(dialog).includes(
      compactSource(
        "<AttributeOptimizer recommendations={{catalog:weaponCatalog,filteredRows:allFilteredRows,pinnedKeys,onPin}}",
      ),
    ),
  );
  assert(
    compactSource(dialog).includes(
      compactSource(
        "<MultiWeaponBuild recommendations={{catalog:weaponCatalog,filteredRows:allFilteredRows,pinnedKeys,onPin}}",
      ),
    ),
  );
  console.log(
    "PASS: recommendation exclusion defaults off and clears to off (shared component source guard).",
  );
}

// Goal-aware recommendations: goals affect screening and affinity selection,
// while dedicated catalysts and the general ranking retain previous semantics.
{
  const rec = load("src/calculator/buildRecommendations.ts");
  const opt = load("src/calculator/attributeOptimizer.ts");
  const { WeaponType } = load("src/calculator/weaponTypes.ts");
  const approx = (a, b) => assert(Math.abs(a - b) < 1e-8, `${a} != ${b}`);
  approx(rec.recommendationScore("general", "melee", 80, 90, 20, 10, 30), 83);
  approx(rec.recommendationScore("general", "melee", 80, 90, 20, 10, 30, 100), 87);
  for (const focus of rec.recommendationFocuses) {
    approx(rec.recommendationScore(focus, "staff", 80, 90, 20, 10, 30, 100), 87);
    approx(rec.recommendationScore(focus, "dual", 80, 90, 20, 10, 30, 100), 87);
  }
  assert(
    rec.recommendationScore("stance", "melee", 80, 30, 50, 100, 20) >
      rec.recommendationScore("stance", "melee", 99, 100, 100, 20, 100),
  );
  for (const weights of Object.values(rec.recommendationFocusWeights))
    approx(
      weights.reduce((a, b) => a + b, 0),
      1,
    );
  const investment = inv.normalizeInvestment({ startingClass: "hero", budget: 8, priority: "ar" });
  const floors = inv.investmentMinimums(investment),
    stats = { ...floors, dex: floors.dex + 8 };
  const scenario = {
    ...classScenario,
    attributes: stats,
    investedAttributes: stats,
    regularUpgradeLevel: 0,
    specialUpgradeLevel: 0,
    twoHanding: false,
  };
  const make = (name, base, poise, crit, overrides = {}) => ({
    ...onlyDex,
    name,
    weaponName: name,
    weaponType: WeaponType.COLOSSAL_SWORD,
    affinityId: 1,
    variant: undefined,
    physicalAttackTypes: ["strike"],
    requirements: {},
    sorceryTool: false,
    incantationTool: false,
    attack: [{ [phys]: base }],
    poise,
    crit,
    ...overrides,
  });
  const heavy = make("Heavy Test", 100, 8.4, 0, { weaponName: "Test" });
  const blessed = make("Blessed Test", 104, 8, 0, { weaponName: "Test", affinityId: 21 });
  const decoys = Array.from({ length: 8 }, (_, i) =>
    make("Decoy " + i, 110 + i, 1, 0, {
      weaponType: i === 0 ? WeaponType.TORCH : WeaponType.COLOSSAL_SWORD,
    }),
  );
  const critical = make("Critical Test", 98, 1, 100, { weaponType: WeaponType.DAGGER });
  const staff = {
    ...onlySpell,
    name: "Staff",
    weaponName: "Staff",
    weaponType: WeaponType.GLINTSTONE_STAFF,
    affinityId: -1,
    requirements: {},
    sorceryTool: true,
    incantationTool: false,
  };
  const filters = { groups: ["melee", "staff"], physical: [], categories: [], affinities: [] };
  const request = {
    catalog: [heavy, blessed, ...decoys, critical, staff],
    scenario,
    investment,
    filters,
    excludedIds: [],
    selectedFamilies: [],
  };
  const run = (focus, changes = {}) =>
    rec.recommendBuild({ ...request, filters: { ...filters, focus, ...changes } });
  const ordinary = run("general"),
    unrestricted = rec.recommendBuild(request);
  assert.deepEqual(ordinary, unrestricted);
  for (const focus of ["poise", "stance"]) {
    const result = run(focus),
      melee = result.items.filter((w) => w.group === "melee");
    assert.equal(melee[0].id, rec.recommendationKey(heavy));
    assert.equal(melee[0].alternative.name, blessed.name);
    assert(melee[0].poise > melee[0].alternative.poise);
    assert(melee[0].metrics.ar < melee[0].alternative.ar);
    assert.equal(melee.length, 2);
    assert.equal(new Set(melee.map((w) => w.family)).size, 2);
    approx(melee[0].poise, opt.optimizerTradeoffs(heavy, scenario, stats).poise);
    assert.deepEqual(
      result.items.filter((w) => w.group === "staff"),
      ordinary.items.filter((w) => w.group === "staff"),
    );
    assert(result.compared <= 18); // 12 combat variants plus six dedicated variants
  }
  assert(
    run("damage")
      .items.filter((w) => w.group === "melee")
      .every((w) => w.family.startsWith("Decoy")),
  );
  assert.equal(run("critical").items.find((w) => w.group === "melee").family, critical.weaponName);
  const filtered = run("poise", {
    affinities: [21],
    categories: [WeaponType.COLOSSAL_SWORD],
    physical: ["strike"],
  });
  assert.equal(filtered.items.find((w) => w.group === "melee").id, rec.recommendationKey(blessed));
  assert.equal(filtered.items.filter((w) => w.group === "melee").length, 1);
  assert.equal(filtered.items.find((w) => w.group === "melee").alternative, undefined);
  assert(filtered.items.some((w) => w.group === "staff")); // dedicated tools ignore combat affinity/physical/category filters
  const hybrid = { ...heavy, weaponType: WeaponType.STRAIGHT_SWORD, sorceryTool: true };
  assert(
    rec.matchesRecommendationFilters(hybrid, {
      ...filters,
      groups: ["weaponCatalyst"],
      affinities: [1],
    }),
  );
  assert(
    !rec.matchesRecommendationFilters(hybrid, {
      ...filters,
      groups: ["weaponCatalyst"],
      affinities: [21],
    }),
  );
  const messages = [];
  global.self = { postMessage: (m) => messages.push(structuredClone(m)), onmessage: null };
  try {
    load("src/app/weaponTable/buildRecommendations.worker.ts");
    self.onmessage({ data: { ...request, filters: { ...filters, focus: "stance" } } });
    assert.equal(messages.at(-1).kind, "result");
    assert.equal(messages.at(-1).result.items[0].id, rec.recommendationKey(heavy));
  } finally {
    delete global.self;
  }
  console.log(
    "PASS: goal-aware screening, affinity tradeoffs, cross-category normalization, critical ranking, dedicated catalyst independence and worker contract.",
  );
}

// Single-weapon optimizer discovery is independent of table filters and pagination.
{
  const { singleWeaponSelection } = load("src/app/weaponTable/multiWeaponCatalog.ts");
  const id = (w) => insights.weaponKey(w);
  const blessed = {
    name: "Blessed Goldvine Branchstaff",
    weaponName: "Goldvine Branchstaff",
    affinityId: 21,
  };
  const fated = {
    ...blessed,
    name: "Fated Goldvine Branchstaff",
    affinityId: 23,
    requirements: { fai: 99 },
  };
  const fillers = Array.from({ length: 230 }, (_, i) => ({
    name: "Other " + i,
    weaponName: "Other " + i,
    affinityId: 0,
  }));
  const catalog = new Map([...fillers, blessed, fated].map((w) => [id(w), w]));
  const found = singleWeaponSelection(catalog, "", "  FATED GOLDVINE BRANCHSTAFF  ");
  assert.deepEqual(found.choices, [[id(fated), fated]]);
  assert.equal(found.weapon, undefined);
  const selected = singleWeaponSelection(catalog, id(fated), "blessed");
  assert.equal(selected.weapon, fated);
  assert.deepEqual(selected.choices, [
    [id(blessed), blessed],
    [id(fated), fated],
  ]);
  const broad = singleWeaponSelection(catalog, id(fated), "");
  assert.equal(broad.matchCount, 200);
  assert.equal(broad.choices.length, 201);
  assert.equal(broad.weapon, fated);
  const empty = singleWeaponSelection(catalog, id(fated), "not a weapon");
  assert.equal(empty.matchCount, 0);
  assert.equal(empty.weapon, fated);
  assert.deepEqual(empty.choices, [[id(fated), fated]]);
  const missing = singleWeaponSelection(new Map([[id(blessed), blessed]]), id(fated), "");
  assert.equal(missing.weapon, undefined);
  assert.deepEqual(missing.choices, [[id(blessed), blessed]]);
  const ui = fs.readFileSync(path.join(root, "src/app/weaponTable/WeaponInsights.tsx"), "utf8");
  assert(
    compactSource(ui).includes(compactSource("new Map(weaponCatalog.map(w=>[weaponKey(w),w]))")),
  );
  assert(
    compactSource(ui).includes(
      compactSource("singleWeaponSelection(optimizerCatalog,optimizerSelected,optimizerSearch)"),
    ),
  );
  assert(compactSource(ui).includes(compactSource("weapon={optimizerWeapon}")));
  assert(compactSource(ui).includes(compactSource("onClick={()=>onPin(optimizerSelected)}")));
  assert(!compactSource(ui).includes(compactSource("Search matching weapons")));
  assert(
    !compactSource(ui).includes(compactSource('tab === "optimizer" && needle ? allFilteredRows')),
  );
  console.log(
    "PASS: independent single-weapon catalog search, exact affinity, retained selection, search cap and missing-weapon guard.",
  );
}

// Fixed-reference max-min shared build: the exact Reforged screenshot pair,
// using the published reinforcement and correction curves at +25.
{
  const balance = load("src/calculator/balancedBuildSearch.ts");
  const curve = (n, stages) => {
    for (let i = 1; i < stages.length; i++) {
      const [x, y, p] = stages[i - 1],
        [xx, yy] = stages[i];
      if (n <= xx) {
        const q = (n - x) / (xx - x);
        return y + (yy - y) * (p > 0 ? q ** p : p < 0 ? 1 - (1 - q) ** -p : q);
      }
    }
    return 1;
  };
  const g = [
      [0, 0, 0.8],
      [30, 0.35, -0.9],
      [50, 0.6, -1.3],
      [80, 0.85, -1],
      [99, 1, 1],
    ],
    c = [
      [0, 0, 1.3],
      [30, 0.55, -0.9],
      [50, 0.85, -2.6],
      [80, 0.975, -1],
      [97.5, 1, 1],
    ];
  const raw = (s) => [
    82 * 1.9000002 * (1 + 2.3 * 1.2 * curve(s.str, g) + 0.46 * 0.65 * curve(s.dex, g)),
    100 * (1 + 1.42 * curve(s.str, c) + 1.42 * curve(s.fai, c)),
  ];
  const maximums = { str: 99, dex: 99, int: 99, fai: 99, arc: 99 },
    maximum = raw(maximums);
  const minimums = { str: 27, dex: 15, int: 14, fai: 20, arc: 10 },
    extra = 75;
  const evaluate = (s) => raw(s).map((x, i) => (100 * x) / maximum[i]);
  const groups = [[0, 1]],
    expected = { str: 85, dex: 15, int: 14, fai: 37, arc: 10 };
  const solve = (current) =>
    balance.searchBalancedBuild({
      minimums,
      maximums,
      current,
      extra,
      additive: true,
      active: ["str", "dex", "fai"],
      evaluate,
      groups,
    });
  for (const current of [
    { str: 72, dex: 15, int: 14, fai: 50, arc: 10 },
    { str: 92, dex: 15, int: 14, fai: 30, arc: 10 },
    expected,
  ])
    assert.deepEqual(solve(current).stats, expected);
  assert(Math.abs(raw(expected)[0] - 547.6453) < 0.001);
  assert(Math.abs(raw(expected)[1] - 331.2554) < 0.001);
  console.log(
    "PASS: stable max-min compromise for screenshot scaling curves, repeated application and fixed references.",
  );
}

// Status-only and balanced AR/status use distinct objective channels. Verify
// with a synthetic weapon whose AR scales with STR and buildup with ARC.
{
  const opt = load("src/calculator/attributeOptimizer.ts");
  const joint = load("src/calculator/jointInvestment.ts");
  const multi = load("src/calculator/multiWeaponOptimizer.ts");
  const statusType = calc.AttackPowerType.BLEED;
  const weapon = {
    ...hybridWeapon,
    name: "Status test",
    weaponName: "Status test",
    sorceryTool: false,
    incantationTool: false,
    requirements: {},
    attack: [{ [phys]: 100, [statusType]: 100 }],
    attributeScaling: [{ str: 1, arc: 1 }],
    attackElementCorrect: { [phys]: { str: true }, [statusType]: { arc: true } },
    calcCorrectGraphs: {
      ...hybridWeapon.calcCorrectGraphs,
      [phys]: flatLinear,
      [statusType]: flatLinear,
    },
    statusAdditionalCalcCorrectGraph: undefined,
  };
  const investment = inv.normalizeInvestment({ startingClass: "hero", budget: 6 });
  const floors = inv.investmentMinimums(investment);
  const scenario = {
    ...classScenario,
    attributes: floors,
    regularUpgradeLevel: 0,
    specialUpgradeLevel: 0,
    twoHanding: false,
    includeArcaneBonus: false,
    disableTwoHandingAttackPowerBonus: true,
  };
  const request = { weapon, scenario, investment, locked: [] };
  const run = (priority) =>
    opt.optimizeAttributes({ ...request, investment: { ...investment, priority } });
  const ar = run("ar"),
    status = run("status"),
    balance = run("arStatus");
  assert.equal(ar.stats.str, floors.str + 6);
  assert.equal(status.stats.arc, floors.arc + 6);
  assert.equal(status.stats.str, floors.str);
  assert(status.optimal.bleed > ar.optimal.bleed);
  assert.equal(balance.useAR, true);
  assert.equal(balance.useStatus, true);
  // Independent oracle: compare all feasible allocations on the two relevant axes.
  const get = (stats) =>
    calc.default({
      ...batch.attackOptions(weapon, scenario),
      attributes: stats,
      investedAttributes: stats,
      skipScalingEfficiency: true,
    });
  const ref = get({ str: 99, dex: 99, int: 99, fai: 99, arc: 99 });
  const value = (stats) => {
    const r = get(stats);
    return (
      ((r.attackPower[phys] ?? 0) / (ref.attackPower[phys] ?? 1) +
        (r.attackPower[statusType] ?? 0) / (ref.attackPower[statusType] ?? 1)) /
      2
    );
  };
  let best = -Infinity;
  for (let str = 0; str <= 6; str++)
    for (let arc = 0; arc <= 6 - str; arc++)
      best = Math.max(best, value({ ...floors, str: floors.str + str, arc: floors.arc + arc }));
  assert(Math.abs(value(balance.stats) - best) < 1e-9);
  assert.equal(joint.normalizePriority("arStatus"), "arStatus");
  assert.equal(joint.normalizePriority("status"), "arStatus");
  const fixed = {
    ...weapon,
    attackElementCorrect: { [phys]: { str: true } },
    attributeScaling: [{ str: 1 }],
  };
  const fixedResult = opt.optimizeAttributes({
    ...request,
    weapon: fixed,
    investment: { ...investment, priority: "status" },
  });
  assert.equal(fixedResult.paidPoints, 0);
  assert.equal(fixedResult.optimal.bleed, 100);
  const bonus = {
    ...fixed,
    statusAdditionalCalcCorrectGraph: flatLinear.map((v) => (1 + v) / 100),
  };
  // The display follows the optional Arcane multiplier without changing native buildup.
  const statusObjectives = load("src/calculator/statusObjectives.ts");
  for (const arc of [11, 60, 99]) {
    const attributes = { ...floors, arc };
    const evaluate = (includeArcaneBonus) =>
      calc.default({
        ...batch.attackOptions(bonus, scenario),
        attributes,
        investedAttributes: attributes,
        includeArcaneBonus,
        skipScalingEfficiency: true,
      });
    const off = evaluate(false),
      on = evaluate(true);
    const native = off.attackPower[statusType];
    const expected = native * 100 * bonus.statusAdditionalCalcCorrectGraph[arc];
    assert.equal(on.baseAttackPower[statusType], off.baseAttackPower[statusType]);
    assert.equal(on.nativeStatusBuildup[statusType], native);
    assert(Math.abs(on.attackPower[statusType] - expected) < 1e-9);
    assert.equal(on.attackPower[statusType], on.effectiveStatusBuildup[statusType]);
    assert.equal(statusObjectives.statusMetrics(bonus, on, false).bleed, native);
    assert.equal(statusObjectives.statusMetrics(bonus, on, true).bleed, on.attackPower[statusType]);
    assert.equal(on.attackPower[phys], off.attackPower[phys]);
  }
  const bonusResult = opt.optimizeAttributes({
    ...request,
    weapon: bonus,
    scenario: { ...scenario, includeArcaneBonus: true },
    investment: { ...investment, priority: "status" },
  });
  assert.equal(bonusResult.stats.arc, floors.arc + 6);
  const nonlinear = {
    ...bonus,
    attackElementCorrect: { [phys]: { str: true }, [statusType]: { str: true } },
  };
  const nonlinearResult = opt.optimizeAttributes({
    ...request,
    weapon: nonlinear,
    scenario: { ...scenario, includeArcaneBonus: true },
    investment: { ...investment, priority: "status" },
  });
  assert.equal(nonlinearResult.method, "exhaustive search");
  const shared = multi.optimizeMultiWeaponBuild({
    ...request,
    weapons: [
      { id: "a", weapon, tier: 1 },
      { id: "b", weapon: fixed, tier: 1 },
    ],
    minimumLocks: {},
    investment: { ...investment, priority: "status" },
  });
  assert.equal(shared.stats.arc, floors.arc + 6);
  assert.equal(shared.weapons[0].priority, "status");
  const efficientStatus = opt.optimizeAttributes({
    ...request,
    investment: {
      ...investment,
      priority: "status",
      strategy: "efficient",
      returns: { ar: 1, spell: 1, status: 1 },
    },
  });
  assert.equal(efficientStatus.paidPoints, 6);
  const costlyStatus = opt.optimizeAttributes({
    ...request,
    investment: {
      ...investment,
      priority: "status",
      strategy: "efficient",
      returns: { ar: 1, spell: 1, status: 3 },
    },
  });
  assert.equal(costlyStatus.paidPoints, 6);
  assert.equal(costlyStatus.maximum.paidPoints, 6);
  const efficientCombined = opt.optimizeAttributes({
    ...request,
    investment: {
      ...investment,
      priority: "arStatus",
      strategy: "efficient",
      returns: { ar: 0.5, spell: 1, status: 1 },
    },
  });
  assert(efficientCombined.stats.str > floors.str);
  assert(efficientCombined.stats.arc > floors.arc);
  console.log(
    "PASS: status objectives, fixed buildup, optional Arcane bonus and shared status priority.",
  );
}

{
  const opt = load("src/calculator/attributeOptimizer.ts");
  const multi = load("src/calculator/multiWeaponOptimizer.ts");
  const efficiency = load("src/calculator/investmentEfficiency.ts");
  const investment = inv.normalizeInvestment({
    startingClass: "hero",
    budget: 6,
    priority: "ar",
    strategy: "efficient",
  });
  const floors = inv.investmentMinimums(investment);
  const current = { ...floors, str: floors.str + 6 };
  const scenario = {
    ...classScenario,
    attributes: current,
    regularUpgradeLevel: 0,
    specialUpgradeLevel: 0,
    twoHanding: false,
    includeArcaneBonus: false,
    disableTwoHandingAttackPowerBonus: true,
  };
  const make = (name, rate) => ({
    ...hybridWeapon,
    name,
    weaponName: name,
    sorceryTool: false,
    incantationTool: false,
    requirements: {},
    attack: [{ [phys]: 100 }],
    attributeScaling: [{ str: 1 }],
    attackElementCorrect: { [phys]: { str: true } },
    calcCorrectGraphs: { ...hybridWeapon.calcCorrectGraphs, [phys]: rate },
    statusAdditionalCalcCorrectGraph: undefined,
    attackElementInfluence: undefined,
  });
  const weak = make(
    "Weak after two points",
    flatLinear.map(
      (_, i) => Math.min(i, floors.str + 2) * 0.02 + Math.max(0, i - floors.str - 2) * 0.005,
    ),
  );
  const req = { weapon: weak, scenario, investment, locked: [] };
  const result = opt.optimizeAttributes(req);
  assert.equal(result.stats.str, floors.str + 2);
  assert.equal(result.paidPoints, 2);
  assert.equal(result.maximum.paidPoints, 6);
  assert(Math.abs(result.maximum.metrics.ar - result.optimal.ar - 2) < 1e-8);
  const second = opt.optimizeAttributes({
    ...req,
    scenario: { ...scenario, attributes: result.stats },
  });
  assert.deepEqual(second.stats, result.stats);
  const oracle = [];
  for (let paid = 0; paid <= 6; paid++) {
    const stats = { ...floors, str: floors.str + paid };
    const r = calc.default({
      ...batch.attackOptions(weak, scenario),
      attributes: stats,
      skipScalingEfficiency: true,
    });
    oracle.push((r.attackPower[phys] ?? 0) - paid);
  }
  assert(Math.abs(result.rankingScore - Math.max(...oracle)) < 1e-8);
  const cheaper = opt.optimizeAttributes({
    ...req,
    investment: { ...investment, returns: { ar: 0.25, spell: 1, status: 1 } },
  });
  assert.equal(cheaper.paidPoints, 6);
  const bridge = make(
    "Plateau bridge",
    flatLinear.map((_, i) => (i <= floors.str + 1 ? 0 : 0.04)),
  );
  assert.equal(opt.optimizeAttributes({ ...req, weapon: bridge }).paidPoints, 2);
  const fixed = make(
    "No gain",
    flatLinear.map(() => 0),
  );
  assert.equal(opt.optimizeAttributes({ ...req, weapon: fixed }).paidPoints, 0);
  assert.deepEqual(efficiency.normalizeReturns({ ar: NaN, spell: -5, status: 12 }), {
    ar: 1,
    spell: 0.05,
    status: 10,
  });
  assert.equal(
    efficiency.returnUtility(
      { ar: 300, bleed: 60 },
      { useAR: true, useSpell: false, useStatus: true },
      { ar: 2, spell: 1, status: 0.5 },
    ),
    270,
  );
  const shared = multi.optimizeMultiWeaponBuild({
    ...req,
    weapons: [
      { id: "a", weapon: weak, tier: 1 },
      { id: "b", weapon: { ...weak, name: "Second" }, tier: 1 },
    ],
    minimumLocks: {},
  });
  assert.equal(shared.paidPoints, 2);
  assert.equal(shared.maximum.paidPoints, 6);
  assert.deepEqual(
    multi.optimizeMultiWeaponBuild({
      ...req,
      weapons: [
        { id: "a", weapon: weak, tier: 1 },
        { id: "b", weapon: { ...weak, name: "Second" }, tier: 1 },
      ],
      minimumLocks: {},
      scenario: { ...scenario, attributes: shared.stats },
    }).stats,
    shared.stats,
  );
  console.log(
    "PASS: numerical per-point returns, low-gain reclamation, plateau, full-performance comparison and efficient shared builds.",
  );
}

{
  const opt = load("src/calculator/attributeOptimizer.ts");
  const stages = [
    [0, 0, 1.4],
    [30, 0.675, -1.8],
    [50, 0.95, -2.6],
    [80, 0.99, -1],
    [99, 1, 1],
  ];
  const curve = Array.from({ length: 150 }, (_, level) => {
    for (let i = 1; i < stages.length; i++) {
      const [lo, start, exp] = stages[i - 1],
        [hi, end] = stages[i];
      if (level <= hi) {
        const t = (level - lo) / (hi - lo);
        return start + (end - start) * (exp > 0 ? t ** exp : 1 - (1 - t) ** -exp);
      }
    }
    return 1;
  });
  const fire = calc.AttackPowerType.FIRE,
    sleep = calc.AttackPowerType.SLEEP;
  const weapon = {
    ...hybridWeapon,
    name: "Dane's Soporific Footwork",
    weaponName: "Dane's Footwork",
    sorceryTool: false,
    incantationTool: false,
    requirements: { str: 10, dex: 10, int: 1, fai: 1 },
    attack: [{ [phys]: 88.4, [magic]: 68, [fire]: 68, [sleep]: 72 }],
    attributeScaling: [{ str: 0.2875, dex: 0.3375, int: 0.9375, fai: 0.9375 }],
    attackElementCorrect: {
      [phys]: { str: true, dex: true },
      [magic]: { int: true },
      [fire]: { fai: true },
    },
    calcCorrectGraphs: {
      ...hybridWeapon.calcCorrectGraphs,
      [phys]: curve,
      [magic]: curve,
      [fire]: curve,
      [sleep]: curve,
    },
    statusAdditionalCalcCorrectGraph: undefined,
    attackElementInfluence: undefined,
  };
  const investment = inv.normalizeInvestment({
    startingClass: "guide",
    graftedRunesEnabled: true,
    graftedRunes: { str: 4, dex: 4, int: 4, fai: 4, arc: 4 },
    levelBudget: { level: 200, vigor: 66, mind: 16, endurance: 46 },
    priority: "ar",
    strategy: "efficient",
  });
  const scenario = {
    ...classScenario,
    attributes: { str: 34, dex: 37, int: 45, fai: 45, arc: 10 },
    regularUpgradeLevel: 0,
    specialUpgradeLevel: 0,
    twoHanding: false,
    includeArcaneBonus: false,
    disableTwoHandingAttackPowerBonus: true,
  };
  const request = { weapon, scenario, investment, locked: [] };
  const result = opt.optimizeAttributes(request);
  assert.equal(result.budget, 101);
  assert.equal(result.paidPoints, 46);
  assert.deepEqual(result.stats, { str: 13, dex: 15, int: 39, fai: 39, arc: 10 });
  assert(Math.abs(result.optimal.ar - 346.52300103936) < 1e-6);
  assert(Math.abs(result.maximum.metrics.ar - 386.6653794183) < 1e-6);
  const mild = opt.optimizeAttributes({
    ...request,
    investment: { ...investment, returns: { ar: 0.55, spell: 1, status: 1 } },
  });
  assert.equal(mild.paidPoints, 99);
  assert(Math.abs(mild.optimal.ar - 385.5869) < 0.001);
  assert.equal(result.optimal.sleep, 72);
  assert.equal(mild.optimal.sleep, 72);
  const combinedWeapon = {
    ...weapon,
    statusAdditionalCalcCorrectGraph: Array.from(
      { length: 150 },
      (_, a) => 0.01 + Math.min(a, 99) * 0.00005,
    ),
  };
  const started = Date.now();
  const balanced = opt.optimizeAttributes({
    ...request,
    weapon: combinedWeapon,
    scenario: { ...scenario, includeArcaneBonus: true },
    investment: { ...investment, priority: "arStatus" },
  });
  assert.equal(balanced.method, "bounded balance search");
  assert.equal(balanced.nativeOptimal.sleep, 72);
  assert(balanced.stats.arc > 10 && balanced.stats.arc < 99);
  assert(balanced.checked < 2000000, `Too many search visits: ${balanced.checked}`);
  console.log(
    `PASS: five-attribute balanced search: ${balanced.checked} visits, ${Date.now() - started} ms.`,
  );
  const multi = load("src/calculator/multiWeaponOptimizer.ts");
  const sharedRequest = {
    ...request,
    weapons: [
      { id: "foot", weapon: combinedWeapon, tier: 1 },
      { id: "second", weapon: { ...combinedWeapon, name: "Second fixture" }, tier: 1 },
    ],
    minimumLocks: {},
    scenario: { ...scenario, includeArcaneBonus: true },
    investment: { ...investment, priority: "arStatus" },
  };
  const sharedStarted = Date.now();
  const shared = multi.optimizeMultiWeaponBuild(sharedRequest);
  assert.equal(shared.method, "bounded balance search");
  assert.equal(shared.weapons[0].nativeOptimal.sleep, 72);
  assert.deepEqual(shared.stats, balanced.stats);
  console.log(
    `PASS: shared five-attribute fixture: ${shared.checked} visits, ${
      Date.now() - sharedStarted
    } ms.`,
  );
  const sixStarted = Date.now();
  const six = multi.optimizeMultiWeaponBuild({
    ...sharedRequest,
    weapons: Array.from({ length: 6 }, (_, i) => ({
      id: `fixture-${i}`,
      tier: i < 3 ? 1 : 2,
      weapon: {
        ...combinedWeapon,
        name: `Fixture ${i}`,
        attributeScaling: [
          { str: 0.2 + i * 0.12, dex: 0.8 - i * 0.08, int: 0.4 + i * 0.1, fai: 0.9 - i * 0.1 },
        ],
      },
    })),
  });
  assert.equal(six.method, "bounded balance search");
  assert(six.weapons.every((w) => w.nativeOptimal.sleep === 72));
  console.log(
    `PASS: six-weapon mixed scaling fixture: ${six.checked} visits, ${Date.now() - sixStarted} ms.`,
  );

  console.log(
    "PASS: Dane Soporific Footwork numerical curve, exact maximum and two efficient thresholds.",
  );
}

{
  for (const [rate, stage] of [
    [0, "capped"],
    [0.01, "severe"],
    [0.55, "severe"],
    [0.999, "severe"],
    [1, "diminishing"],
    [1.99, "diminishing"],
    [2, "efficient"],
    [5, "efficient"],
  ]) {
    assert.equal(eff.numericalReturnStage(rate), stage);
    assert.equal(eff.affordableStage(rate, 100, rate), stage);
    const values = Array.from({ length: 100 }, (_, i) => i * rate);
    assert.equal(
      eff.analyzeScalingProfile({ values, displayed: values.map(Math.floor), min: 1 }, 20).stage,
      stage,
    );
  }
  const migrated = inv.normalizePlayerInvestment({
    budget: 8,
    priority: "arStatus",
    strategy: "maximum",
    returns: { ar: 0.05, spell: 10, status: 2 },
  });
  assert.equal(migrated.priority, "arStatus");
  assert.equal(migrated.budget, 8);
  assert.equal(migrated.strategy, undefined);
  assert.equal(migrated.returns, undefined);
  assert.deepEqual(
    settings.normalizeAppPatch({ attributeInvestment: migrated }, ["reforged"], new Set([0]))
      .attributeInvestment,
    migrated,
  );
  console.log("PASS: absolute efficiency bands and migration of obsolete investment controls.");
}

// Regression: slow Reforged Arcane buildup and combined numerical returns.
{
  const opt = load("src/calculator/attributeOptimizer.ts");
  const multi = load("src/calculator/multiWeaponOptimizer.ts");
  const efficiency = load("src/calculator/investmentEfficiency.ts");
  const sleep = calc.AttackPowerType.SLEEP;
  const investment = {
    ...inv.normalizeInvestment({
      startingClass: "hero",
      budget: 6,
      strategy: "efficient",
    }),
    priority: "status",
  };
  const floors = inv.investmentMinimums(investment);
  const scenario = {
    ...classScenario,
    attributes: floors,
    regularUpgradeLevel: 0,
    specialUpgradeLevel: 0,
    twoHanding: false,
    includeArcaneBonus: true,
    disableTwoHandingAttackPowerBonus: true,
  };
  const weapon = {
    ...hybridWeapon,
    name: "Slow buildup fixture",
    weaponName: "Slow buildup fixture",
    sorceryTool: false,
    incantationTool: false,
    requirements: {},
    attack: [{ [phys]: 100, [sleep]: 72 }],
    attributeScaling: [{ str: 1 }],
    attackElementCorrect: { [phys]: { str: true } },
    calcCorrectGraphs: {
      ...hybridWeapon.calcCorrectGraphs,
      [phys]: flatLinear.map((v) => v * 0.75),
    },
    statusAdditionalCalcCorrectGraph: Array.from({ length: 150 }, (_, i) =>
      i <= 80 ? 0.01 + i * 0.00005 : 0.014 + (Math.min(i - 80, 19) * 0.001) / 19,
    ),
    attackElementInfluence: undefined,
  };
  const request = { weapon, scenario, investment, locked: [] };
  assert.equal(efficiency.normalizeReturns(undefined).status, 0.1);
  assert.equal(efficiency.normalizeReturns({ status: 1 }).status, 1);
  const status = opt.optimizeAttributes(request);
  assert.equal(status.stats.arc, floors.arc + 6);
  assert(Math.abs(status.optimal.sleep - status.current.sleep - 2.16) < 1e-8);
  const fixedScenario = { ...scenario, includeArcaneBonus: false };
  const fixed = opt.optimizeAttributes({ ...request, scenario: fixedScenario });
  assert.equal(fixed.paidPoints, 0);
  const combinedRequest = { ...request, investment: { ...investment, priority: "arStatus" } };
  const combined = opt.optimizeAttributes(combinedRequest);
  const migratedInvestment = inv.normalizeInvestment({ ...investment, priority: "status" });
  assert.equal(migratedInvestment.priority, "arStatus");
  assert.deepEqual(
    opt.optimizeAttributes({ ...combinedRequest, investment: migratedInvestment }).stats,
    combined.stats,
  );
  const fixedCombined = opt.optimizeAttributes({ ...combinedRequest, scenario: fixedScenario });
  assert.equal(fixedCombined.stats.str, floors.str + 6);
  assert.equal(fixedCombined.stats.arc, floors.arc);
  // Independent brute-force oracle for balanced scaling progress.
  const evaluate = (stats) =>
    calc.default({
      ...batch.attackOptions(weapon, scenario),
      attributes: stats,
      investedAttributes: stats,
      skipScalingEfficiency: true,
    });
  const base = evaluate(floors);
  const ref = evaluate({ str: 99, dex: 99, int: 99, fai: 99, arc: 99 });
  assert.equal(base.nativeStatusBuildup[sleep], 72);
  assert.equal(base.attackPower[sleep], base.effectiveStatusBuildup[sleep]);
  assert.equal(ref.nativeStatusBuildup[sleep], 72);
  assert.equal(ref.attackPower[sleep], ref.effectiveStatusBuildup[sleep]);
  assert.equal(base.baseAttackPower[sleep], 72);
  assert(Math.abs(ref.effectiveStatusBuildup[sleep] - 108) < 1e-8);
  assert.equal(combined.nativeOptimal.sleep, 72);
  let maximum = -Infinity;
  for (let str = 0; str <= 6; str++)
    for (let arc = 0; arc <= 6 - str; arc++) {
      const stats = { ...floors, str: floors.str + str, arc: floors.arc + arc };
      const r = calc.default({
        ...batch.attackOptions(weapon, scenario),
        attributes: stats,
        investedAttributes: stats,
        skipScalingEfficiency: true,
      });
      const a =
        (100 * (r.attackPower[phys] - base.attackPower[phys])) /
        (ref.attackPower[phys] - base.attackPower[phys]);
      const b =
        (100 * (r.effectiveStatusBuildup[sleep] - base.effectiveStatusBuildup[sleep])) /
        (ref.effectiveStatusBuildup[sleep] - base.effectiveStatusBuildup[sleep]);
      maximum = Math.max(maximum, Math.min(a, b) + (0.001 * (a + b)) / 2);
    }
  assert(Math.abs(combined.rankingScore - maximum) < 1e-7);
  const shared = multi.optimizeMultiWeaponBuild({
    ...combinedRequest,
    weapons: [
      { id: "a", weapon, tier: 1 },
      { id: "b", weapon: { ...weapon, name: "Second fixture" }, tier: 1 },
    ],
    minimumLocks: {},
  });
  assert.equal(shared.paidPoints, 6);
  assert.deepEqual(shared.stats, combined.stats);
  const repeated = opt.optimizeAttributes({
    ...combinedRequest,
    scenario: { ...scenario, attributes: combined.stats },
  });
  assert.deepEqual(repeated.stats, combined.stats);
  console.log("PASS: slow status gains, fixed buildup, combined AR returns and shared allocation.");
}

// Regression: status-only maximization without a minimum gain.
{
  const opt = load("src/calculator/attributeOptimizer.ts");
  const multi = load("src/calculator/multiWeaponOptimizer.ts");
  const sleep = calc.AttackPowerType.SLEEP;
  const bleed = calc.AttackPowerType.BLEED;
  const investment = {
    ...inv.normalizeInvestment({
      startingClass: "hero",
      budget: 6,
      strategy: "efficient",
    }),
    priority: "status",
  };
  const floors = inv.investmentMinimums(investment);
  const scenario = {
    ...classScenario,
    attributes: floors,
    regularUpgradeLevel: 0,
    specialUpgradeLevel: 0,
    twoHanding: false,
    includeArcaneBonus: true,
    disableTwoHandingAttackPowerBonus: true,
  };
  const weapon = {
    ...hybridWeapon,
    name: "Very slow buildup",
    weaponName: "Very slow buildup",
    sorceryTool: false,
    incantationTool: false,
    requirements: {},
    attack: [{ [phys]: 100, [sleep]: 6 }],
    attributeScaling: [{ str: 1 }],
    attackElementCorrect: { [phys]: { str: true } },
    calcCorrectGraphs: {
      ...hybridWeapon.calcCorrectGraphs,
      [phys]: flatLinear.map((v) => v * 0.75),
    },
    statusAdditionalCalcCorrectGraph: Array.from({ length: 150 }, (_, i) => 0.01 + i * 0.00005),
    attackElementInfluence: undefined,
  };
  const request = { weapon, scenario, investment, locked: [] };
  // +0.03 buildup per point: below the colour threshold, but still worth investing in status mode.
  const status = opt.optimizeAttributes(request);
  assert.equal(status.paidPoints, 6);
  assert.equal(status.stats.arc, floors.arc + 6);
  assert(Math.abs(status.optimal.sleep - status.current.sleep - 0.18) < 1e-8);
  assert.equal(status.maximum.paidPoints, status.paidPoints);
  const fixed = opt.optimizeAttributes({
    ...request,
    scenario: { ...scenario, includeArcaneBonus: false },
  });
  assert.equal(fixed.paidPoints, 0);
  const cappedWeapon = {
    ...weapon,
    statusAdditionalCalcCorrectGraph: Array.from(
      { length: 150 },
      (_, i) => 0.01 + Math.min(i, floors.arc + 2) * 0.00005,
    ),
  };
  assert.equal(opt.optimizeAttributes({ ...request, weapon: cappedWeapon }).paidPoints, 2);
  const locked = opt.optimizeAttributes({ ...request, locked: ["arc"] });
  assert.equal(locked.paidPoints, 0);
  const repeated = opt.optimizeAttributes({
    ...request,
    scenario: { ...scenario, attributes: status.stats },
  });
  assert.deepEqual(repeated.stats, status.stats);
  const combined = opt.optimizeAttributes({
    ...request,
    investment: { ...investment, priority: "arStatus" },
  });
  assert(combined.stats.str > floors.str);
  assert(combined.stats.arc > floors.arc);
  const sharedReq = {
    ...request,
    weapons: [
      { id: "a", weapon, tier: 1 },
      { id: "b", weapon: { ...weapon, name: "Other" }, tier: 1 },
    ],
    minimumLocks: {},
  };
  const shared = multi.optimizeMultiWeaponBuild(sharedReq);
  assert.equal(shared.stats.arc, floors.arc + 6);
  assert.equal(shared.paidPoints, 6);
  assert.equal(
    multi.optimizeMultiWeaponBuild({
      ...sharedReq,
      scenario: { ...scenario, includeArcaneBonus: false },
    }).paidPoints,
    0,
  );
  const classes = opt.compareStartingClasses(request);
  for (const row of classes.filter((row) => row.result)) {
    assert.equal(row.result.priority, "arStatus");
  }
  // Two status effects with very different bases must be compared by normalized buildup.
  const two = {
    ...weapon,
    attack: [{ [phys]: 100, [sleep]: 6, [bleed]: 120 }],
    attributeScaling: [{ str: 1, arc: 1 }],
    attackElementCorrect: { [phys]: { str: true }, [sleep]: { str: true }, [bleed]: { arc: true } },
    calcCorrectGraphs: {
      ...weapon.calcCorrectGraphs,
      [sleep]: flatLinear,
      [bleed]: flatLinear.map((v) => v * 0.2),
    },
    statusAdditionalCalcCorrectGraph: undefined,
  };
  const twoScenario = { ...scenario, includeArcaneBonus: false };
  const evaluate = (stats) =>
    calc.default({
      ...batch.attackOptions(two, twoScenario),
      attributes: stats,
      investedAttributes: stats,
      skipScalingEfficiency: true,
    });
  const reference = evaluate({ str: 99, dex: 99, int: 99, fai: 99, arc: 99 });
  const value = (stats) => {
    const r = evaluate(stats);
    return (
      (r.attackPower[sleep] / reference.attackPower[sleep] +
        r.attackPower[bleed] / reference.attackPower[bleed]) /
      2
    );
  };
  let best = -Infinity;
  for (let str = 0; str <= 6; str++)
    for (let arc = 0; arc <= 6 - str; arc++) {
      best = Math.max(best, value({ ...floors, str: floors.str + str, arc: floors.arc + arc }));
    }
  assert(
    Math.abs(
      value(opt.optimizeAttributes({ ...request, weapon: two, scenario: twoScenario }).stats) -
        best,
    ) < 1e-8,
  );
  console.log(
    "PASS: pure status maximization, slow gains, caps, locks, shared status, classes and normalized multiple statuses.",
  );
}

// Compare conditional component bounds against exhaustive search, including
// mixed tiers, signed scores, Arcane interactions and unused budgets.
{
  const { searchConditionalBuild, searchBalancedBuild } = load(
    "src/calculator/balancedBuildSearch.ts",
  );
  const min = { str: 10, dex: 10, int: 10, fai: 10, arc: 10 };
  const max = Object.fromEntries(Object.keys(min).map((k) => [k, 15]));
  for (let n = 0; n < 40; n++) {
    const components = (s) => [
      s.str * (1 + (n % 3)) + s.dex,
      (s.int + s.fai) * (1 + s.arc / 100),
      s.arc - s.str - s.dex,
    ];
    const project = (v) => [Math.min(v[0], v[1]) + 0.001 * (v[0] + v[1]), v[2], v[1]];
    const evaluate = (s) => project(components(s));
    const options = {
      minimums: min,
      maximums: max,
      current: min,
      extra: n % 9,
      additive: false,
      active: Object.keys(min),
      evaluate,
      groups: n % 2 ? [[0, 1], [2]] : [[0], [1, 2]],
      signed: true,
    };
    const actual = searchConditionalBuild({ ...options, components, project });
    const oracle = searchBalancedBuild(options);
    assert.deepEqual(actual.scores, oracle.scores);
    assert.equal(
      Object.values(actual.stats).reduce((a, b) => a + b, 0),
      Object.values(oracle.stats).reduce((a, b) => a + b, 0),
    );
  }
  console.log("PASS: conditional shared bounds versus exhaustive oracle.");
}

// Independent edition filters, including explicitly selected families.
{
  const { tarnishedWeaponNames } = load("src/tarnishedWeapons.ts");
  const filter = load("src/search/filterWeapons.ts").default;
  const base = { weaponName: "Base", affinityId: 0, dlc: false };
  const dlc = { weaponName: "DLC", affinityId: 0, dlc: true };
  const tarnished = tarnishedWeaponNames.flatMap((weaponName) =>
    [0, 1].map((affinityId) => ({ weaponName, affinityId, dlc: affinityId === 1 })),
  );
  const all = [base, dlc, ...tarnished];
  for (const includeDLC of [false, true]) {
    for (const includeTarnished of [false, true]) {
      for (const selectedWeapons of [new Set(), new Set(all.map((w) => w.weaponName))]) {
        assert.deepEqual(
          filter(all, {
            weaponTypes: new Set(),
            affinityIds: new Set(),
            selectedWeapons,
            includeDLC,
            includeTarnished,
          }),
          [base, ...(includeDLC ? [dlc] : []), ...(includeTarnished ? tarnished : [])],
        );
      }
    }
  }
  assert.equal(
    settings.normalizeAppPatch({ includeTarnished: false }, ["reforged"], new Set([0]))
      .includeTarnished,
    false,
  );
  console.log("PASS: independent DLC and Tarnished family filters and saved preference.");
}
