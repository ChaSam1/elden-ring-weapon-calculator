// Synthetic encoded weapon data. Not an in-game accuracy reference.
function makeFixture() {
  const graph = [
    { maxVal: 0, maxGrowVal: 0, adjPt: 1 },
    { maxVal: 50, maxGrowVal: 0.7, adjPt: 1 },
    { maxVal: 99, maxGrowVal: 1, adjPt: 1 },
  ];
  const reinforce = Array.from({ length: 26 }, (_, i) => ({
    attack: { 0: 1 + i * 0.07, 2: 1 + i * 0.04 },
    attributeScaling: { str: 1 + i * 0.02, dex: 1 + i * 0.03, int: 1, fai: 1, arc: 1 + i * 0.01 },
    guardCutRate: { 0: 1 + i * 0.01, 2: 1 },
    stability: 1 + i * 0.01,
    statusSpEffectId1: i % 2,
  }));
  return {
    calcCorrectGraphs: {
      0: graph,
      6: graph,
      1007: graph,
      42: [
        { maxVal: 0, maxGrowVal: 0, adjPt: 2 },
        { maxVal: 99, maxGrowVal: 1, adjPt: 1 },
      ],
    },
    attackElementCorrects: {
      0: { 0: { str: true, dex: true }, 2: { fai: true, arc: true } },
      1: { 0: { str: true }, 2: { fai: true } },
    },
    reinforceTypes: { 0: reinforce, 1: reinforce.slice(0, 11) },
    statusSpEffectParams: { 10: { 7: 25 }, 11: { 7: 40 } },
    scalingTiers: [
      [0, "E"],
      [0.3, "D"],
    ],
    attributeBonuses: {
      poise: Array.from({ length: 100 }, (_, i) => 1 + i / 400),
      critical: Array.from({ length: 100 }, (_, i) => 1 + i / 200),
      staminaCost: Array.from({ length: 100 }, (_, i) => 1 - i / 1000),
    },
    weapons: Array.from({ length: 150 }, (_, i) => ({
      name: `Weapon ${i}`,
      weaponName: `Family ${Math.floor(i / 10)}`,
      variant: i % 10 === 0 ? "Variant" : undefined,
      url: i % 3 === 0 ? null : i % 3 === 1 ? "https://example.com/weapon" : undefined,
      affinityId: i % 10,
      weaponType: 3,
      requirements: { str: 10 + (i % 20), dex: 10 },
      attributeScaling: [
        ["str", 0.2 + (i % 10) * 0.01],
        ["dex", 0.4],
        ["fai", 0.3],
        ["arc", 0.2],
      ],
      attack: [
        [0, 100 + (i % 60)],
        [2, 50 + (i % 10)],
      ],
      statusSpEffectParamIds: i % 3 === 0 ? [10] : undefined,
      reinforceTypeId: i % 7 === 0 ? 1 : 0,
      attackElementCorrectId: i % 2,
      attackElementInfluence: i % 11 === 0 ? { 0: { str: 0.75 } } : undefined,
      calcCorrectGraphIds: i % 5 === 0 ? { 0: 42 } : undefined,
      poise: 5.5,
      stamDmg: 10,
      weight: 4,
      weightRate: 0.5,
      stamCost: 1.05,
      bowDist: -1,
      crit: 5,
      guardCutRate: [
        [0, 30 + (i % 5)],
        [2, 20],
      ],
      stability: 30 + (i % 4),
      weakRate: [1, 1, 1, 1, 1, 1],
      paired: i % 4 === 0 ? true : undefined,
      dlc: i % 8 === 0 ? true : undefined,
      sorceryTool: i % 19 === 0 ? true : undefined,
    })),
  };
}

module.exports = { makeFixture };
