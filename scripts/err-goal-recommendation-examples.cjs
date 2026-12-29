#!/usr/bin/env node
// Read-only goal-aware recommendation diagnostic. No files or settings changed.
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
const { normalizeInvestment, validOptimizerAllocation } = load(
  "src/calculator/attributeInvestment.ts",
);
const { recommendBuild } = load("src/calculator/buildRecommendations.ts");
const { WeaponType } = load("src/calculator/weaponTypes.ts");
const registry = fs.readFileSync(path.join(root, "src/app/regulationVersions.tsx"), "utf8");
const file = registry.match(/regulation-reforged-[\w.-]+\.js\b/)?.[0];
if (!file) throw Error("No Reforged database registered.");
const catalog = decodeRegulationData(
  parseRegulationData(fs.readFileSync(path.join(root, "public", file), "utf8")),
  { statusAdditionalCalcCorrectGraphId: 1007 },
);
const investment = normalizeInvestment({
  startingClass: "samurai",
  budget: 90,
  priority: "ar",
  graftedRunesEnabled: true,
  graftedRunes: { str: 4, dex: 4, int: 4, fai: 4, arc: 4 },
});
const attributes = { str: 99, dex: 26, int: 13, fai: 12, arc: 12 };
assert(
  validOptimizerAllocation(attributes, investment),
  "Screenshot setup is no longer legal in this regulation.",
);
const scenario = {
  attributes,
  investedAttributes: attributes,
  twoHanding: false,
  regularUpgradeLevel: 25,
  specialUpgradeLevel: 10,
  maxSpecialUpgradeLevel: 10,
  disableTwoHandingAttackPowerBonus: true,
  includeArcaneBonus: true,
  ineffectiveAttributePenalty: 0.5,
};
const request = {
  catalog,
  scenario,
  investment,
  excludedIds: [],
  selectedFamilies: [],
  filters: {
    groups: ["melee"],
    physical: [],
    categories: [WeaponType.COLOSSAL_SWORD, WeaponType.GREATAXE, WeaponType.COLOSSAL_WEAPON],
    affinities: [],
  },
};
console.log(
  "Database:",
  file,
  "Stats:",
  attributes,
  "Paid budget:",
  investment.budget,
  "No selected families excluded.",
);
for (const [focus, affinities] of [
  ["general", []],
  ["damage", []],
  ["poise", []],
  ["stance", []],
  ["critical", []],
  ["poise", [1]],
]) {
  const result = recommendBuild({ ...request, filters: { ...request.filters, focus, affinities } });
  console.log(
    "\nFocus:",
    focus,
    affinities.length ? "(Heavy only)" : "(all affinities)",
    "| screened",
    result.screened,
    "| budget-optimized",
    result.compared,
  );
  console.table(
    result.items.map((w) => ({
      weapon: w.name,
      AR: w.metrics.ar.toFixed(2),
      poise: w.poise.toFixed(2),
      critical: w.critical.toFixed(2),
      utilization: w.utilization.toFixed(1),
      budgetEfficiency: w.efficiency?.toFixed(1) ?? "estimate",
      score: w.score.toFixed(1),
      alternative: w.alternative?.name ?? "—",
    })),
  );
  if (affinities.length)
    assert(
      result.items.every((w) => w.affinityId === 1),
      "Heavy affinity filter failed.",
    );
  assert(result.items.length <= 2);
  assert(new Set(result.items.map((w) => w.family)).size === result.items.length);
}
console.log(
  "PASS: local regulation goal discovery and Heavy-only filter checks. Compare actual rankings above; no preset guarantees a particular affinity.",
);
