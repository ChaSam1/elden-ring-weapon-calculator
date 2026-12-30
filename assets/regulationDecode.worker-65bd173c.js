(function () {
  "use strict";
  const D = [
      "Golden Order Flail",
      "Hefty Scimitar",
      "Idus Sword",
      "Leontiel's Greatsword",
      "Reed Great Katana",
      "Reverse-Bladed Sword",
      "Ritual Thrusting Shield",
      "Silver Grooved Shield",
    ],
    x = (e) => e.normalize("NFC").replace(/[’‘]/g, "'").trim().replace(/\s+/g, " ").toLowerCase();
  new Set(D.map(x));
  const E = "https://err.fandom.com/wiki/",
    b = "https://eldenring.wiki.gg/wiki/",
    W = E + "Fated_Whetblade",
    S = (e) => e.normalize("NFC").replace(/[’‘]/g, "'").trim().replace(/\s+/g, " ").toLowerCase(),
    w = (e, t) => e + encodeURIComponent(t.replaceAll(" ", "_")).replace(/'/g, "%27"),
    V = [
      "Black Moon Greatsword",
      "Asimi's Brand",
      "Edge of Order",
      "Fire Knight's Longsword",
      "Nox Ritual Dagger",
      "Stoneshield Claws",
      "Ambassador's Cudgel",
      "Ambassador's Greatsword",
      "Ambassador's Towershield",
      "Dawnglow Greatbolt",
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
      "Vulgar Militia Chain Sickle",
    ],
    _ = { "Avionette Scimitar": "Avionette Scimitars" },
    j = {
      "Brass Dagger": "Erdsteel Dagger",
      Zweihänder: "Zweihander",
      "Greatswords of Radahn": "Remembrance of a God and a Lord",
      "Scepter of the All-Knowing Staff": "Scepter of the All-Knowing",
      "Marionette Spiked Spear": "Spiked Spear",
      "Dragonscale Halberd": "Dragon Halberd",
      "Rotten Duelist Greataxe": "Rotten Greataxe",
      "Dark Glintstone Staff": "Carian Glintstone Staff",
    },
    L = new Map([
      ...V.map((e) => [S(e), w(E, e)]),
      ...Object.entries(_).map(([e, t]) => [S(e), w(E, t)]),
    ]),
    P = new Map(Object.entries(j).map(([e, t]) => [S(e), w(b, t)])),
    I = new Map(
      Object.entries({
        "Backhand Blades": "Backhand Blade",
        "Curseblade's Cirques": "Curseblade's Cirque",
        "Dancing Blades of Ranah": "Dancing Blade of Ranah",
        "Horned Warrior's Swords": "Horned Warrior's Sword",
        "Ornamental Straight Swords": "Ornamental Straight Sword",
        "Smithscript Cirques": "Smithscript Cirque",
        "Starscourge Greatswords": "Starscourge Greatsword",
        "Poison Perfume Bottle": "Deadly Poison Perfume Bottle",
      }).map(([e, t]) => [S(e), w(b, t)]),
    ),
    $ = new Map(D.map((e) => [S(e), w(b, e)]));
  function z(e) {
    if (e.url === null) return null;
    const t = S(e.weaponName),
      r = S(e.weaponName.replace(/\bfated\b/gi, ""));
    if (t === S("Greatswords of Radahn")) return E + "Vanilla_Weapons_Changes";
    const a = L.get(t) ?? L.get(r);
    if (a) return a;
    if (e.affinityId === 23 || /\bfated\b/i.test(e.name) || /\bfated\b/i.test(e.weaponName))
      return W;
    if (/^(gracebound |ambassador's )/.test(r)) return null;
    const c = I.get(t) ?? $.get(t);
    return (
      c ||
      (e.url !== void 0
        ? /^https:\/\/err\.fandom\.com\/wiki\/Special:Search(?:[/?#]|$)/i.test(e.url)
          ? null
          : /^https:\/\/eldenring\.wiki\.gg\/(?!wiki\/)[^/?#]+$/.test(e.url)
          ? e.url.replace("https://eldenring.wiki.gg/", b)
          : e.url
        : P.get(t) ?? w(b, e.weaponName))
    );
  }
  const i = {
      PHYSICAL: 0,
      MAGIC: 1,
      FIRE: 2,
      LIGHTNING: 3,
      HOLY: 4,
      POISON: 5,
      SCARLET_ROT: 6,
      BLEED: 7,
      FROST: 8,
      SLEEP: 9,
      MADNESS: 10,
      DEATH_BLIGHT: 11,
    },
    U = [i.PHYSICAL, i.MAGIC, i.FIRE, i.LIGHTNING, i.HOLY],
    K = [i.POISON, i.SCARLET_ROT, i.BLEED, i.FROST, i.SLEEP, i.MADNESS, i.DEATH_BLIGHT],
    q = 0,
    Y = 6;
  function J(e) {
    const t = [];
    for (let r = 1; r < e.length; r++) {
      const a = e[r - 1],
        c = e[r],
        f = r === 1 ? 1 : a.maxVal + 1,
        l = r === e.length - 1 ? 148 : c.maxVal;
      for (let o = f; o <= l; o++)
        if (!t[o]) {
          let d = Math.max(0, Math.min(1, (o - a.maxVal) / (c.maxVal - a.maxVal)));
          a.adjPt > 0 ? (d = d ** a.adjPt) : a.adjPt < 0 && (d = 1 - (1 - d) ** -a.adjPt),
            (t[o] = a.maxGrowVal + (c.maxGrowVal - a.maxGrowVal) * d);
        }
    }
    return t;
  }
  function C(e, t, r) {
    const a = JSON.stringify(t, (l, o) =>
        typeof o == "number" && Object.is(o, -0) ? "__negative_zero__" : o,
      ),
      c = e.get(a);
    if (c !== void 0) return c;
    const f = r();
    return e.set(a, f), f;
  }
  function Z(
    {
      calcCorrectGraphs: e,
      attackElementCorrects: t,
      reinforceTypes: r,
      statusSpEffectParams: a,
      weapons: c,
      scalingTiers: f,
      attributeBonuses: l,
    },
    o,
  ) {
    const d = new Map(Object.entries(e).map(([h, u]) => [+h, J(u)])),
      M = new Map(
        Object.entries(t).map(([h, u]) => [
          +h,
          {
            ...u,
            [i.POISON]: { arc: !0 },
            [i.BLEED]: { arc: !0 },
            [i.MADNESS]: { arc: !0 },
            [i.SLEEP]: { arc: !0 },
          },
        ]),
      ),
      v = new Map(),
      ee = new Map(),
      te = new Map(),
      ae = new Map(),
      re = new Map();
    return c.map(
      ({
        attackElementCorrectId: h,
        reinforceTypeId: u,
        calcCorrectGraphIds: m,
        statusSpEffectParamIds: k,
        attack: y,
        attributeScaling: B,
        guardCutRate: F,
        stability: T,
        dlc: ne = !1,
        ...G
      }) => {
        const H = M.get(h);
        if (H == null)
          throw new Error(`No AttackElementCorrectParam found for id=${h} weapon=${G.name}`);
        const A = r[u];
        if (A == null)
          throw new Error(`No ReinforceParamWeapon found for id=${u} weapon=${G.name}`);
        function N(s) {
          const n = d.get(s);
          if (n == null) throw new Error(`No CalcCorrectGraph found for id=${s} weapon=${G.name}`);
          return n;
        }
        const oe = C(re, [m ?? {}], () => {
            const s = {};
            return (
              U.forEach((n) => {
                s[n] = N((m == null ? void 0 : m[n]) ?? q);
              }),
              K.forEach((n) => {
                s[n] = N((m == null ? void 0 : m[n]) ?? Y);
              }),
              s
            );
          }),
          se = C(v, [u, y, k ?? []], () =>
            A.map((s) => {
              const n = {};
              y.forEach(([g, O]) => {
                n[g] = O * (s.attack[g] ?? 0);
              });
              const p = [s.statusSpEffectId1, s.statusSpEffectId2, s.statusSpEffectId3];
              return (
                k == null ||
                  k.forEach((g, O) => {
                    if (g) {
                      const de = a[g + (p[O] ?? 0)];
                      Object.assign(n, de);
                    }
                  }),
                n
              );
            }),
          ),
          ie = C(ee, [u, B], () =>
            A.map((s) => {
              const n = {};
              return (
                B.forEach(([p, g]) => {
                  n[p] = g * s.attributeScaling[p];
                }),
                n
              );
            }),
          ),
          le = C(te, [u, F], () =>
            A.map((s) => {
              const n = {};
              return (
                F.forEach(([p, g]) => {
                  n[p] = g * (s.guardCutRate[p] ?? 0);
                }),
                n
              );
            }),
          ),
          ce = C(ae, [u, T], () => A.map((s) => T * s.stability));
        return {
          ...G,
          url: z(G),
          attack: se,
          attributeScaling: ie,
          guardCutRate: le,
          stability: ce,
          attackElementCorrect: H,
          calcCorrectGraphs: oe,
          statusAdditionalCalcCorrectGraph:
            o.statusAdditionalCalcCorrectGraphId !== void 0
              ? N(o.statusAdditionalCalcCorrectGraphId)
              : void 0,
          scalingTiers: f,
          attributeBonuses: l,
          dlc: ne,
        };
      },
    );
  }
  function Q(e) {
    if (!("weaponEncoding" in e)) return e;
    const { weaponEncoding: t, weaponShapes: r, weapons: a, ...c } = e;
    if (t !== "shape-rows-v1" || !Array.isArray(r) || !Array.isArray(a))
      throw new Error("Unsupported regulation weapon encoding");
    for (const l of r)
      if (!Array.isArray(l) || l.some((o) => typeof o != "string") || new Set(l).size !== l.length)
        throw new Error("Invalid regulation weapon shape");
    const f = a.map((l, o) => {
      if (!Array.isArray(l) || !Number.isInteger(l[0]) || typeof l[0] != "number")
        throw new Error(`Invalid regulation weapon row ${o}`);
      const d = r[l[0]];
      if (!d || l.length !== d.length + 1)
        throw new Error(`Invalid regulation weapon row shape ${o}`);
      return Object.fromEntries(d.map((M, v) => [M, l[v + 1]]));
    });
    return { ...c, weapons: f };
  }
  function X(e) {
    return Q(JSON.parse(e));
  }
  const R = self;
  R.onmessage = ({ data: e }) => {
    try {
      const t = performance.now(),
        r = Z(X(e.json), e.options);
      R.postMessage({ ok: !0, weapons: r, decodeMs: performance.now() - t });
    } catch (t) {
      R.postMessage({ ok: !1, message: t instanceof Error ? t.message : String(t) });
    }
  };
})();
