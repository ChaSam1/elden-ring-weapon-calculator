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

// Spell efficiency must use the spell multiplier, not melee base AR.
const magic = calc.AttackPowerType.MAGIC, holy = calc.AttackPowerType.HOLY;
const curve = Array.from({length: 150}, (_, i) => Math.min(i, 40) * .02 + Math.max(0, Math.min(i, 60) - 40) * .008);
const caster = {
  ...weapons[1], sorceryTool: true, incantationTool: true, paired: false,
  requirements: {int: 10, fai: 10}, attack: [{0: 25}],
  attributeScaling: [{int: 1, fai: 1}], attackElementInfluence: undefined,
  attackElementCorrect: {[magic]: {int: true}, [holy]: {int: true, fai: true}},
  calcCorrectGraphs: {...weapons[1].calcCorrectGraphs, [magic]: curve, [holy]: curve},
};
const spellOptions = {weapon: caster, attributes: {str: 20, dex: 20, int: 20, fai: 20, arc: 20}, upgradeLevel: 0, disableTwoHandingAttackPowerBonus: true};
const spellAt = (changes, weapon = caster) => calc.default({...spellOptions, weapon, attributes: {...spellOptions.attributes, ...changes}});
const early = spellAt({});
assert.equal(early.attackPower[magic], undefined);
assert.equal(early.getScalingEfficiency(magic), undefined);
assert.equal(early.getSpellScalingEfficiency(magic).stage, 'efficient');
assert.equal(early.getSpellScalingEfficiency(magic), early.getSpellScalingEfficiency(magic));
assert.match(early.getSpellScalingEfficiency(magic).title, /Next point: \+2\.00 spell scaling \(\+2 displayed\)/);
assert.equal(spellAt({int: 45}).getSpellScalingEfficiency(magic).stage, 'capped');
assert.equal(spellAt({int: 60, fai: 20}).getSpellScalingEfficiency(holy).stage, 'efficient');
assert.equal(spellAt({int: 60, fai: 60}).getSpellScalingEfficiency(holy).stage, 'capped');
assert.equal(spellAt({int: 7}).getSpellScalingEfficiency(magic), undefined);
assert.equal(early.getSpellScalingEfficiency(calc.AttackPowerType.FIRE), undefined);
assert.equal(spellAt({}, {...caster, sorceryTool: false, incantationTool: false}).getSpellScalingEfficiency, undefined);
// Relative soft caps with gains still above the practical minimum.
const highCurve = Array.from({length: 150}, (_, i) => Math.min(i, 30) * .05 + Math.max(0, Math.min(i, 55) - 30) * .03 + Math.max(0, i - 55) * .015);
const high = {...caster, calcCorrectGraphs: {...caster.calcCorrectGraphs, [magic]: highCurve}};
assert.equal(spellAt({int: 35}, high).getSpellScalingEfficiency(magic).stage, 'diminishing');
assert.equal(spellAt({int: 65}, high).getSpellScalingEfficiency(magic).stage, 'severe');
assert.equal(spellAt({int: 99}, high).getSpellScalingEfficiency(magic).stage, 'capped');
// Influenced scaling must agree with the real calculator, including display rounding.
const special = {...caster, attackElementInfluence: {[magic]: {int: .75}}};
const specialResult = spellAt({}, special);
const delta = spellAt({int: 21}, special).spellScaling[magic] - specialResult.spellScaling[magic];
assert.match(specialResult.getSpellScalingEfficiency(magic).title, new RegExp('Next point: \\+' + delta.toFixed(2).replace('.', '\\.') + ' spell scaling'));
const core = calc.default({...spellOptions, skipScalingEfficiency: true});
assert.equal(core.getSpellScalingEfficiency, undefined);
const hydratedSpell = calc.attachWeaponAnalysis(spellOptions, structuredClone(core));
assert.deepEqual(plain(hydratedSpell), plain(early));
assert.deepEqual(hydratedSpell.getSpellScalingEfficiency(magic), early.getSpellScalingEfficiency(magic));
console.log('PASS: spell scaling cap stages, zero melee base, hybrid scaling, unmet requirements, influence, rounding and core/hydrated equivalence.');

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

// Wiki routing is independent of weapon calculation and database encoding.
const { resolveWeaponWikiUrl } = load('src/weaponWikiLinks.ts');
const wiki = (weaponName, name = weaponName, affinityId = 0, url) => resolveWeaponWikiUrl({weaponName, name, affinityId, url});
assert.equal(wiki('Gracebound Dagger', 'Heavy Gracebound Dagger', 1), 'https://err.fandom.com/wiki/Gracebound_Dagger');
assert.equal(wiki('Gracebound Staff', 'Gracebound Staff', -1, 'https://eldenring.wiki.gg/wiki/Gracebound_Staff'), 'https://err.fandom.com/wiki/Gracebound_Staff');
assert.equal(wiki('Mohgwyn’s Sacred Seal'), 'https://err.fandom.com/wiki/Mohgwyn%27s_Sacred_Seal');
assert.equal(wiki('Avionette Scimitar'), 'https://err.fandom.com/wiki/Avionette_Scimitars');
assert.equal(wiki("Ambassador's Cudgel"), "https://err.fandom.com/wiki/Ambassador%27s_Cudgel");
assert.equal(wiki('Longsword', 'Fated Longsword', 23), 'https://err.fandom.com/wiki/Fated_Whetblade');
assert.equal(wiki("Fire Knight's Fated Longsword"), "https://err.fandom.com/wiki/Fire_Knight%27s_Longsword");
assert.equal(wiki('Longsword', 'Heavy Longsword', 1), 'https://eldenring.wiki.gg/wiki/Longsword');
assert.equal(wiki('Brass Dagger'), 'https://eldenring.wiki.gg/wiki/Erdsteel_Dagger');
assert.equal(wiki('Example', 'Example', 0, 'https://eldenring.wiki.gg/Example'), 'https://eldenring.wiki.gg/wiki/Example');
assert.equal(wiki('Example', 'Example', 0, 'https://eldenring.wiki.gg/wiki/Special_Article'), 'https://eldenring.wiki.gg/wiki/Special_Article');
assert.equal(wiki('Gracebound Dagger', 'Gracebound Dagger', 0, null), null);
const wikiFixture = structuredClone(fixture);
wikiFixture.weapons[0].weaponName = 'Gracebound Dagger';
wikiFixture.weapons[0].name = 'Heavy Gracebound Dagger';
delete wikiFixture.weapons[0].url;
assert.equal(decodeRegulationData(wikiFixture, {statusAdditionalCalcCorrectGraphId: 1007})[0].url, 'https://err.fandom.com/wiki/Gracebound_Dagger');
console.log('PASS: Reforged wiki routes, affinity variants, explicit overrides, fallback and decoder integration.');

// Follow-up review of the 29 v2.3.10.1 wiki audit candidates.
assert.equal(wiki("Backhand Blades", "Heavy Backhand Blades", 1, 'https://eldenring.wiki.gg/wiki/Old_Name'), "https://eldenring.wiki.gg/wiki/Backhand_Blade");
assert.equal(wiki("Curseblade's Cirques", "Heavy Curseblade's Cirques", 1, 'https://eldenring.wiki.gg/wiki/Old_Name'), "https://eldenring.wiki.gg/wiki/Curseblade%27s_Cirque");
assert.equal(wiki("Dancing Blades of Ranah", "Heavy Dancing Blades of Ranah", 1, 'https://eldenring.wiki.gg/wiki/Old_Name'), "https://eldenring.wiki.gg/wiki/Dancing_Blade_of_Ranah");
assert.equal(wiki("Horned Warrior's Swords", "Heavy Horned Warrior's Swords", 1, 'https://eldenring.wiki.gg/wiki/Old_Name'), "https://eldenring.wiki.gg/wiki/Horned_Warrior%27s_Sword");
assert.equal(wiki("Ornamental Straight Swords", "Heavy Ornamental Straight Swords", 1, 'https://eldenring.wiki.gg/wiki/Old_Name'), "https://eldenring.wiki.gg/wiki/Ornamental_Straight_Sword");
assert.equal(wiki("Smithscript Cirques", "Heavy Smithscript Cirques", 1, 'https://eldenring.wiki.gg/wiki/Old_Name'), "https://eldenring.wiki.gg/wiki/Smithscript_Cirque");
assert.equal(wiki("Starscourge Greatswords", "Heavy Starscourge Greatswords", 1, 'https://eldenring.wiki.gg/wiki/Old_Name'), "https://eldenring.wiki.gg/wiki/Starscourge_Greatsword");
assert.equal(wiki("Poison Perfume Bottle", "Heavy Poison Perfume Bottle", 1, 'https://eldenring.wiki.gg/wiki/Old_Name'), "https://eldenring.wiki.gg/wiki/Deadly_Poison_Perfume_Bottle");
assert.equal(wiki("Asimi's Brand"), "https://err.fandom.com/wiki/Asimi%27s_Brand");
assert.equal(wiki("Black Moon Greatsword"), "https://err.fandom.com/wiki/Black_Moon_Greatsword");
assert.equal(wiki("Edge of Order"), "https://err.fandom.com/wiki/Edge_of_Order");
assert.equal(wiki("Fire Knight's Longsword"), "https://err.fandom.com/wiki/Fire_Knight%27s_Longsword");
assert.equal(wiki("Nox Ritual Dagger"), "https://err.fandom.com/wiki/Nox_Ritual_Dagger");
assert.equal(wiki("Stoneshield Claws"), "https://err.fandom.com/wiki/Stoneshield_Claws");
assert.equal(wiki("Golden Order Flail"), "https://eldenring.wiki.gg/wiki/Golden_Order_Flail");
assert.equal(wiki("Hefty Scimitar"), "https://eldenring.wiki.gg/wiki/Hefty_Scimitar");
assert.equal(wiki("Idus Sword"), "https://eldenring.wiki.gg/wiki/Idus_Sword");
assert.equal(wiki("Leontiel's Greatsword"), "https://eldenring.wiki.gg/wiki/Leontiel%27s_Greatsword");
assert.equal(wiki("Reed Great Katana"), "https://eldenring.wiki.gg/wiki/Reed_Great_Katana");
assert.equal(wiki("Reverse-Bladed Sword"), "https://eldenring.wiki.gg/wiki/Reverse-Bladed_Sword");
assert.equal(wiki("Ritual Thrusting Shield"), "https://eldenring.wiki.gg/wiki/Ritual_Thrusting_Shield");
assert.equal(wiki("Silver Grooved Shield"), "https://eldenring.wiki.gg/wiki/Silver_Grooved_Shield");
assert.equal(wiki('Greatswords of Radahn'), 'https://err.fandom.com/wiki/Vanilla_Weapons_Changes');
assert.equal(wiki("Fire Knight's Longsword", "Fire Knight's Fated Longsword", 23), "https://err.fandom.com/wiki/Fire_Knight%27s_Longsword");
console.log('PASS: reviewed wiki aliases, Tarnished Edition routes, six supplied Reforged articles and merged Radahn weapons.');

// Direct article routing and no misleading search redirects.
assert.equal(wiki("Ambassador's Cudgel"), "https://err.fandom.com/wiki/Ambassador%27s_Cudgel");
assert.equal(wiki("Ambassador's Greatsword"), "https://err.fandom.com/wiki/Ambassador%27s_Greatsword");
assert.equal(wiki("Ambassador's Towershield"), "https://err.fandom.com/wiki/Ambassador%27s_Towershield");
assert.equal(wiki("Dawnglow Greatbolt"), "https://err.fandom.com/wiki/Dawnglow_Greatbolt");
assert.equal(wiki("Asimi's Brand", "Heavy Asimi's Brand", 1, "https://err.fandom.com/wiki/Asimi%27s_Brand"), "https://err.fandom.com/wiki/Asimi%27s_Brand");
assert.equal(wiki("Black Moon Greatsword", "Heavy Black Moon Greatsword", 1, "https://err.fandom.com/wiki/Black_Moon_Greatsword"), "https://err.fandom.com/wiki/Black_Moon_Greatsword");
assert.equal(wiki("Edge of Order", "Heavy Edge of Order", 1, "https://err.fandom.com/wiki/Edge_of_Order"), "https://err.fandom.com/wiki/Edge_of_Order");
assert.equal(wiki("Fire Knight's Longsword", "Heavy Fire Knight's Longsword", 1, "https://err.fandom.com/wiki/Fire_Knight%27s_Longsword"), "https://err.fandom.com/wiki/Fire_Knight%27s_Longsword");
assert.equal(wiki("Nox Ritual Dagger", "Heavy Nox Ritual Dagger", 1, "https://err.fandom.com/wiki/Nox_Ritual_Dagger"), "https://err.fandom.com/wiki/Nox_Ritual_Dagger");
assert.equal(wiki("Stoneshield Claws", "Heavy Stoneshield Claws", 1, "https://err.fandom.com/wiki/Stoneshield_Claws"), "https://err.fandom.com/wiki/Stoneshield_Claws");
assert.equal(wiki("Ambassador's Fated Greatsword", "Ambassador's Fated Greatsword", 23), "https://err.fandom.com/wiki/Ambassador%27s_Greatsword");
assert.equal(wiki("Gracebound Unknown Weapon"), null);
assert.equal(wiki("Example", "Example", 0, "https://err.fandom.com/wiki/Special:Search?query=Example"), null);
const noArticleFixture = structuredClone(fixture);
noArticleFixture.weapons[0].weaponName = "Black Moon Greatsword";
noArticleFixture.weapons[0].name = "Black Moon Greatsword";
delete noArticleFixture.weapons[0].url;
assert.equal(decodeRegulationData(noArticleFixture, {statusAdditionalCalcCorrectGraphId: 1007})[0].url, "https://err.fandom.com/wiki/Black_Moon_Greatsword");
console.log("PASS: direct Reforged article routing, affinity variants, no search redirects, and unmapped article handling.");

// Verify new article links even when old explicit URLs are present.
assert.equal(wiki("Black Moon Greatsword", "Heavy Black Moon Greatsword", 1, "https://err.fandom.com/wiki/Special:Search?query=old"), "https://err.fandom.com/wiki/Black_Moon_Greatsword");
assert.equal(wiki("Asimi's Brand", "Heavy Asimi's Brand", 1, "https://err.fandom.com/wiki/Special:Search?query=old"), "https://err.fandom.com/wiki/Asimi%27s_Brand");
assert.equal(wiki("Edge of Order", "Heavy Edge of Order", 1, "https://err.fandom.com/wiki/Special:Search?query=old"), "https://err.fandom.com/wiki/Edge_of_Order");
assert.equal(wiki("Fire Knight's Longsword", "Heavy Fire Knight's Longsword", 1, "https://err.fandom.com/wiki/Special:Search?query=old"), "https://err.fandom.com/wiki/Fire_Knight%27s_Longsword");
assert.equal(wiki("Nox Ritual Dagger", "Heavy Nox Ritual Dagger", 1, "https://err.fandom.com/wiki/Special:Search?query=old"), "https://err.fandom.com/wiki/Nox_Ritual_Dagger");
assert.equal(wiki("Stoneshield Claws", "Heavy Stoneshield Claws", 1, "https://err.fandom.com/wiki/Special:Search?query=old"), "https://err.fandom.com/wiki/Stoneshield_Claws");
console.log("PASS: six maintainer-supplied direct wiki articles and affinity routing.");
