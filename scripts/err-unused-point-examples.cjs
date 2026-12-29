#!/usr/bin/env node
// Read-only diagnostics for the screenshot setup. No files or settings changed.
"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const root = process.cwd(),
  ts = require(process.env.ERR_TYPESCRIPT_PATH || require.resolve("typescript", { paths: [root] }));
const cache = new Map();
function load(file) {
  file = path.resolve(root, file);
  if (cache.has(file)) return cache.get(file).exports;
  const mod = { exports: {} };
  cache.set(file, mod);
  const c = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    fileName: file,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    reportDiagnostics: true,
  });
  assert.equal(
    c.diagnostics.filter((d) => d.category === ts.DiagnosticCategory.Error).length,
    0,
    file,
  );
  new Function("require", "module", "exports", c.outputText)(
    (id) => {
      if (!id.startsWith(".")) throw Error("Unexpected dependency " + id);
      return load(path.resolve(path.dirname(file), id));
    },
    mod,
    mod.exports,
  );
  return mod.exports;
}
const { parseRegulationData } = load("src/regulationPacking.ts"),
  { decodeRegulationData } = load("src/regulationData.ts");
const { normalizeInvestment, investmentMinimums, spentAttributePoints } = load(
  "src/calculator/attributeInvestment.ts",
);
const { optimizeAttributes } = load("src/calculator/attributeOptimizer.ts");
const { optimizeMultiWeaponBuild } = load("src/calculator/multiWeaponOptimizer.ts");
const { attackOptions } = load("src/calculator/weaponBatch.ts");
const { adjustAttributesForTwoHanding, allAttributes, allDamageTypes } = load(
  "src/calculator/calculator.ts",
);
const registry = fs.readFileSync(path.join(root, "src/app/regulationVersions.tsx"), "utf8");
const file = registry.match(/regulation-reforged-[\w.-]+\.js\b/)?.[0];
if (!file) throw Error("No Reforged database registered.");
const weapons = decodeRegulationData(
  parseRegulationData(fs.readFileSync(path.join(root, "public", file), "utf8")),
  { statusAdditionalCalcCorrectGraphId: 1007 },
);
const investment = normalizeInvestment({
  startingClass: "samurai",
  budget: 104,
  levelBudget: { level: 200, vigor: 56, mind: 21, endurance: 46 },
  priority: "ar",
  graftedRunesEnabled: true,
  graftedRunes: { str: 4, dex: 4, int: 4, fai: 4, arc: 4 },
});
const floors = investmentMinimums(investment),
  scenario = {
    attributes: floors,
    twoHanding: true,
    regularUpgradeLevel: 25,
    specialUpgradeLevel: 10,
    maxSpecialUpgradeLevel: 10,
    disableTwoHandingAttackPowerBonus: true,
    includeArcaneBonus: true,
    ineffectiveAttributePenalty: 0.5,
  };
assert.equal(investment.budget, 104);
console.log("Database:", file, "Budget:", investment.budget, "Protected floors:", floors);
// Verify the named examples against the actual local engine before scanning.
console.log("\nNamed shared-build checks (Tier 1, AR priority, no locks):");
for (const names of [
  ["Ripple Blade", "Ripple Crescent Halberd"],
  ["Coded Sword", "Cipher Pata"],
  ["Soldier's Crossbow", "Light Crossbow"],
]) {
  const pair = names.map((name) => weapons.find((w) => w.name === name));
  if (pair.some((w) => !w)) {
    console.warn("Missing variant:", names.join(" + "));
    continue;
  }
  const r = optimizeMultiWeaponBuild({
    weapons: pair.map((weapon, i) => ({ id: String(i), weapon, tier: 1 })),
    scenario,
    investment,
    locked: [],
    minimumLocks: {},
  });
  console.log(
    names.join(" + "),
    "|",
    r.paidPoints,
    "used,",
    r.budget - r.paidPoints,
    "unused | stats",
    allAttributes.map((a) => r.stats[a]).join("/"),
  );
}
// For a guaranteed short search, screen for at most one AR-relevant attribute,
// with no influence clamps. Include only weapons whose active stat(s) at 99
// plus every requirement still leave at least one point. Then verify in engine.
const candidates = [];
for (const weapon of weapons) {
  const options = attackOptions(weapon, scenario),
    attack = weapon.attack[options.upgradeLevel],
    types = allDamageTypes.filter((t) => (attack[t] ?? 0) > 0);
  if (
    !types.length ||
    types.some((t) => Object.keys(weapon.attackElementInfluence?.[t] ?? {}).length)
  )
    continue;
  const active = allAttributes.filter((a) =>
    types.some(
      (t) =>
        !!weapon.attackElementCorrect[t]?.[a] && !!weapon.attributeScaling[options.upgradeLevel][a],
    ),
  );
  if (active.length > 1) continue;
  const stats = { ...floors };
  for (const a of allAttributes) {
    while (
      stats[a] <= 99 &&
      adjustAttributesForTwoHanding({ weapon, attributes: stats, twoHanding: true })[a] <
        (weapon.requirements[a] ?? 0)
    )
      stats[a]++;
  }
  if (allAttributes.some((a) => stats[a] > 99)) continue;
  for (const a of active) stats[a] = 99;
  const upperCost = spentAttributePoints(stats, investment);
  if (upperCost >= investment.budget) continue;
  candidates.push({ weapon, active: active.join(",") || "none", upperCost });
}
candidates.sort((a, b) => a.upperCost - b.upperCost || a.weapon.name.localeCompare(b.weapon.name));
const unique = new Set(),
  verified = [];
for (const c of candidates) {
  if (unique.has(c.weapon.weaponName)) continue;
  unique.add(c.weapon.weaponName);
  try {
    const result = optimizeAttributes({
      weapon: c.weapon,
      scenario,
      investment,
      locked: [],
      minimumLocks: {},
    });
    if (result.paidPoints < investment.budget) verified.push({ ...c, result });
  } catch (e) {
    console.warn("Skipped", c.weapon.name, e.message);
  }
  if (verified.length >= 12) break;
}
console.log("\nVerified single-weapon examples (AR priority, no locks):");
console.table(
  verified.map(({ weapon, result, active }) => ({
    weapon: weapon.name,
    upgrade: attackOptions(weapon, scenario).upgradeLevel,
    active,
    used: result.paidPoints,
    unused: result.budget - result.paidPoints,
    AR: result.optimal.ar.toFixed(2),
    stats: allAttributes.map((a) => result.stats[a]).join("/"),
  })),
);
// Same-tier pairs with the same scaling attribute are likely to leave points.
let pairs = 0;
for (let i = 0; i < verified.length && pairs < 5; i++)
  for (let j = i + 1; j < verified.length && pairs < 5; j++) {
    const a = verified[i],
      b = verified[j];
    if (a.active !== b.active && a.active !== "none" && b.active !== "none") continue;
    try {
      const r = optimizeMultiWeaponBuild({
        weapons: [
          { id: "a", weapon: a.weapon, tier: 1 },
          { id: "b", weapon: b.weapon, tier: 1 },
        ],
        scenario,
        investment,
        locked: [],
        minimumLocks: {},
      });
      if (r.paidPoints < r.budget) {
        console.log(
          "Verified pair:",
          a.weapon.name,
          "+",
          b.weapon.name,
          "|",
          r.paidPoints,
          "used,",
          r.budget - r.paidPoints,
          "unused | stats",
          allAttributes.map((k) => r.stats[k]).join("/"),
        );
        pairs++;
      }
    } catch (e) {
      console.warn("Pair skipped:", e.message);
    }
  }
if (!verified.length)
  console.log(
    "No unlocked examples found in the screened subset. This does not prove no examples exist. Use the exact-lock test in the instructions.",
  );
if (!pairs) console.log("No unlocked pair found in the screened subset. Use the exact-lock test.");
