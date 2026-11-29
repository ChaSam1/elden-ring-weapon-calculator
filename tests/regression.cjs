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

// Offensive point budgets and Grafted Rune bonuses.
const inv = load('src/calculator/attributeInvestment.ts');
const eff = load('src/calculator/scalingEfficiency.ts');
const investment = inv.normalizeInvestment({budget: 20, graftedRunesEnabled: true, graftedRunes:{str:4,dex:8,int:-2,fai:2.8,arc:'4'}});
assert.deepEqual(investment.graftedRunes,{str:4,dex:4,int:0,fai:2,arc:0});
const invested = {...calc.minimumAttributes,str:18,dex:15};
assert.equal(inv.spentAttributePoints(invested),15);
assert.equal(inv.spentAttributePoints(invested,investment),7);
assert.equal(inv.availableAttributePoints(invested,investment),13);
assert.equal(inv.maxInvestedAttribute(invested,investment,'str'),31);
assert.equal(inv.maxInvestedAttribute(invested,{...investment,budget:5},'str'),18);
assert.equal(inv.availableAttributePoints(invested,{...investment,budget:5}),0);
assert.equal(inv.availableAttributePoints(invested,inv.normalizeInvestment(null)),undefined);
assert.deepEqual(inv.investmentMinimums(investment),{str:12,dex:14,int:7,fai:8,arc:6});
assert.equal(inv.spentAttributePoints(inv.investmentMinimums(investment),investment),0);
assert.deepEqual(inv.investmentMinimums({...investment,graftedRunesEnabled:false}),calc.minimumAttributes);
const linear = Array.from({length:100},(_,n)=>n*2);
assert.deepEqual(eff.affordableScaling(linear,40,3),{rate:2,potential:6,end:43});
assert.deepEqual(eff.affordableScaling(linear,98,10),{rate:2,potential:2,end:99});
assert.deepEqual(eff.affordableScaling(linear,40,0),{rate:0,potential:0,end:40});
assert.equal(eff.affordableStage(2,2),'efficient'); assert.equal(eff.affordableStage(1.5,2),'diminishing');
assert.equal(eff.affordableStage(.8,2),'severe'); assert.equal(eff.affordableStage(0,2),'capped');
const investmentWeapon = weapons[10];
const investmentScenario = {attributes:{str:50,dex:50,int:50,fai:50,arc:50},investedAttributes:{str:46,dex:48,int:50,fai:50,arc:50},remainingAttributePoints:3,regularUpgradeLevel:10,specialUpgradeLevel:4,maxSpecialUpgradeLevel:10,twoHanding:false,disableTwoHandingAttackPowerBonus:true,includeArcaneBonus:false};
const invOpts = batch.attackOptions(investmentWeapon,investmentScenario);
const invSync = calc.default(invOpts), invHydrated = calc.attachWeaponAnalysis(invOpts,structuredClone(batch.calculateCoreAttack(investmentWeapon,investmentScenario)));
assert.deepEqual(plain(invSync),plain(invHydrated));
const unrestricted = calc.default({...invOpts,remainingAttributePoints:undefined});
assert.deepEqual(invSync.attackPower,unrestricted.attackPower);
assert.deepEqual(invSync.spellScaling,unrestricted.spellScaling);
const exhausted = calc.default({...invOpts,remainingAttributePoints:0});
let testedBudget = 0;
for (const a of calc.allAttributes) {
  const actual=invSync.getScalingEfficiency(undefined,a);
  assert.deepEqual(actual,invHydrated.getScalingEfficiency(undefined,a));
  if(actual) { testedBudget++; assert.match(actual.title,/3 point\(s\) available/); assert.match(exhausted.getScalingEfficiency(undefined,a).title,/0 point\(s\) available/); assert.match(exhausted.getScalingEfficiency(undefined,a).title,/transfers are checked/); }
}
assert(testedBudget>0);
console.log('PASS: point-budget limits, free rune bonuses, effective stat cap, affordable scaling and core/hydrated equivalence.');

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
const budgetSpell = calc.default({...spellOptions,remainingAttributePoints:2});
assert.equal(budgetSpell.getSpellScalingEfficiency(holy).stage,'efficient');
assert.match(budgetSpell.getSpellScalingEfficiency(holy).title,/2 point\(s\) available/);
assert.match(budgetSpell.getSpellScalingEfficiency(holy).title,/Best overall plan found/);
const noBudgetSpell = calc.default({...spellOptions,remainingAttributePoints:0});
assert.notEqual(noBudgetSpell.getSpellScalingEfficiency(holy).stage,'capped');
assert.deepEqual(noBudgetSpell.spellScaling,early.spellScaling);
const spellBudgetHydrated=calc.attachWeaponAnalysis({...spellOptions,remainingAttributePoints:2},structuredClone(calc.default({...spellOptions,remainingAttributePoints:2,skipScalingEfficiency:true})));
assert.deepEqual(spellBudgetHydrated.getSpellScalingEfficiency(holy),budgetSpell.getSpellScalingEfficiency(holy));
const uneven = {...caster, attack:[{[magic]:100,[holy]:100}], attributeScaling:[{int:1,fai:.1}], attackElementCorrect:{[magic]:{int:true},[holy]:{fai:true}}};
const unevenBudget=calc.default({...spellOptions,weapon:uneven,remainingAttributePoints:3});
assert.equal(unevenBudget.getScalingEfficiency(undefined,'int').stage,'efficient');
assert.equal(unevenBudget.getScalingEfficiency(undefined,'fai').stage,'severe');
assert.equal(unevenBudget.getScalingEfficiency(holy).stage,'severe');
const adjusted = calc.default({...spellOptions,attributes:{...spellOptions.attributes,int:24}});
assert(adjusted.spellScaling[magic] > early.spellScaling[magic]);
assert.deepEqual(invSync.attributeBonusMultipliers, calc.default({...invOpts,attributes:invOpts.investedAttributes}).attributeBonusMultipliers);
console.log('PASS: budget-aware hybrid spell scaling and relative AR ranking; invested passive attributes preserved.');

const settings = load('src/app/settingsValidation.ts');
assert.deepEqual(settings.normalizeAppPatch({attributeInvestment:investment},['reforged'],new Set([0])).attributeInvestment,investment);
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

// Whole-weapon priority and joint budget guidance: all candidate evaluations use
// the real core calculator, not a sum of independent stat-cap estimates.
const joint = load('src/calculator/jointInvestment.ts');
assert.equal(inv.normalizeInvestment({priority:'bad'}).priority,'equal');
assert.equal(inv.normalizeInvestment({priority:'spell'}).priority,'spell');
assert.equal(joint.availablePriority('spell',true,false),'equal');
assert.equal(joint.availablePriority('ar',false,true),'equal');
assert.equal(joint.availablePriority('spell',true,true),'spell');
const phys = calc.AttackPowerType.PHYSICAL;
const flatLinear = Array.from({length:150},(_,i)=>i*.02);
const hybridWeapon = {...caster, incantationTool:false, requirements:{}, attack:[{[phys]:100}],
  attributeScaling:[{str:1,int:1}], attackElementCorrect:{[phys]:{str:true},[magic]:{int:true}},
  calcCorrectGraphs:{...caster.calcCorrectGraphs,[phys]:flatLinear,[magic]:flatLinear}};
const hybridOpts = {...spellOptions,weapon:hybridWeapon,remainingAttributePoints:0};
const arPriority = calc.default({...hybridOpts,investmentPriority:'ar'});
const spellPriority = calc.default({...hybridOpts,investmentPriority:'spell'});
const equalPriority = calc.default(hybridOpts);
assert.deepEqual(arPriority.attackPower,spellPriority.attackPower);
assert.deepEqual(arPriority.spellScaling,equalPriority.spellScaling);
assert.equal(arPriority.getScalingEfficiency(undefined,'str').stage,'efficient');
assert.equal(spellPriority.getScalingEfficiency(undefined,'int').stage,'efficient');
assert.match(arPriority.getScalingEfficiency(undefined,'str').title,/Best overall plan found:\nSTR 20 → 2[1-5]/);
assert.match(spellPriority.getSpellScalingEfficiency(magic).title,/Best overall plan found:[\s\S]*INT 20 → 2[1-5]/);
assert.match(equalPriority.getScalingEfficiency(undefined,'int').title,/Equal priority/);
assert.equal(arPriority.getScalingEfficiency(undefined,'str').stage,'efficient');
assert.match(arPriority.getScalingEfficiency().title,/0 new point\(s\)/);
assert.deepEqual(joint.objectiveAvailability(hybridWeapon,equalPriority),{ar:true,spell:true});
const onlySpell = {...hybridWeapon,attack:[{}]};
const onlyAR = {...hybridWeapon,sorceryTool:false};
assert.deepEqual(joint.objectiveAvailability(onlySpell,calc.default({...hybridOpts,weapon:onlySpell})),{ar:false,spell:true});
assert.deepEqual(joint.objectiveAvailability(onlyAR,calc.default({...hybridOpts,weapon:onlyAR})),{ar:true,spell:false});
assert.match(calc.default({...hybridOpts,weapon:onlySpell,investmentPriority:'ar'}).getSpellScalingEfficiency(magic).title,/^Spell scaling priority/);
assert.match(calc.default({...hybridOpts,weapon:onlyAR,investmentPriority:'spell'}).getScalingEfficiency().title,/^AR priority/);
const over = calc.default({...hybridOpts,investmentOverBudget:true});
assert.equal(over.getScalingEfficiency(undefined,'str').stage,'capped');
assert.match(over.getScalingEfficiency(undefined,'str').title,/exceeds budget/);
const pairWeapon = {...hybridWeapon,sorceryTool:false,requirements:{str:21,int:21},attributeScaling:[{str:1,int:1}],attackElementCorrect:{[phys]:{str:true,int:true}}};
const pairedBase = {...calc.minimumAttributes,str:20,int:20};
const pairResult = calc.default({...hybridOpts,weapon:pairWeapon,attributes:pairedBase,remainingAttributePoints:2});
assert.match(pairResult.getScalingEfficiency(undefined,'str').title,/STR 20 → 21, INT 20 → 2[1-5]/);
assert.match(pairResult.getScalingEfficiency(undefined,'int').title,/2 new point\(s\)/);
// An entered 99 is already the total; runes cannot maintain a 99 requirement after a transfer.
const runeInvested = {...calc.minimumAttributes,str:99};
const runeBonuses = {...Object.fromEntries(calc.allAttributes.map(a=>[a,0])),str:4};
const runeWeapon = {...hybridWeapon,sorceryTool:false,requirements:{str:99},attributeScaling:[{dex:1}],attackElementCorrect:{[phys]:{dex:true}}};
const runeResult = calc.default({...hybridOpts,weapon:runeWeapon,attributes:runeInvested,investedAttributes:runeInvested,runeBonuses,remainingAttributePoints:0});
assert.equal(runeResult.getScalingEfficiency(undefined,'dex').stage,'capped');
assert.doesNotMatch(runeResult.getScalingEfficiency(undefined,'dex').title,/STR 99 →/);
const jointCore=calc.default({...hybridOpts,investmentPriority:'spell',skipScalingEfficiency:true});
const jointHydrated=calc.attachWeaponAnalysis({...hybridOpts,investmentPriority:'spell'},structuredClone(jointCore));
assert.deepEqual(jointHydrated.getSpellScalingEfficiency(magic),spellPriority.getSpellScalingEfficiency(magic));
assert.deepEqual(jointHydrated.getScalingEfficiency(undefined,'int'),spellPriority.getScalingEfficiency(undefined,'int'));
console.log('PASS: joint allocations, priority selection, zero-budget transfers, combined requirements, rune caps, over-budget handling and hydration.');
// Runes are a hypothetical forecast, never a modifier of ordinary weapon results.
const forecastRunes = {str:4,dex:0,int:3,fai:0,arc:0};
const forecastOpts = {...hybridOpts, runeBonuses:forecastRunes};
const forecast = calc.default(forecastOpts);
const noForecast = calc.default(hybridOpts);
assert.deepEqual(plain(forecast),plain(noForecast));
for (const a of calc.allAttributes) assert.deepEqual(forecast.getNextPointARGain(a),noForecast.getNextPointARGain(a));
assert.deepEqual(plain(forecast.evaluateWeaponScenario({int:40},0,true)),plain(noForecast.evaluateWeaponScenario({int:40},0,true)));
const forecastScenario = {...investmentScenario,attributes:hybridOpts.attributes,investedAttributes:hybridOpts.attributes,remainingAttributePoints:0,runeBonuses:forecastRunes};
const forecastBatchOptions = batch.attackOptions(hybridWeapon,forecastScenario);
const forecastBatch = calc.default(forecastBatchOptions);
const forecastCore = batch.calculateCoreAttack(hybridWeapon,forecastScenario);
assert.deepEqual(forecastCore,batch.calculateCoreAttack(hybridWeapon,{...forecastScenario,runeBonuses:undefined}));
const forecastHydrated = calc.attachWeaponAnalysis(forecastBatchOptions,structuredClone(forecastCore));
assert.deepEqual(forecastHydrated.getScalingEfficiency(undefined,'str'),forecastBatch.getScalingEfficiency(undefined,'str'));
assert.deepEqual(forecastHydrated.getSpellScalingEfficiency(magic),forecastBatch.getSpellScalingEfficiency(magic));
// Forecasts use the entered total and protect only base + rune, not the entire entered stat.
const expected = joint.makeJointInvestment({weapon:hybridWeapon,invested:hybridOpts.attributes,runeBonuses:forecastRunes,remaining:0,priority:'equal',current:noForecast,evaluate:attributes=>calc.default({...hybridOpts,attributes,skipScalingEfficiency:true})});
assert(forecast.getScalingEfficiency(undefined,'str').title.includes(expected('ar',undefined,'str').title));
assert(forecast.getSpellScalingEfficiency(magic).title.includes(expected('spell',magic).title));
assert.match(forecast.getSpellScalingEfficiency(magic).title,/entered stats already include rune bonuses/);
const freeForecast = calc.default({...forecastOpts,remainingAttributePoints:undefined});
const freeReference = calc.default({...hybridOpts,remainingAttributePoints:undefined});
assert.deepEqual(plain(freeForecast),plain(freeReference));
assert.equal(freeForecast.getScalingEfficiency(undefined,'str').stage,freeReference.getScalingEfficiency(undefined,'str').stage);
assert(freeForecast.getSpellScalingEfficiency(magic).title.includes(freeReference.getSpellScalingEfficiency(magic).title));
const reqForecast = calc.default({...forecastOpts,weapon:{...hybridWeapon,requirements:{str:hybridOpts.attributes.str+2}}});
assert(reqForecast.ineffectiveAttributes.includes('str'));
const onlyDex = {...hybridWeapon,sorceryTool:false,requirements:{},attributeScaling:[{dex:1}],attackElementCorrect:{[phys]:{dex:true}}};
const intRunes = {str:0,dex:0,int:4,fai:0,arc:0};
const intInvestment = inv.normalizeInvestment({budget:133,graftedRunesEnabled:true,graftedRunes:intRunes});
const screenshotStats = {str:43,dex:22,int:11,fai:45,arc:49};
assert.equal(inv.spentAttributePoints(screenshotStats,intInvestment),129);
assert.equal(inv.availableAttributePoints(screenshotStats,intInvestment),4);
assert.equal(inv.maxInvestedAttribute({...calc.minimumAttributes,int:10},{...intInvestment,budget:0},'int'),11);
const floorStats = {...calc.minimumAttributes,int:11};
const floorOpts = {...hybridOpts,weapon:onlyDex,attributes:floorStats,runeBonuses:intRunes,remainingAttributePoints:0};
const floorResult = calc.default(floorOpts);
assert.equal(floorResult.getScalingEfficiency(undefined,'dex').stage,'capped');
assert.match(floorResult.getScalingEfficiency(undefined,'dex').title,/INT minimum 11 \(entered 11\)/);
const transferable = calc.default({...floorOpts,attributes:{...floorStats,int:13}});
assert.equal(transferable.getScalingEfficiency(undefined,'dex').stage,'efficient');
assert.match(transferable.getScalingEfficiency(undefined,'dex').title,/INT 13 → 11/);
assert.doesNotMatch(transferable.getScalingEfficiency(undefined,'dex').title,/INT 13 → (?:7|8|9|10)\b/);
const invalidFloor = calc.default({...floorOpts,attributes:{...floorStats,int:10},remainingAttributePoints:5});
assert.equal(invalidFloor.getScalingEfficiency(undefined,'dex').stage,'capped');
assert.match(invalidFloor.getScalingEfficiency(undefined,'dex').title,/below rune-adjusted minimum/);
console.log('PASS: rune-inclusive totals, protected donor floors, paid-point budget, unchanged core and spell values, cap and worker hydration.');

// Class-specific floors compose with runes and survive the share/storage sanitizer.
const classData = load('src/calculator/startingClasses.ts');
assert.equal(classData.startingClasses.length,16);
for (const c of classData.startingClasses) {
  // Wretch is RL10 with 80 starting stat points, per maintainer correction.
  assert.equal(c.level,10,c.id);
  assert.equal(c.vigor+c.mind+c.endurance+Object.values(c.attributes).reduce((a,b)=>a+b,0),c.id === 'wretch' ? 80 : 79+c.level,c.id);
  const config=inv.normalizeInvestment({startingClass:c.id,budget:0});
  assert.deepEqual(inv.investmentMinimums(config),c.attributes);
  assert.equal(inv.spentAttributePoints(c.attributes,config),0);
  assert.deepEqual(settings.normalizeAppPatch({attributeInvestment:config},['reforged'],new Set([0])).attributeInvestment,config);
}
assert.equal(inv.normalizeInvestment({startingClass:'invalid'}).startingClass,'unrestricted');
assert.equal(inv.normalizeInvestment({}).startingClass,'unrestricted');
const heroClass = inv.normalizeInvestment({startingClass:'hero',budget:0,graftedRunesEnabled:true,graftedRunes:intRunes});
const heroFloors = inv.investmentMinimums(heroClass);
assert.deepEqual(heroFloors,{str:16,dex:10,int:11,fai:9,arc:10});
assert.equal(inv.spentAttributePoints(heroFloors,heroClass),0);
assert.equal(inv.spentAttributePoints({...heroFloors,int:13},heroClass),2);
assert.equal(inv.maxInvestedAttribute({...heroFloors,int:10},heroClass,'int'),11);
const classOpts = {...floorOpts,attributes:heroFloors,startingMinimums:classData.startingClassMinimums('hero')};
const classResult = calc.default(classOpts);
assert.equal(classResult.getScalingEfficiency(undefined,'dex').stage,'capped');
assert.match(classResult.getScalingEfficiency(undefined,'dex').title,/STR minimum 16/);
assert.deepEqual(plain(classResult),plain(calc.default({...classOpts,startingMinimums:undefined})));
const classTransfer = calc.default({...classOpts,attributes:{...heroFloors,int:13}});
assert.equal(classTransfer.getScalingEfficiency(undefined,'dex').stage,'efficient');
assert.match(classTransfer.getScalingEfficiency(undefined,'dex').title,/INT 13 → 11/);
assert.doesNotMatch(classTransfer.getScalingEfficiency(undefined,'dex').title,/INT 13 → (?:7|8|9|10)\b/);
const classInvalid = calc.default({...classOpts,attributes:{...heroFloors,str:15}});
assert.match(classInvalid.getScalingEfficiency(undefined,'dex').title,/below class\/rune-adjusted minimum/);
const classScenario = {...investmentScenario,attributes:heroFloors,investedAttributes:heroFloors,startingMinimums:classData.startingClassMinimums('hero'),runeBonuses:intRunes,remainingAttributePoints:0};
const classBatchOpts = batch.attackOptions(onlyDex,classScenario);
assert.deepEqual(classBatchOpts.startingMinimums,classScenario.startingMinimums);
const classSync = calc.default(classBatchOpts);
const classHydrated=calc.attachWeaponAnalysis(classBatchOpts,structuredClone(batch.calculateCoreAttack(onlyDex,classScenario)));
assert.deepEqual(plain(classSync),plain(classHydrated));
assert.deepEqual(classSync.getScalingEfficiency(undefined,'dex'),classHydrated.getScalingEfficiency(undefined,'dex'));
console.log('PASS: 16 starting classes, class and rune floors, paid budget, share/storage validation, legal transfers and hydration.');


// Verify the new full-budget optimizer against an independent brute-force oracle.
{
  const opt=load('src/calculator/attributeOptimizer.ts');
  const runes={str:4,dex:4,int:4,fai:4,arc:4};
  const investment=inv.normalizeInvestment({startingClass:'hero',budget:8,graftedRunesEnabled:true,graftedRunes:runes});
  const floors=inv.investmentMinimums(investment);
  const current={...floors,str:floors.str+3,int:floors.int+3,arc:floors.arc+2};
  const scenario={...classScenario,attributes:current,regularUpgradeLevel:0,specialUpgradeLevel:0,twoHanding:false,disableTwoHandingAttackPowerBonus:true};
  const holy=calc.AttackPowerType.HOLY;
  const dual={...hybridWeapon,incantationTool:true,attributeScaling:[{str:1,int:1,fai:1}],attackElementCorrect:{...hybridWeapon.attackElementCorrect,[holy]:{fai:true}},calcCorrectGraphs:{...hybridWeapon.calcCorrectGraphs,[holy]:flatLinear}};
  // An actual clamp can switch regimes: two negative influence terms at low stats.
  const nonlinear={...dual,attributeScaling:[{str:1,int:1,fai:1}],attackElementCorrect:{...dual.attackElementCorrect,[phys]:{str:true,int:true}},attackElementInfluence:{[phys]:{str:.25,int:.25}}};
  const get=(w,stats)=>calc.default({...batch.attackOptions(w,scenario),attributes:stats,investedAttributes:stats,skipScalingEfficiency:true});
  const rawAR=r=>calc.allDamageTypes.reduce((n,t)=>n+(r.attackPower[t]??0),0);
  const relative=(v,b)=>100*(v-b)/Math.max(1,Math.abs(b));
  function brute(w,config,locks,minimumLocks={}){
    const reference=get(w,current), ar=rawAR(reference)>0, channels=[...(w.sorceryTool?[magic]:[]),...(w.incantationTool?[holy]:[])];
    const arOn=ar&&(config.priority!=='spell'||!channels.length), spellOn=channels.length>0&&(config.priority!=='ar'||!ar);
    const score=r=>((arOn?relative(rawAR(r),rawAR(reference)):0)+(spellOn?channels.reduce((n,t)=>n+relative(r.spellScaling[t],reference.spellScaling[t]),0)/channels.length:0))/(Number(arOn)+Number(spellOn));
    let maximum=-Infinity;
    const attrs={...floors};
    function enumerate(i,left){
      if(i===5){const r=get(w,attrs);if(!r.ineffectiveAttributes.length)maximum=Math.max(maximum,score(r));return;}
      const a=calc.allAttributes[i];
      for(let k=0;k<=left;k++){
        attrs[a]=floors[a]+k;
        if(attrs[a]>99||attrs[a]<(minimumLocks[a]??0)||locks.includes(a)&&attrs[a]!==current[a])continue;
        enumerate(i+1,left-k);
      }
    }
    enumerate(0,config.budget);return maximum;
  }
  for(const w of [hybridWeapon,dual,nonlinear,onlySpell,onlyAR])for(const priority of ['equal','ar','spell'])for(const locked of [[],['int']]){
    const config={...investment,priority};
    const result=opt.optimizeAttributes({weapon:w,scenario,investment:config,locked});
    assert(Math.abs(result.objectiveGain-brute(w,config,locked))<1e-7,`${w.name}/${priority}/${locked}`);
    assert(opt.validOptimizerAllocation(result.stats,config));
    assert.equal(result.minimums.dex,floors.dex);
    assert(locked.every(a=>result.stats[a]===current[a]));
    assert.equal(result.method,w===nonlinear&&priority!=='spell'?'exhaustive search':'dynamic programming');
    assert(!get(w,result.stats).ineffectiveAttributes.length);
    assert.deepEqual(result.optimal,opt.optimizerMetrics(w,get(w,result.stats)));
    assert(result.efficiency<=100+1e-8);
  }
  const arResult=opt.optimizeAttributes({weapon:hybridWeapon,scenario,investment:{...investment,priority:'ar'},locked:[]});
  const spellResult=opt.optimizeAttributes({weapon:hybridWeapon,scenario,investment:{...investment,priority:'spell'},locked:[]});
  assert(arResult.stats.str>spellResult.stats.str);
  assert(spellResult.stats.int>arResult.stats.int);
  const eq=opt.makeOptimizerObjective(hybridWeapon,get(hybridWeapon,current),'equal');
  assert(Math.abs(eq.score({...eq.current,ar:eq.current.ar*1.1,sorcery:eq.current.sorcery*1.2})-15)<1e-8);
  const dualEq=opt.makeOptimizerObjective(dual,get(dual,current),'equal');
  assert(Math.abs(dualEq.score({...dualEq.current,ar:dualEq.current.ar*1.1,sorcery:dualEq.current.sorcery*1.2,incantation:dualEq.current.incantation*1.4})-20)<1e-8);
  const requireWeapon={...hybridWeapon,requirements:{str:34,int:13}};
  assert.throws(()=>opt.optimizeAttributes({weapon:requireWeapon,scenario,investment,locked:['str']}),/Cannot meet STR/);
  const needTwoHands=opt.optimizeAttributes({weapon:requireWeapon,scenario:{...scenario,twoHanding:true},investment,locked:[]});
  assert.equal(needTwoHands.minimums.str,23);
  assert(needTwoHands.stats.int>=13);
  assert.throws(()=>opt.optimizeAttributes({weapon:requireWeapon,scenario,investment,locked:[]}),/Not enough paid points/);
  assert.throws(()=>opt.optimizeAttributes({weapon:hybridWeapon,scenario,investment:{...investment,budget:null},locked:[]}),/Enable/);
  assert.throws(()=>opt.optimizeAttributes({weapon:hybridWeapon,scenario,investment:{...investment,budget:0},locked:[]}),/over-budget/);
  assert.throws(()=>opt.optimizeAttributes({weapon:hybridWeapon,scenario:{...scenario,attributes:{...current,int:7}},investment,locked:[]}),/minimums/);
  const capped={str:99,dex:99,int:99,fai:99,arc:99};
  const cappedBudget=inv.spentAttributePoints(capped,investment);
  const allLocked=opt.optimizeAttributes({weapon:hybridWeapon,scenario:{...scenario,attributes:capped},investment:{...investment,budget:cappedBudget},locked:[...calc.allAttributes]});
  assert.deepEqual(allLocked.stats,capped);
  assert.equal(allLocked.objectiveGain,0);
  console.log('PASS: exact budget optimizer versus brute-force oracle, three percentage priorities, dual casting, nonlinear influence, class/rune floors, locks, requirements, invalid budgets and stat caps.');
  // Custom minimums are lower bounds, not exact locks. A formerly feasible
  // current allocation may violate a newly imposed floor.
  const minimumLocks={int:current.int+1};
  for(const w of [hybridWeapon,dual,nonlinear])for(const priority of ['equal','ar','spell']){
    const config={...investment,priority};
    const result=opt.optimizeAttributes({weapon:w,scenario,investment:config,locked:[],minimumLocks});
    assert(result.stats.int>=minimumLocks.int);
    assert.equal(result.minimums.int,minimumLocks.int);
    assert.equal(result.efficiency,undefined);
    assert(Math.abs(result.objectiveGain-brute(w,config,[],minimumLocks))<1e-7);
    const ref=opt.makeOptimizerObjective(w,get(w,current),priority);
    for(const stats of result.alternatives){
      assert(opt.validOptimizerAllocation(stats,config));
      assert(stats.int>=minimumLocks.int);
      assert(Math.abs(ref.score(opt.optimizerMetrics(w,get(w,stats)))-result.objectiveGain)<=1e-7);
    }
  }
  assert.throws(()=>opt.optimizeAttributes({weapon:hybridWeapon,scenario,investment,locked:['int'],minimumLocks}),/exact lock/);
  assert.throws(()=>opt.optimizeAttributes({weapon:hybridWeapon,scenario,investment,locked:[],minimumLocks:{int:99}}),/Not enough/);
  assert.throws(()=>opt.optimizeAttributes({weapon:hybridWeapon,scenario,investment,locked:[],minimumLocks:{int:3.5}}),/Invalid minimum/);
  const canIncrease=opt.optimizeAttributes({weapon:hybridWeapon,scenario,investment:{...investment,priority:'ar'},locked:[],minimumLocks:{str:floors.str+1}});
  assert(canIncrease.stats.str>floors.str+1);
  // Flat objective with many ties: verify all returned plans, including
  // nonlinear paths and budget/lock legality. Never promise all ties.
  const neutral={...onlyAR,requirements:{},attributeScaling:[{}],attackElementCorrect:{[phys]:{}},attackElementInfluence:undefined};
  for(const w of [neutral,{...neutral,attackElementInfluence:{[phys]:{str:0.5}}}]){
    const config={...investment,priority:'ar'};
    const result=opt.optimizeAttributes({weapon:w,scenario,investment:config,locked:['int']});
    assert.deepEqual(result.stats,current);
    assert(result.alternatives.length>0&&result.alternatives.length<=4);
    const keys=new Set([JSON.stringify(result.stats)]);
    for(const stats of result.alternatives){
      assert(!keys.has(JSON.stringify(stats)));keys.add(JSON.stringify(stats));
      assert.equal(stats.int,current.int);
      assert(opt.validOptimizerAllocation(stats,config));
      assert(Math.abs(rawAR(get(w,stats))-rawAR(get(w,result.stats)))<1e-7);
    }
  }
  // The comparison uses exactly the ordinary weapon engine and the table's
  // existing effective-stat conventions, including real status buildup.
  const comparisonWeapon=weapons[10];
  for(const stats of [current,arResult.stats,spellResult.stats]){
    const result=get(comparisonWeapon,stats),row=[comparisonWeapon,result];
    const m=opt.optimizerTradeoffs(comparisonWeapon,scenario,stats);
    assert.equal(m.ar,insights.totalAR(result));
    assert.equal(m.poise,insights.effectivePoise(row));
    assert.equal(m.critical,insights.effectiveCrit(row));
    assert.equal(m.stamina,insights.effectiveStamina(row)*100);
    for(const status of m.statuses)assert.equal(status.value,result.attackPower[status.type]??0);
  }
  const undo=load('src/calculator/optimizerUndo.ts');
  const history=undo.makeOptimizationUndo(current,arResult.stats);
  assert(history);
  assert(undo.canUndoAllocation(history,arResult.stats,investment));
  assert(!undo.canUndoAllocation(history,current,investment));
  assert(!undo.canUndoAllocation(history,arResult.stats,{...investment,budget:0}));
  assert.equal(undo.makeOptimizationUndo(current,current),undefined);
  assert.deepEqual(history.before,current);
  assert.notEqual(history.before,current);
  assert.deepEqual(settings.normalizeReforgedAppPatch({optimizationUndo:history},new Set([0])),{});
  console.log('PASS: minimum locks versus brute-force, tied alternatives, exact-lock conflicts, comparison metrics and undo guards.');
}
// Verify the standalone worker's serializable message contract in a Node harness.
{
  const messages=[];
  global.self={postMessage:message=>messages.push(structuredClone(message)),onmessage:null};
  try{
    load('src/app/weaponTable/attributeOptimizer.worker.ts');
    const investment=inv.normalizeInvestment({startingClass:'hero',budget:2,graftedRunesEnabled:true,graftedRunes:intRunes});
    const request={weapon:onlyDex,scenario:{...classScenario,attributes:{...heroFloors,int:13},regularUpgradeLevel:0,specialUpgradeLevel:0},investment,locked:[]};
    self.onmessage({data:structuredClone(request)});
    assert.equal(messages.at(-1).kind,'result');
    assert.equal(messages.at(-1).result.stats.dex,12);
    assert.equal(messages.at(-1).result.stats.int,11);
    self.onmessage({data:{...request,investment:{...investment,budget:0}}});
    assert.equal(messages.at(-1).kind,'error');
  }finally{delete global.self;}
  console.log('PASS: optimizer worker message contract and error response (Node harness, not browser integration).');
}

// Starting class comparison must use one fixed reference, not the candidate
// class's own baseline. Compare all classes against independent enumeration.
{
  const opt=load('src/calculator/attributeOptimizer.ts');
  const investment=inv.normalizeInvestment({startingClass:'hero',budget:3,graftedRunesEnabled:true,graftedRunes:{str:4,dex:4,int:4,fai:4,arc:4}});
  const current={...inv.investmentMinimums(investment),str:23};
  const scenario={...classScenario,attributes:current,regularUpgradeLevel:0,specialUpgradeLevel:0,twoHanding:false,disableTwoHandingAttackPowerBonus:true};
  const get=(w,stats)=>calc.default({...batch.attackOptions(w,scenario),attributes:stats,investedAttributes:stats,skipScalingEfficiency:true});
  const holy=calc.AttackPowerType.HOLY;
  const dual={...hybridWeapon,incantationTool:true,attributeScaling:[{str:1,int:1,fai:1}],attackElementCorrect:{...hybridWeapon.attackElementCorrect,[holy]:{fai:true}},calcCorrectGraphs:{...hybridWeapon.calcCorrectGraphs,[holy]:flatLinear}};
  const nonlinear={...dual,attackElementInfluence:{[phys]:{str:.25}}};
  for(const weapon of [hybridWeapon,dual,nonlinear,onlyDex])for(const priority of ['equal','ar','spell']){
    const request={weapon,scenario,investment:{...investment,priority},locked:[],minimumLocks:{dex:15}};
    const original=structuredClone(request),progress=[];
    const rows=opt.compareStartingClasses(request,p=>progress.push(p));
    assert.deepEqual(request,original);
    assert.equal(rows.length,16);assert.equal(new Set(rows.map(r=>r.id)).size,16);
    assert.equal(progress[0].completed,0);assert.equal(progress.at(-1).completed,15);
    const objective=opt.makeOptimizerObjective(weapon,get(weapon,current),priority);
    const scores=[];
    for(const row of rows){
      const config={...investment,startingClass:row.id};const floors=inv.investmentMinimums(config);
      const stats={...floors};let max=-Infinity;
      const enumerate=(i,left)=>{
        if(i===5){const r=get(weapon,stats);if(!r.ineffectiveAttributes.length&&stats.dex>=15)max=Math.max(max,objective.score(opt.optimizerMetrics(weapon,r)));return;}
        const a=calc.allAttributes[i];for(let k=0;k<=left;k++){stats[a]=floors[a]+k;enumerate(i+1,left-k);}
      };enumerate(0,3);
      if(!Number.isFinite(max)){assert(!row.result);assert(row.reason);continue;}
      assert(row.result,row.id);assert(Math.abs(row.result.objectiveGain-max)<1e-7,`${row.id}/${priority}`);
      assert(inv.validOptimizerAllocation(row.result.stats,config));assert.deepEqual(row.result.current,objective.current);scores.push(max);
    }
    const best=Math.max(...scores);assert(rows[0].best);
    for(const row of rows)assert.equal(row.best,!!row.result&&Math.abs(row.result.objectiveGain-best)<=1e-7);
  }
  const locked=opt.compareStartingClasses({weapon:onlyDex,scenario,investment,locked:['int']});
  assert(locked.find(r=>r.id==='astrologer').reason);assert(locked.find(r=>r.id==='hero').result);
  const tied=opt.compareStartingClasses({weapon:{...onlyDex,attributeScaling:[{}],attackElementCorrect:{[phys]:{}}},scenario,investment,locked:[]});
  assert.equal(tied.filter(r=>r.best).length,16);
  assert.throws(()=>opt.compareStartingClasses({weapon:onlyDex,scenario,investment:{...investment,budget:0},locked:[]}),/correct/);
  const messages=[];global.self={postMessage:m=>messages.push(structuredClone(m)),onmessage:null};
  try{load('src/app/weaponTable/classComparison.worker.ts');self.onmessage({data:{weapon:onlyDex,scenario,investment,locked:[]}});assert.equal(messages.at(-1).kind,'result');assert.equal(messages.at(-1).rows.length,16);}finally{delete global.self;}
  console.log('PASS: all-class comparison versus brute-force, shared percentage baseline, three priorities, nonlinear/dual casting, ties, infeasible locks, immutable settings and worker contract.');
}

// Rune Level budgets reserve non-offensive points independently per class.
{
  const opt=load('src/calculator/attributeOptimizer.ts');
  const levelBudget={level:150,vigor:60,mind:15,endurance:30};
  const config=inv.normalizeInvestment({startingClass:'hero',budget:999,levelBudget,graftedRunesEnabled:true,graftedRunes:{str:4,dex:4,int:4,fai:4,arc:4}});
  assert.equal(config.budget,72); // 140 earned - (45+6+17)
  assert.equal(inv.levelBudgetDetails(config).reserved,68);
  assert.equal(inv.normalizeInvestment({...config,startingClass:'astrologer'}).budget,71); // 49+0+20
  assert.equal(inv.normalizeInvestment({...config,graftedRunesEnabled:false}).budget,72);
  assert.deepEqual(inv.normalizeInvestment(config),config);
  assert.deepEqual(settings.normalizeAppPatch({attributeInvestment:config},['reforged'],new Set([0])).attributeInvestment,config);
  assert.equal(inv.normalizeInvestment({...config,levelBudget:{...levelBudget,level:10}}).budget,null);
  const capped=inv.normalizeInvestment({...config,levelBudget:{level:722,vigor:0,mind:0,endurance:0}});
  assert.equal(capped.budget,423); // 495 - Hero 52 - 20 rune points
  assert.equal(inv.normalizeInvestment({...config,levelBudget:undefined,budget:98}).budget,98);
  assert.equal(inv.normalizeInvestment({...config,startingClass:'wretch',levelBudget:{level:10,vigor:10,mind:10,endurance:10}}).budget,0);
  const small=inv.normalizeInvestment({...config,levelBudget:{level:14,vigor:15,mind:9,endurance:13}});
  const scenario={...classScenario,attributes:inv.investmentMinimums(small),regularUpgradeLevel:0,specialUpgradeLevel:0,twoHanding:false};
  const rows=opt.compareStartingClasses({weapon:onlyDex,scenario,investment:small,locked:[]});
  assert.equal(rows.length,16);
  assert.equal(rows.find(r=>r.id==='hero').result.budget,4);
  assert(rows.find(r=>r.id==='astrologer').reason);
  for(const r of rows){const c=inv.normalizeInvestment({...small,startingClass:r.id});if(r.result){assert.equal(r.result.budget,c.budget);assert(inv.validOptimizerAllocation(r.result.stats,c));}else if(c.budget===null)assert.match(r.reason,/non-offensive/);}
  assert(rows.some(r=>r.best));
  const impossible=inv.normalizeInvestment({...small,levelBudget:{level:10,vigor:99,mind:99,endurance:99}});
  assert(opt.compareStartingClasses({weapon:onlyDex,scenario,investment:impossible,locked:[]}).every(r=>!r.result&&!r.best));
  console.log('PASS: automatic Rune Level budgets, non-offensive targets, class-specific budgets, rune protection, caps, invalid targets, settings and manual fallback.');
}

// Keep sibling optimizer jobs in separate React key namespaces so scenario
// changes cannot leave an obsolete job mounted through duplicate keys.
{
  const source=fs.readFileSync(path.join(root,'src/app/weaponTable/AttributeOptimizer.tsx'),'utf8');
  assert.equal((source.match(/<OptimizerJob\b/g)||[]).length,1);
  assert.equal((source.match(/<StartingClassComparison\b/g)||[]).length,1);
  assert(source.includes('<OptimizerJob key={"optimizer:"+jobKey}'));
  assert(source.includes('<StartingClassComparison key={"class-comparison:"+jobKey}'));
  console.log('PASS: distinct React keys for optimizer and starting-class comparison (source guard).');
}
