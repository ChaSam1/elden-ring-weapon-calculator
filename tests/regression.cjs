// Runs against the current repository; no old installer or backup required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require(process.env.ERR_TYPESCRIPT_PATH || 'typescript');
const { makeFixture } = require('./fixture.cjs');
const root = path.resolve(__dirname, '..');
const modules = new Map();
function load(relative) {
  const file = path.resolve(root, relative);
  if (file.endsWith('.webp')) return file;
  if (modules.has(file)) return modules.get(file).exports;
  const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    fileName: file, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, reportDiagnostics: true,
  });
  assert.equal(compiled.diagnostics.filter(d => d.category === ts.DiagnosticCategory.Error).length, 0, file);
  const mod = { exports: {} };
  modules.set(file, mod);
  new Function('require', 'module', 'exports', compiled.outputText)(id => {
    if (id.startsWith('.')) return load(path.resolve(path.dirname(file), id));
    throw Error('Unexpected browser dependency in pure-module test: ' + id);
  }, mod, mod.exports);
  return mod.exports;
}
const plain = value => Object.fromEntries(Object.entries(value).filter(([, v]) => typeof v !== 'function'));
const calc = load('src/calculator/calculator.ts');
const batch = load('src/calculator/weaponBatch.ts');
const pack = load('src/regulationPacking.ts');
const { decodeRegulationData } = load('src/regulationData.ts');
const insights = load('src/app/weaponTable/weaponInsights.ts');
const prefs = load('src/app/weaponTable/tablePreferences.ts');
const { sortWeapons } = load('src/search/sortWeapons.ts');
const fixture = JSON.parse(JSON.stringify(makeFixture()));
const packed = pack.packRegulationData(fixture);
assert.deepEqual(pack.parseRegulationData(JSON.stringify(packed)), fixture);
const weapons = decodeRegulationData(fixture, { statusAdditionalCalcCorrectGraphId: 1007 });
assert.deepEqual(decodeRegulationData(pack.parseRegulationData(JSON.stringify(packed)), { statusAdditionalCalcCorrectGraphId: 1007 }), weapons);
assert.equal(weapons.length, 150);
const rows = [];
for (let i = 0; i < weapons.length; i++) {
  const weapon = weapons[i];
  const scenario = { attributes: { str: 8+i%92, dex: 10+i%90, int: 11, fai: 25, arc: 40 }, regularUpgradeLevel: i%26, specialUpgradeLevel: i%11, maxSpecialUpgradeLevel: 10, twoHanding: i%2===0, disableTwoHandingAttackPowerBonus: i%3===0, includeArcaneBonus: i%2===0, ineffectiveAttributePenalty: .5 };
  const options = batch.attackOptions(weapon, scenario);
  const sync = calc.default(options);
  const hydrated = calc.attachWeaponAnalysis(options, structuredClone(batch.calculateCoreAttack(weapon, scenario)));
  assert.deepEqual(plain(hydrated), plain(sync), 'core result ' + i);
  if (i % 10 === 0) {
    for (const attr of calc.allAttributes) {
      assert.deepEqual(hydrated.getNextPointARGain(attr), sync.getNextPointARGain(attr));
      assert.deepEqual(hydrated.getScalingEfficiency(undefined, attr), sync.getScalingEfficiency(undefined, attr));
    }
    assert.deepEqual(plain(hydrated.evaluateWeaponScenario({str: 99}, options.upgradeLevel, true)), plain(sync.evaluateWeaponScenario({str: 99}, options.upgradeLevel, true)));
  }
  rows.push([weapon, sync]);
}
// Selected fixed baseline values from the pre-refactor source, rounded for portability.
const baseline = [0, 10, 99, 149].map(i => {
  const row = rows[i], result = row[1];
  return [insights.totalAR(result), insights.effectivePoise(row), insights.effectiveCrit(row), insights.effectiveStamina(row), result.getNextPointARGain('str').gain].map(n => Number(n.toFixed(7)));
});
assert.deepEqual(baseline, [[98.7581216,56.1,110.25,1.0395,0],[280.2807565,57.475,115.5,1.029,0.2518519],[248.70755,57.0625,114.975,1.03005,0],[510.5617474,63.9375,141.225,0.97755,0.7364578]]);
const sorted = sortWeapons(rows, 'totalAttack', false);
assert.equal(sorted.length, rows.length);
for (let i = 1; i < sorted.length; i++) assert(insights.totalAR(sorted[i-1][1]) >= insights.totalAR(sorted[i][1]));
assert(rows.filter(r => insights.matchesNumeric(r, {maxWeight: 3})).length === 0);
const profile = insights.getARProfile(rows[10][1], 'str', 8);
assert.equal(profile.length, 92);
assert.equal(profile, insights.getARProfile(rows[10][1], 'str', 8));
console.log('PASS: 150 decoded weapons, 150 core/hydrated results, 75 attribute pairs (marginal gains and caps), baseline, sorting, filters and graph cache.');

const settings = load('src/app/settingsValidation.ts');
assert.deepEqual(settings.normalizeAppPatch({attributes:{str:-1,dex:101},sortBy:'invalid',upgradeLevel:100,regulationVersionName:'no'}, ['reforged'], new Set([0])), {attributes:{str:8,dex:99},upgradeLevel:25});
assert.deepEqual(settings.normalizeNumericFilters({minAR:-1,maxWeight:0,minCrit:120,maxStamina:'10'}), {maxWeight:0,minCrit:120});
assert.deepEqual(settings.normalizePresets(JSON.parse('{"__proto__":{"hidden":[],"layout":{}},"valid":{"hidden":["x","x"],"layout":{"compact":true}}}')), {valid:{hidden:['x'],layout:settings.normalizeLayoutSettings({compact:true})}});
const supportedAffinities = new Set([0, -1, 23]);
for (const retired of ['latest', 'vanilla', 'convergence', 'clevers']) {
  assert.deepEqual(settings.normalizeReforgedAppPatch({regulationVersionName:retired,attributes:{str:42},affinityIds:[23],selectedWeapons:[{label:'Old',value:'Old',type:'Old'}]}, supportedAffinities), {attributes:{str:42},regulationVersionName:'reforged',affinityIds:[0,-1],selectedWeapons:[]});
}
assert.deepEqual(settings.normalizeReforgedAppPatch({regulationVersionName:'reforged',attributes:{str:42},affinityIds:[23]}, supportedAffinities), {regulationVersionName:'reforged',attributes:{str:42},affinityIds:[23]});
assert.deepEqual(settings.normalizeReforgedAppPatch({regulationVersionName:'invalid'},supportedAffinities), {});
console.log('PASS: retired regulation migration and Reforged preference preservation.');
const visibility = load('src/app/weaponTable/columnVisibility.ts');
assert.deepEqual(visibility.loadHiddenColumns(), visibility.defaultHiddenColumns);
const { resolveTableColumns } = load('src/app/weaponTable/resolveTableColumns.ts');
const col = key => ({key, header:key, render:()=>null});
const groups = [{key:'name',columns:[col('name')],sx:{minWidth:320}}, {key:'attack',columns:[col('0Attack'),col('2Attack'),col('totalAttack')],sx:{width:300}}, {key:'misc',columns:[col('weight')],sx:{width:100}}];
const layout = {...prefs.defaultLayout, hideEmpty:true, frozen:['attack:totalAttack'], groupOrder:['misc','attack']};
const resolved = resolveTableColumns(groups, new Set(['name:name']), layout, new Set([0]), true);
assert.deepEqual(resolved.map(g=>g.key), ['name','frozen:attack:totalAttack','misc','attack']);
assert.deepEqual(resolved.at(-1).columns.map(c=>c.key), ['0Attack']);
assert.equal(resolved[1].sx.left, 320);
assert.equal(groups[1].columns.length, 3);
assert.deepEqual(resolveTableColumns(groups, new Set(['misc:weight']), prefs.defaultLayout, new Set([0]), false).map(g=>g.key), ['name','attack']);
const geo = load('src/app/weaponTable/virtualRowGeometry.ts');
const offsets = geo.rowOffsets([20,40,60],new Map([[1,50]]));
assert.deepEqual(offsets,[0,20,70,130]);
assert.deepEqual(geo.virtualRange(offsets,21,5,0),{start:1,end:2,before:20,after:60});
assert.equal(geo.rowIndexAt(offsets,999),2);
const memo = load('src/app/weaponTable/rowMemo.ts');
assert(memo.equalWinnerSets(new Set(['weight']),new Set(['weight'])));
assert(!memo.equalWinnerSets(new Set(['weight']),new Set(['crit'])));
console.log('PASS: settings, presets, column defaults, visibility, ordering, freezing, virtual row geometry and row memoization.');
console.log('Regression suite passed. Synthetic tests only; run TypeScript, Vite build and browser checks separately.');
