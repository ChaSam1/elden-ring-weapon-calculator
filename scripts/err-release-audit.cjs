#!/usr/bin/env node
// Read-only Phase J audit. Run from the calculator root after yarn build.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { gzipSync } = require("node:zlib");
const { createHash } = require("node:crypto");
const assert = require("node:assert/strict");
const { performance } = require("node:perf_hooks");
const root = process.cwd();
const errors = [],
  warnings = [];
const fail = (s) => {
  errors.push(s);
  console.error("FAIL:", s);
};
const warn = (s) => {
  warnings.push(s);
  console.warn("REVIEW:", s);
};
const hash = (b) => createHash("sha256").update(b).digest("hex");
const size = (b) => ({ bytes: b.length, gzipBytes: gzipSync(b).length });
const filesUnder = (d) =>
  fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    const f = path.join(d, e.name);
    return e.isDirectory() ? filesUnder(f) : e.isFile() ? [f] : [];
  });
const plain = (r) =>
  Object.fromEntries(Object.entries(r).filter(([, v]) => typeof v !== "function"));
function loadCore() {
  const ts = require(process.env.ERR_TYPESCRIPT_PATH ||
    require.resolve("typescript", { paths: [root] }));
  const modules = new Map();
  function load(file) {
    file = path.resolve(root, file);
    if (modules.has(file)) return modules.get(file).exports;
    const compiled = ts.transpileModule(fs.readFileSync(file, "utf8"), {
      fileName: file,
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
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
        if (!id.startsWith(".")) throw Error("Unexpected dependency: " + id);
        return load(path.resolve(path.dirname(file), id));
      },
      mod,
      mod.exports,
    );
    return mod.exports;
  }
  return {
    ...load("src/regulationPacking.ts"),
    ...load("src/regulationData.ts"),
    ...load("src/calculator/weaponBatch.ts"),
    calc: load("src/calculator/calculator.ts"),
  };
}
function finiteValues(o, prefix = "") {
  if (typeof o === "number" && !Number.isFinite(o)) return prefix;
  if (o && typeof o === "object")
    for (const [k, v] of Object.entries(o)) {
      const found = finiteValues(v, `${prefix}.${k}`);
      if (found) return found;
    }
}
function main() {
  const registry = fs.readFileSync(path.join(root, "src/app/regulationVersions.tsx"), "utf8");
  const dbNames = [...new Set(registry.match(/regulation-[\w.-]+\.js\b/g) || [])];
  if (!dbNames.length)
    throw Error("No regulation URLs found in registry. Run from the repository root.");
  const build = path.join(root, "build");
  if (!fs.existsSync(path.join(build, "index.html")))
    throw Error("Production build missing. Run yarn tsc --noEmit && yarn build first.");
  const html = fs.readFileSync(path.join(build, "index.html"), "utf8");
  const assets = filesUnder(build)
    .map((f) => path.relative(build, f).replace(/\\/g, "/"))
    .filter((f) => /\.(js|css)$/.test(f) && !/^regulation-/.test(f));
  const declared = new Set();
  for (const m of html.matchAll(/<(?:script|link)\b[^>]*>/gi)) {
    const tag = m[0];
    if (!/\b(?:type=["']module["']|rel=["'](?:modulepreload|stylesheet)["'])/i.test(tag)) continue;
    const url = tag.match(/\b(?:src|href)=["']([^"']+)["']/i)?.[1];
    if (!url || /^(?:https?:|\/\/)/.test(url)) continue;
    const clean = url
      .split(/[?#]/)[0]
      .replace(/^\/elden-ring-weapon-calculator\//, "")
      .replace(/^\.\//, "")
      .replace(/^\//, "");
    declared.add(clean);
    if (!fs.existsSync(path.join(build, clean))) fail(`HTML references missing asset: ${clean}`);
  }
  const assetRows = assets.sort().map((file) => ({
    file,
    kind: declared.has(file)
      ? "HTML entry/preload"
      : /worker/i.test(file)
      ? "worker candidate"
      : /WeaponInsights/i.test(file)
      ? "lazy tools candidate"
      : "other chunk",
    ...size(fs.readFileSync(path.join(build, file))),
  }));
  console.log("\nProduction JS/CSS files (excluding regulation JSON):");
  console.table(assetRows);
  const sum = (rows) => ({
    files: rows.length,
    bytes: rows.reduce((a, r) => a + r.bytes, 0),
    gzipBytes: rows.reduce((a, r) => a + r.gzipBytes, 0),
  });
  console.table([
    { category: "HTML-declared JS/CSS", ...sum(assetRows.filter((r) => declared.has(r.file))) },
    { category: "All emitted JS/CSS", ...sum(assetRows) },
  ]);
  if (!assetRows.some((r) => /weaponAttack.*worker|weaponAttack\.worker/i.test(r.file)))
    warn("Weapon calculation worker filename not recognized; confirm in Network tab.");
  if (!assetRows.some((r) => /regulationDecode.*worker|regulationDecode\.worker/i.test(r.file)))
    warn("Regulation decode worker filename not recognized; confirm in Network tab.");
  if (!assetRows.some((r) => /WeaponInsights/i.test(r.file)))
    warn("Lazy WeaponInsights chunk filename not recognized; verify first opening in Network tab.");
  if (/rel=["']preload["'][^>]*regulation-|regulation-[^>]*rel=["']preload["']/i.test(html))
    warn("A regulation preload is present in the built HTML; check whether it is still needed.");
  const core = loadCore();
  const rows = [];
  for (const name of dbNames) {
    try {
      const src = path.join(root, "public", name),
        dst = path.join(build, name);
      if (!fs.existsSync(src) || !fs.existsSync(dst)) throw Error("Missing public or build copy");
      const raw = fs.readFileSync(src),
        built = fs.readFileSync(dst);
      assert.equal(hash(raw), hash(built), "Public/build database hash mismatch");
      const t0 = performance.now();
      const data = core.parseRegulationData(raw.toString("utf8"));
      assert.ok(Array.isArray(data.weapons) && data.weapons.length, "No encoded weapons");
      const t1 = performance.now();
      const reforged = name.startsWith("regulation-reforged-");
      const convergence = name.startsWith("regulation-convergence-");
      const weapons = core.decodeRegulationData(
        data,
        reforged ? { statusAdditionalCalcCorrectGraphId: 1007 } : {},
      );
      const t2 = performance.now();
      assert.equal(weapons.length, data.weapons.length, "Decoded count mismatch");
      // Compare the synchronous result to the serializable worker core + hydration path
      // for every weapon under two explicitly defined scenarios. Not a browser worker test.
      let compared = 0;
      for (const weapon of weapons) {
        for (const high of [false, true]) {
          const scenario = {
            attributes: high
              ? { str: 40, dex: 60, int: 35, fai: 46, arc: 50 }
              : { str: 8, dex: 10, int: 7, fai: 6, arc: 6 },
            regularUpgradeLevel: high ? (convergence ? 15 : 25) : 0,
            specialUpgradeLevel: high ? 10 : 0,
            maxSpecialUpgradeLevel: 10,
            twoHanding: high,
            disableTwoHandingAttackPowerBonus: reforged,
            includeArcaneBonus: high,
            ineffectiveAttributePenalty: reforged ? 0.5 : undefined,
          };
          const opts = core.attackOptions(weapon, scenario);
          const a = core.calc.default(opts);
          const b = core.calc.attachWeaponAnalysis(
            opts,
            structuredClone(core.calculateCoreAttack(weapon, scenario)),
          );
          assert.deepEqual(plain(a), plain(b), `${weapon.name}: result mismatch`);
          const bad = finiteValues(plain(a));
          if (bad) throw Error(`${weapon.name}: non-finite result at ${bad}`);
          compared++;
        }
      }
      rows.push({
        database: name,
        format: JSON.parse(raw.toString("utf8")).weaponEncoding || "legacy",
        weapons: weapons.length,
        ...size(raw),
        parseMs: +(t1 - t0).toFixed(2),
        decodeMs: +(t2 - t1).toFixed(2),
        comparisons: compared,
        buildMatches: true,
      });
    } catch (e) {
      fail(`${name}: ${e.message}`);
    }
  }
  console.log("\nRegistered regulation databases:");
  console.table(rows);
  console.log("\nAudit summary:", {
    registeredDatabases: dbNames.length,
    passedDatabases: rows.length,
    coreComparisons: rows.reduce((a, r) => a + r.comparisons, 0),
    errors: errors.length,
    reviewItems: warnings.length,
  });
  console.log(
    "Sizes are local gzip estimates, not measured network transfer. HTML-declared assets are not a full transitive dependency analysis. Decode timings are single Node samples, not browser timings. Core equivalence is not in-game verification or a real-worker integration test.",
  );
  console.log(
    errors.length
      ? "FAIL — resolve reported errors before deployment."
      : "PASS — static and core-data audit; browser release checks still required.",
  );
  if (errors.length) process.exitCode = 1;
}
try {
  main();
} catch (e) {
  console.error("Audit could not complete:", e.message);
  process.exitCode = 1;
}
