(function () {
  "use strict";
  const $ = ["str", "dex", "int", "fai", "arc"],
    St = { str: 8, dex: 10, int: 7, fai: 6, arc: 6 };
  function Nt(t, e = St) {
    const n = { ...e };
    for (const s of $) n[s] += (t == null ? void 0 : t[s]) ?? 0;
    return n;
  }
  const z = {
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
    J = [z.PHYSICAL, z.MAGIC, z.FIRE, z.LIGHTNING, z.HOLY],
    Lt = [z.POISON, z.SCARLET_ROT, z.BLEED, z.FROST, z.SLEEP, z.MADNESS, z.DEATH_BLIGHT];
  [...J, ...Lt];
  const at = 1e-8,
    nt = 99,
    gt = 5,
    re = 1,
    wt = 1,
    Ft = 2;
  function Wt(t) {
    return t <= at
      ? "capped"
      : t + at >= Ft
      ? "efficient"
      : t + at >= wt
      ? "diminishing"
      : "severe";
  }
  const se = (t) => Math.floor(t + 1e-9),
    ae = {
      efficient: "Efficient scaling",
      diminishing: "Diminishing returns",
      severe: "Severe diminishing returns",
      capped: "Hard capped",
    };
  function ie(t, e) {
    const { values: n, displayed: s, min: i } = t;
    if (e < i || e > nt || !Number.isFinite(n[e])) return;
    let a = i;
    for (let o = i; o < nt; o++) n[o + 1] - n[o] > at && (a = o + 1);
    let g = a;
    const d = Math.min(gt, nt - i);
    if (d > 0) {
      let o = i - 1;
      for (let E = i; E + d <= nt; E++) n[E + d] - n[E] + at >= re * d && (o = E);
      o < nt - d && (g = Math.min(a, Math.max(i, o + 1)));
    }
    const R = [];
    for (let o = i; o < a; o++) {
      const E = Math.min(a, o + gt),
        L = Math.max(0, (n[E] - n[o]) / (E - o));
      R[o] = L + at >= Ft ? 0 : L + at >= wt ? 1 : 2;
    }
    const b = [],
      C = [],
      N = [];
    for (let o = i; o < a; o++) {
      let E = R[o];
      for (let O = o + 1; O < Math.min(a, o + gt); O++) E = Math.min(E, R[O]);
      b[o] = E;
      const L = b[o - 1] ?? 0;
      E >= 1 && L < 1 && C.push(o), E >= 2 && L < 2 && N.push(o);
    }
    const v = Math.min(a, e + gt),
      B = v > e ? (n[v] - n[e]) / (v - e) : 0,
      U = e >= a ? "capped" : B <= at ? "severe" : Wt(B);
    let I = n[e],
      l = s[e];
    for (let o = e + 1; o <= nt; o++) (I = Math.max(I, n[o])), (l = Math.max(l, s[o]));
    return {
      stage: U,
      next: e === nt ? 0 : n[e + 1] - n[e],
      remaining: Math.max(0, I - n[e]),
      soft: C,
      severe: N,
      hard: a,
      practical: g,
      displayedNext: e === nt ? 0 : s[e + 1] - s[e],
      displayedRemaining: Math.max(0, l - s[e]),
    };
  }
  function Ht(t, e, n) {
    const s = Math.min(nt, e + Math.max(0, Math.trunc(n)));
    let i = 0,
      a = 0;
    for (let g = e + 1; g <= s; g++) {
      const d = t[g] - t[e];
      Number.isFinite(d) && ((a = Math.max(a, d)), g - e <= gt && (i = Math.max(i, d / (g - e))));
    }
    return { rate: i, potential: a, end: s };
  }
  function $t(t, e, n = t) {
    return t <= at || e <= at ? "capped" : Wt(n);
  }
  function Ut(t) {
    const {
        weapon: e,
        attributes: n,
        upgradeLevel: s,
        ineffectiveAttackPowerTypes: i,
        requirementStrength: a,
        effectiveStrength: g,
        evaluate: d,
        metric: R = "ar",
        remainingAttributePoints: b,
      } = t,
      C = R === "spell",
      N = C ? "spell scaling" : "AR",
      v = new Map(),
      B = new Map(),
      U = new Map();
    function I(p, c) {
      const x = p + ":" + c;
      let T = U.get(x);
      return T || ((T = d({ ...n, [p]: c })), U.set(x, T)), T;
    }
    function l(p, c) {
      var ot, tt;
      const x = p + ":" + c;
      if (v.has(x)) return v.get(x);
      if ((v.set(x, void 0), i.includes(p))) return;
      const T = C ? 100 : e.attack[s][p] ?? 0,
        _ = (ot = e.attackElementCorrect[p]) == null ? void 0 : ot[c],
        G = e.attributeScaling[s][c] ?? 0,
        u = e.attributeScaling[0][c] ?? 0,
        m = _ === !0 ? G : _ && u ? (_ * G) / u : 0;
      if (!T || !m || !Number.isFinite(m)) return;
      const y = e.requirements[c] ?? 0;
      let M = Math.max(1, St[c]);
      for (; M < nt && (c === "str" ? a(M) : M) < y; ) M++;
      const r = e.calcCorrectGraphs[p];
      if (!r) return;
      const f = [],
        A =
          Object.keys(((tt = e.attackElementInfluence) == null ? void 0 : tt[p]) ?? {}).length > 0;
      for (let q = M; q <= nt; q++)
        if (
          ((f[q] = A ? I(c, q)[p] ?? 0 : T * m * r[c === "str" ? g(q) : q]), !Number.isFinite(f[q]))
        )
          return;
      if (!A && r.every((q) => Math.abs(q - r[1]) <= at)) return;
      const j = n[c];
      if (!Number.isFinite(f[j])) return;
      const F = I(c, j)[p];
      if (F === void 0 || !Number.isFinite(F)) return;
      const it = F - (C ? 0 : T) - f[j],
        Q = [];
      for (let q = M; q <= nt; q++) Q[q] = se(f[q] + it);
      const X = { values: f, displayed: Q, min: M };
      return v.set(x, X), X;
    }
    const o = new Map();
    function E(p) {
      if (o.has(p)) return o.get(p);
      o.set(p, void 0);
      const c = J.map((u) => l(u, p)).filter((u) => u !== void 0);
      if (!c.length) return;
      const x = Math.max(...c.map((u) => u.min)),
        T = [];
      for (let u = x; u <= nt; u++) T[u] = c.reduce((m, y) => m + y.values[u], 0);
      const _ = [];
      for (let u = x; u <= nt; u++) _[u] = c.reduce((m, y) => m + y.displayed[u], 0);
      const G = { values: T, displayed: _, min: x };
      return o.set(p, G), G;
    }
    function L(p, c) {
      const x = (_) => (_ >= 0 ? "+" : "") + _.toFixed(2),
        T = ae[c.stage];
      return (
        p.toUpperCase() +
        " " +
        n[p] +
        ": " +
        T +
        `
Next point: ` +
        x(c.next) +
        " " +
        N +
        " (" +
        (c.displayedNext >= 0 ? "+" : "") +
        c.displayedNext +
        ` displayed)
Remaining potential: ` +
        c.remaining.toFixed(2) +
        " " +
        N +
        " (" +
        c.displayedRemaining +
        ` displayed)
Estimated soft caps: ` +
        (c.soft.join(", ") || "none") +
        `
Severe diminishing returns: ` +
        (c.severe.join(", ") || "none") +
        `
Practical threshold: ` +
        c.practical +
        (c.practical === c.hard ? " (no earlier practical threshold)" : "") +
        `
Mathematical hard cap: ` +
        c.hard +
        (c.hard === nt ? " (stat limit)" : "")
      );
    }
    const O = new Map();
    function S(p) {
      const c = C ? String(p) : "total AR",
        x = O.get(c);
      if (x) return x;
      const T = new Map();
      let _ = 0;
      if (b !== void 0 && b > 0)
        for (const u of $) {
          const m = C && p !== void 0 ? l(p, u) : E(u);
          if (!m) continue;
          const y = Ht(m.values, n[u], b).rate;
          T.set(u, y), (_ = Math.max(_, y));
        }
      const G = { rates: T, bestRate: _ };
      return O.set(c, G), G;
    }
    return (p, c) => {
      const x = String(p) + ":" + String(c);
      if (B.has(x)) return B.get(x);
      if (
        (B.set(x, void 0),
        (C && (p === void 0 || !(e.sorceryTool || e.incantationTool))) ||
          (p !== void 0 && (!J.includes(p) || i.includes(p))) ||
          (p === void 0 && i.some((M) => J.includes(M))))
      )
        return;
      const T = [],
        { rates: _, bestRate: G } = S(p);
      for (const M of c ? [c] : $) {
        const r = p === void 0 ? E(M) : l(p, M);
        if (!r) continue;
        const f = ie(r, n[M]);
        if (f)
          if (b === void 0) T.push({ attribute: M, analysis: f });
          else {
            const A = Ht(r.values, n[M], b),
              j = A.rate > at ? _.get(M) ?? A.rate : 0;
            T.push({ attribute: M, analysis: f, budget: A, rankRate: j });
          }
      }
      if (!T.length) return;
      b !== void 0
        ? T.sort((M, r) => (r.rankRate ?? 0) - (M.rankRate ?? 0))
        : T.sort(
            (M, r) =>
              +(M.analysis.stage === "capped") - +(r.analysis.stage === "capped") ||
              r.analysis.next - M.analysis.next ||
              r.analysis.remaining - M.analysis.remaining,
          );
      const u = T[0];
      let m;
      const y = {
        stage: b === void 0 ? u.analysis.stage : $t(u.rankRate ?? 0, G),
        get title() {
          return (
            m ??
            (m =
              (c && !C
                ? "Total weapon AR"
                : (C ? "This spell scaling type" : "This damage type") +
                  (T.length > 1
                    ? (b === void 0
                        ? " — colour follows best uncapped stat (if any): "
                        : " — best affordable contributing stat (if any): ") +
                      u.attribute.toUpperCase()
                    : "")) +
              (b === void 0
                ? ""
                : `

Budget mode — ` +
                  b +
                  ` point(s) available.
` +
                  (b === 0
                    ? "No affordable investment. Grey is budget exhaustion, not necessarily a hard cap."
                    : "Colour uses numerical gain per point: green ≥2, yellow ≥1 and below 2, orange above 0 and below 1. Grey = no positive short-window gain.") +
                  `
` +
                  T.map((M) => {
                    var r, f, A;
                    return (
                      M.attribute.toUpperCase() +
                      ": affordable average " +
                      (((r = M.budget) == null ? void 0 : r.rate) ?? 0).toFixed(2) +
                      " " +
                      N +
                      "/point; ranking rate " +
                      (M.rankRate ?? 0).toFixed(2) +
                      " " +
                      (C ? "spell scaling" : "total AR") +
                      "/point; single-stat affordable gain up to +" +
                      (((f = M.budget) == null ? void 0 : f.potential) ?? 0).toFixed(2) +
                      " (through effective " +
                      ((A = M.budget) == null ? void 0 : A.end) +
                      ")."
                    );
                  }).join(`
`) +
                  `
Each estimate spends the same shared pool separately; do not add them together. Not a globally optimal allocation. Unrestricted cap reference below:`) +
              `

` +
              T.map((M) => L(M.attribute, M.analysis)).join(`

`) +
              `

Soft caps: sustained 5-point unrounded ` +
              N +
              ` gains below 2 or below 1 per point. Positive gains are not hard capped.
Practical threshold: no later full 5-point window averages at least 1 marginal ` +
              N +
              " per point (before rounding; displayed gains shown separately).")
          );
        },
      };
      return B.set(x, y), y;
    };
  }
  const ht = [
    [z.POISON, "poison", "Poison"],
    [z.SCARLET_ROT, "rot", "Scarlet rot"],
    [z.BLEED, "bleed", "Blood loss"],
    [z.FROST, "frost", "Frost"],
    [z.SLEEP, "sleep", "Sleep"],
    [z.MADNESS, "madness", "Madness"],
    [z.DEATH_BLIGHT, "deathBlight", "Death blight"],
  ];
  function At(t, e) {
    return Lt.filter((n) => {
      var s;
      return (((s = t.attack[e]) == null ? void 0 : s[n]) ?? 0) > 0;
    });
  }
  function qt(t, e) {
    return At(t, e).length > 0;
  }
  function oe(t, e, n = !0) {
    var i, a, g;
    const s = {};
    for (const [d, R] of ht)
      (((i = t.attack[e.upgradeLevel]) == null ? void 0 : i[d]) ?? 0) > 0 &&
        (s[R] = n
          ? ((a = e.effectiveStatusBuildup) == null ? void 0 : a[d]) ?? e.attackPower[d] ?? 0
          : ((g = e.nativeStatusBuildup) == null ? void 0 : g[d]) ?? e.attackPower[d] ?? 0);
    return s;
  }
  function ce(t, e, n) {
    return (
      !n ||
      !t.statusAdditionalCalcCorrectGraph ||
      At(t, e).every((s) =>
        Object.entries(t.attackElementCorrect[s] ?? {}).every(
          ([i, a]) => i === "arc" || !a || !t.attributeScaling[e][i],
        ),
      )
    );
  }
  function le(t, e, n, s) {
    return At(t, e).some((i) => {
      var a;
      return (
        !!((a = t.attackElementCorrect[i]) != null && a[n]) ||
        (n === "arc" && s && !!t.statusAdditionalCalcCorrectGraph)
      );
    });
  }
  const ue = {
    equal: "Equal priority",
    ar: "AR priority",
    spell: "Spell scaling priority",
    status: "Status buildup",
    arStatus: "Status buildup",
  };
  function de(t) {
    return t === "status"
      ? "arStatus"
      : t === "ar" || t === "spell" || t === "arStatus"
      ? t
      : "equal";
  }
  function zt(t, e, n, s = !1) {
    return t === "arStatus"
      ? e && s
        ? t
        : s
        ? "status"
        : e
        ? "ar"
        : "equal"
      : (t === "status" && !s) || (t === "ar" && !e) || (t === "spell" && !n)
      ? "equal"
      : t;
  }
  function Yt(t, e) {
    const n = qt(t, e.upgradeLevel);
    return {
      ar: J.some((s) => (e.baseAttackPower[s] ?? 0) > 0),
      spell: !!(t.sorceryTool || t.incantationTool),
      ...(n ? { status: !0 } : {}),
    };
  }
  function Kt(t, e, n, s) {
    let i = zt(t, e, n, s);
    return (
      !e && !n && s && (i = "status"),
      {
        priority: i,
        useAR: e && (i === "arStatus" || i === "ar" || i === "equal"),
        useSpell: n && (i === "spell" || i === "equal"),
        useStatus: s && (i === "status" || i === "arStatus"),
      }
    );
  }
  const rt = 1e-8,
    fe = 5,
    pe = 5,
    yt = (t) => $.reduce((e, n) => e + t[n], 0),
    bt = (t) => J.reduce((e, n) => e + (t.attackPower[n] ?? 0), 0),
    Mt = (t) => $.map((e) => t[e]).join(":");
  function me(t) {
    const {
        weapon: e,
        invested: n,
        runeBonuses: s,
        startingMinimums: i,
        current: a,
        remaining: g,
        overBudget: d,
        evaluate: R,
      } = t,
      { ar: b, spell: C, status: N } = Yt(e, a),
      { priority: v, useAR: B, useSpell: U, useStatus: I } = Kt(t.priority, b, C, !!N),
      l = I ? At(e, a.upgradeLevel) : [],
      o = [...(e.sorceryTool ? [z.MAGIC] : []), ...(e.incantationTool ? [z.HOLY] : [])],
      E = bt(a),
      L = (h) => h.reduce((k, w) => k + w, 0) / Math.max(1, h.length);
    function O(h) {
      const k = [];
      return (
        B && k.push(bt(h)),
        U && k.push(L(o.map((w) => h.spellScaling[w] ?? 0))),
        I &&
          k.push(
            L(
              l.map((w) => {
                var P;
                return (
                  ((P = h.effectiveStatusBuildup) == null ? void 0 : P[w]) ?? h.attackPower[w] ?? 0
                );
              }),
            ) / 0.5,
          ),
        B && I ? k.reduce((w, P) => w + P, 0) : L(k)
      );
    }
    const S = O(a);
    function p(h) {
      return O(h) - S;
    }
    function c(h, k) {
      return Math.max(0, O(h) - O(k));
    }
    const x = yt(n) + Math.max(0, g),
      T = Nt(s, i),
      _ = $.some((h) => n[h] < T[h]),
      G = { stats: n, result: a, score: 0, depth: 0, rate: 0 },
      u = new Map(),
      m = new Map([[Mt(n), a]]);
    function y(h) {
      const k = Mt(h);
      let w = m.get(k);
      return w || ((w = R(h)), m.set(k, w)), w;
    }
    const M = new Map(),
      r = new Map();
    let f,
      A,
      j = 0;
    const F = (h, k) =>
      !k || h.rate > k.rate + rt || (Math.abs(h.rate - k.rate) <= rt && h.score > k.score + rt);
    function it(h) {
      if (h.score <= rt || h.result.ineffectiveAttributes.length) return;
      F(h, A) && (A = h), (j = Math.max(j, h.rate));
      const k = $.filter((D) => h.stats[D] > n[D]),
        w = new Map(),
        P = new Map();
      for (const D of k) {
        const W = k.length === 1 ? a : y({ ...h.stats, [D]: n[D] }),
          H = k.length === 1 ? h.rate : (h.score - p(W)) / (h.stats[D] - n[D]),
          K = Math.max(0, Math.min(h.rate, H)),
          Z = Math.min(
            c(h.result, a) / h.depth,
            c(h.result, W) / (k.length === 1 ? h.depth : h.stats[D] - n[D]),
          );
        w.set(D, K), P.set(D, Z);
        const V = u.get(D);
        K > rt &&
          (!V || K > V.rate + rt || (Math.abs(K - V.rate) <= rt && F(h, V.candidate))) &&
          u.set(D, { candidate: h, rate: K, absoluteRate: Z });
      }
      for (const D of J) {
        const W = Math.max(
          0,
          ...k
            .filter((et) => {
              var dt;
              return !!((dt = e.attackElementCorrect[D]) != null && dt[et]);
            })
            .map((et) => w.get(et) ?? 0),
        );
        if (W <= rt) continue;
        const H = Math.max(
            0,
            ...k
              .filter((et) => {
                var dt;
                return !!((dt = e.attackElementCorrect[D]) != null && dt[et]);
              })
              .map((et) => P.get(et) ?? 0),
          ),
          K = (et, dt) => {
            const It = et.get(D),
              Be = Math.min(H, dt / h.depth);
            (!It || W > It.rate + rt || (Math.abs(W - It.rate) <= rt && F(h, It.candidate))) &&
              et.set(D, { candidate: h, rate: W, absoluteRate: Be });
          },
          Z = (h.result.attackPower[D] ?? 0) - (a.attackPower[D] ?? 0),
          V = (h.result.spellScaling[D] ?? 0) - (a.spellScaling[D] ?? 0);
        Z > rt && K(M, Z), C && V > rt && K(r, V);
      }
      bt(h.result) > E + rt && F(h, f) && (f = h);
    }
    let Q = !1;
    function X() {
      if (Q || ((Q = !0), d || _ || (!b && !C && !N))) return;
      const h = $.filter(
        (P) =>
          (e.requirements[P] ?? 0) > 0 ||
          J.some((D) => {
            var W;
            return (
              ((b && (a.baseAttackPower[D] ?? 0) > 0) || C) &&
              !!((W = e.attackElementCorrect[D]) != null && W[P]) &&
              !!e.attributeScaling[a.upgradeLevel][P]
            );
          }) ||
          (I &&
            (l.some((D) => {
              var W;
              return !!((W = e.attackElementCorrect[D]) != null && W[P]);
            }) ||
              (P === "arc" && !!e.statusAdditionalCalcCorrectGraph))),
      );
      let k = [G];
      const w = new Set([Mt(n)]);
      for (let P = 1; P <= fe && k.length; P++) {
        const D = [],
          W = (H) => {
            const K = Mt(H);
            if (w.has(K)) return;
            w.add(K);
            const Z = y(H);
            if (Z.ineffectiveAttributes.some((dt) => !a.ineffectiveAttributes.includes(dt))) return;
            const V = p(Z);
            if (!Number.isFinite(V)) return;
            const et = { stats: H, result: Z, score: V, depth: P, rate: V / P };
            it(et), D.push(et);
          };
        for (const H of k)
          for (const K of h) {
            if (H.stats[K] < n[K] || H.stats[K] >= 99) continue;
            const Z = { ...H.stats, [K]: H.stats[K] + 1 };
            yt(Z) <= x && W(Z);
            for (const V of $)
              V !== K && H.stats[V] <= n[V] && H.stats[V] > T[V] && W({ ...Z, [V]: Z[V] - 1 });
          }
        D.sort(
          (H, K) =>
            H.result.ineffectiveAttributes.length - K.result.ineffectiveAttributes.length ||
            K.score - H.score,
        ),
          (k = D.slice(0, pe));
      }
      m.clear();
    }
    const ot = I
        ? ue[v]
        : B && U
        ? "Equal priority (average AR and casting gains)"
        : B
        ? "AR priority"
        : U
        ? "Spell scaling priority"
        : "No applicable objective",
      tt = (h) => (h >= 0 ? "+" : "") + h.toFixed(2),
      q = (h) => {
        const k = $.filter((P) => h.stats[P] !== n[P])
            .map((P) => `${P.toUpperCase()} ${n[P]} → ${h.stats[P]}`)
            .join(", "),
          w = o
            .map(
              (P) =>
                `${P === z.MAGIC ? "Sorcery" : "Incantation"}: ${tt(
                  (h.result.spellScaling[P] ?? 0) - (a.spellScaling[P] ?? 0),
                )}`,
            )
            .join("; ");
        return `${k}
AR: ${tt(bt(h.result) - E)}${w ? " · " + w : ""}${l
          .map((P) => {
            var D, W, H;
            return (
              " · " +
              (((D = ht.find(([K]) => K === P)) == null ? void 0 : D[2]) ?? P) +
              ": " +
              tt(
                (((W = h.result.effectiveStatusBuildup) == null ? void 0 : W[P]) ??
                  h.result.attackPower[P] ??
                  0) -
                  (((H = a.effectiveStatusBuildup) == null ? void 0 : H[P]) ??
                    a.attackPower[P] ??
                    0),
              )
            );
          })
          .join("")}
Objective: ${tt(h.score)} units (${tt(h.rate)} per move); ${h.depth} move(s), ${
          yt(h.stats) - yt(n)
        } new point(s).`;
      },
      st = new Map();
    return (h, k, w) => {
      if (
        (h === "spell" && (!C || k === void 0 || !J.includes(k))) ||
        (h === "ar" && k !== void 0 && (!J.includes(k) || !(a.baseAttackPower[k] ?? 0))) ||
        (h === "ar" && k === void 0 && w === void 0 && !b) ||
        (w &&
          !e.attributeScaling[a.upgradeLevel][w] &&
          !(I && w === "arc" && e.statusAdditionalCalcCorrectGraph)) ||
        (k !== void 0 && a.ineffectiveAttackPowerTypes.includes(k)) ||
        (h === "ar" &&
          !w &&
          k === void 0 &&
          a.ineffectiveAttackPowerTypes.some((et) => J.includes(et)))
      )
        return;
      X();
      const P = `${h}:${k}:${w}`,
        D = st.get(P);
      if (D) return D;
      const W = w ? u.get(w) : k !== void 0 ? (h === "spell" ? r : M).get(k) : void 0,
        H = w || k !== void 0 ? (W == null ? void 0 : W.candidate) : I ? A : f,
        K =
          (W == null ? void 0 : W.absoluteRate) ??
          (H ? (I ? c(H.result, a) : Math.min(c(H.result, a), bt(H.result) - E)) / H.depth : 0);
      let Z;
      const V = {
        stage: $t((W == null ? void 0 : W.rate) ?? (H == null ? void 0 : H.rate) ?? 0, j, K),
        get title() {
          return Z !== void 0
            ? Z
            : (Z =
                `${ot} — joint investment guidance
${g} point(s) available. ${
                  _
                    ? i
                      ? "Entered stats below class/rune-adjusted minimum; correct them before searching."
                      : "Entered stats below rune-adjusted minimum; correct them before searching."
                    : d
                    ? "Current allocation exceeds budget; reduce invested stats first."
                    : "Both spending and transfers are checked together."
                }
` +
                (H
                  ? `Best found improving plan for this cell:
${q(H)}`
                  : "No improving plan for this cell found within the search. Grey is not necessarily a hard cap.") +
                (A
                  ? `

Best overall plan found:
${q(A)}`
                  : `
No improving legal allocation found within the search.`) +
                `

Colours use unrounded numerical gain per move: green ≥2, yellow ≥1 and below 2, orange above 0 and below 1. Grey means no improving plan found, not necessarily a hard cap. For status objectives, 0.5 effective buildup equals one guidance unit; combined guidance adds AR and buildup units (optimizer balances normalized progress separately). Equal retains its AR/casting average. Dual casting and multiple statuses are averaged within their channel. One move spends or transfers one point. The bounded five-move search is guidance, not a proof of global optimality.` +
                (W
                  ? `
Conditional ranking rate: ${tt(W.rate)} units per move (limited by its own contribution).`
                  : "") +
                `
Numerical return: ${K.toFixed(2)} unrounded unit(s) per move.`);
        },
      };
      return st.set(P, V), V;
    };
  }
  const pt = {
    DAGGER: 1,
    STRAIGHT_SWORD: 3,
    GREATSWORD: 5,
    COLOSSAL_SWORD: 7,
    CURVED_SWORD: 9,
    CURVED_GREATSWORD: 11,
    KATANA: 13,
    TWINBLADE: 14,
    THRUSTING_SWORD: 15,
    HEAVY_THRUSTING_SWORD: 16,
    AXE: 17,
    GREATAXE: 19,
    HAMMER: 21,
    GREAT_HAMMER: 23,
    FLAIL: 24,
    SPEAR: 25,
    GREAT_SPEAR: 28,
    HALBERD: 29,
    REAPER: 31,
    FIST: 35,
    CLAW: 37,
    WHIP: 39,
    COLOSSAL_WEAPON: 41,
    LIGHT_BOW: 50,
    BOW: 51,
    GREATBOW: 53,
    CROSSBOW: 55,
    BALLISTA: 56,
    GLINTSTONE_STAFF: 57,
    DUAL_CATALYST: 59,
    SACRED_SEAL: 61,
    SMALL_SHIELD: 65,
    MEDIUM_SHIELD: 67,
    GREATSHIELD: 69,
    ARROW: 81,
    BOLT: 83,
    GREATARROW: 85,
    BALLISTA_BOLT: 86,
    TORCH: 87,
    HAND_TO_HAND: 88,
    PERFUME_BOTTLE: 89,
    THRUSTING_SHIELD: 90,
    THROWING_BLADE: 91,
    BACKHAND_BLADE: 92,
    LIGHT_GREATSWORD: 93,
    GREAT_KATANA: 94,
    BEAST_CLAW: 95,
  };
  function Ot({ twoHanding: t = !1, weapon: e, attributes: n }) {
    let s = t;
    return (
      e.paired && (s = !1),
      (e.weaponType === pt.LIGHT_BOW ||
        e.weaponType === pt.BOW ||
        e.weaponType === pt.GREATBOW ||
        e.weaponType === pt.BALLISTA) &&
        (s = !0),
      s ? { ...n, str: Math.floor(n.str * 1.5) } : n
    );
  }
  function vt({
    weapon: t,
    attributes: e,
    investedAttributes: n = e,
    remainingAttributePoints: s,
    investmentPriority: i,
    runeBonuses: a,
    startingMinimums: g,
    investmentOverBudget: d,
    twoHanding: R,
    upgradeLevel: b,
    disableTwoHandingAttackPowerBonus: C,
    includeArcaneBonus: N,
    ineffectiveAttributePenalty: v = 0.4,
    skipScalingEfficiency: B = !1,
    traceContributions: U = !1,
  }) {
    var u;
    const I = Ot({ twoHanding: R, weapon: t, attributes: e }),
      l = Object.entries(t.requirements)
        .filter(([m, y]) => I[m] < y)
        .map(([m]) => m),
      o = U ? {} : void 0,
      E = [],
      L = {},
      O = {},
      S = {},
      p = {},
      c = {},
      x = {},
      T = {},
      _ = t.stability ? t.stability[b] : 0;
    for (const m of [...J, ...Lt]) {
      const y = J.includes(m);
      T[m] = t.guardCutRate[b][m];
      const M = t.attack[b][m] ?? 0,
        r = t.attackElementCorrect[m] ?? {},
        f = ((u = t.attackElementInfluence) == null ? void 0 : u[m]) ?? {},
        A = y && Object.keys(f).length > 0;
      let j = 0,
        F = 1;
      const it = y && l.some((Q) => r[Q]);
      if ((it && A && E.push(m), it && !A)) (F = 1 - v), E.push(m);
      else {
        const Q = !C && y ? I : e;
        for (const X of $) {
          const ot = F,
            tt = r[X];
          if (tt) {
            let q;
            if (
              (tt === !0
                ? (q = t.attributeScaling[b][X] ?? 0)
                : (q = (tt * (t.attributeScaling[b][X] ?? 0)) / (t.attributeScaling[0][X] ?? 0)),
              A)
            ) {
              const st = f[X] ?? 1,
                h = q ? t.calcCorrectGraphs[m][Q[X]] * q : 0,
                k = l.includes(X) ? (1 - v) * st - 1 : st - 1 + h * st;
              (F += k), (j = Math.min(j, k));
            } else q && (F += t.calcCorrectGraphs[m][Q[X]] * q);
          }
          if (o && y) {
            const q = o[m] ?? (o[m] = {});
            q[X] = (F - ot) * M;
          }
        }
      }
      if ((A && (F = Math.max(F, 1 + j)), M && ((L[m] = M), (O[m] = M * F), !y))) {
        const Q =
            N && t.statusAdditionalCalcCorrectGraph
              ? 100 * t.statusAdditionalCalcCorrectGraph[I.arc]
              : 1,
          X = O[m];
        S[m] = X;
        const ot = X * Q;
        (p[m] = ot), (O[m] = ot);
      }
      y && (t.sorceryTool || t.incantationTool) && (x[m] = 100 * F), (c[m] = (F - 1) * 100);
    }
    const G = {
      ...(s === void 0 ? {} : { remainingAttributePoints: s }),
      attributeARContributions: o,
      evaluateWeaponScenario: void 0,
      getNextPointARGain: void 0,
      getScalingEfficiency: void 0,
      attributeBonusMultipliers: t.attributeBonuses
        ? {
            poise: t.attributeBonuses.poise[Math.max(1, Math.min(99, Math.trunc(n.str)))] ?? 1,
            critical:
              t.attributeBonuses.critical[Math.max(1, Math.min(99, Math.trunc(n.dex)))] ?? 1,
            staminaCost:
              t.attributeBonuses.staminaCost[Math.max(1, Math.min(99, Math.trunc(n.dex)))] ?? 1,
          }
        : void 0,
      upgradeLevel: b,
      baseAttackPower: L,
      scalingPercent: c,
      attackPower: O,
      nativeStatusBuildup: S,
      effectiveStatusBuildup: p,
      guardCutRate: T,
      stability: _,
      spellScaling: x,
      ineffectiveAttributes: l,
      ineffectiveAttackPowerTypes: E,
    };
    return B
      ? G
      : ge(
          {
            weapon: t,
            attributes: e,
            investedAttributes: n,
            remainingAttributePoints: s,
            investmentPriority: i,
            runeBonuses: a,
            startingMinimums: g,
            investmentOverBudget: d,
            twoHanding: R,
            upgradeLevel: b,
            disableTwoHandingAttackPowerBonus: C,
            includeArcaneBonus: N,
            ineffectiveAttributePenalty: v,
          },
          G,
        );
  }
  function ge(
    {
      weapon: t,
      attributes: e,
      remainingAttributePoints: n,
      investmentPriority: s = "equal",
      runeBonuses: i,
      startingMinimums: a,
      investmentOverBudget: g,
      twoHanding: d,
      upgradeLevel: R,
      disableTwoHandingAttackPowerBonus: b,
      includeArcaneBonus: C,
      ineffectiveAttributePenalty: N = 0.4,
    },
    v,
  ) {
    const { attackPower: B, ineffectiveAttributes: U } = v;
    let I, l;
    const o = (u) => Ot({ weapon: t, twoHanding: d, attributes: { ...e, str: u } }).str,
      E = (u) => (b ? u : o(u)),
      L = (u) =>
        vt({
          weapon: t,
          attributes: u,
          twoHanding: d,
          upgradeLevel: R,
          disableTwoHandingAttackPowerBonus: b,
          includeArcaneBonus: C,
          ineffectiveAttributePenalty: N,
          skipScalingEfficiency: !0,
        }),
      O = !!i && $.some((u) => i[u] > 0),
      S = Nt(i, a),
      p = (u) =>
        (!O && !a) || !u
          ? u
          : {
              stage: u.stage,
              get title() {
                return (
                  (a
                    ? `Starting class prediction floors — entered stats include any active runes; no bonus is added again.
`
                    : `Grafted Rune prediction floors — entered stats already include rune bonuses. No bonus is added again.
`) +
                  $.filter((m) => !!a || ((i == null ? void 0 : i[m]) ?? 0) > 0)
                    .map((m) => `${m.toUpperCase()} minimum ${S[m]} (entered ${e[m]})`)
                    .join(" · ") +
                  `
Class minimums and rune points cannot be transferred.

` +
                  u.title
                );
              },
            };
    let c;
    const x = () =>
      c ??
      (c = me({
        weapon: t,
        invested: e,
        remaining: n ?? 0,
        priority: s,
        runeBonuses: i,
        startingMinimums: a,
        overBudget: g,
        current: v,
        evaluate: L,
      }));
    let T;
    const _ = () =>
        T ??
        (T = Ut({
          weapon: t,
          attributes: e,
          upgradeLevel: R,
          ineffectiveAttackPowerTypes: v.ineffectiveAttackPowerTypes,
          requirementStrength: o,
          effectiveStrength: E,
          evaluate: (u) => L(u).attackPower,
        })),
      G = (u, m) => {
        if (!u) return;
        let y;
        return {
          stage: u.stage,
          get title() {
            if (y === void 0) {
              const M = m();
              y =
                u.title +
                (M
                  ? `

Unrestricted cap reference:
` + M.title
                  : "");
            }
            return y;
          },
        };
      };
    return {
      ...v,
      evaluateWeaponScenario: (u, m = R, y = !1) =>
        vt({
          weapon: t,
          attributes: { ...e, ...u },
          twoHanding: d,
          upgradeLevel: Math.max(0, Math.min(t.attack.length - 1, Math.trunc(m))),
          disableTwoHandingAttackPowerBonus: b,
          includeArcaneBonus: C,
          ineffectiveAttributePenalty: N,
          skipScalingEfficiency: !0,
          traceContributions: y,
        }),
      getNextPointARGain: (u) => {
        if ((I ?? (I = new Map()), I.has(u))) return I.get(u);
        const m = e[u];
        let y;
        if (Number.isInteger(m) && m >= 1 && m <= 99) {
          const M = J.reduce((r, f) => r + (B[f] ?? 0), 0);
          if (Number.isFinite(M))
            if (m === 99)
              y = { gain: 0, displayedGain: 0, level: m, atLimit: !0, requirementMet: !1 };
            else {
              const r = vt({
                  weapon: t,
                  attributes: { ...e, [u]: m + 1 },
                  twoHanding: d,
                  upgradeLevel: R,
                  disableTwoHandingAttackPowerBonus: b,
                  includeArcaneBonus: C,
                  ineffectiveAttributePenalty: N,
                  skipScalingEfficiency: !0,
                }),
                f = J.reduce((A, j) => A + (r.attackPower[j] ?? 0), 0);
              if (Number.isFinite(f)) {
                const A = f - M;
                y = {
                  gain: Math.abs(A) < 1e-8 ? 0 : A,
                  displayedGain: Math.floor(f + 1e-9) - Math.floor(M + 1e-9),
                  level: m,
                  atLimit: !1,
                  requirementMet: U.includes(u) && !r.ineffectiveAttributes.includes(u),
                };
              }
            }
        }
        return I.set(u, y), y;
      },
      ...(t.sorceryTool || t.incantationTool
        ? {
            getSpellScalingEfficiency: (u) => (
              l ??
                (l = Ut({
                  weapon: t,
                  attributes: e,
                  upgradeLevel: R,
                  ineffectiveAttackPowerTypes: v.ineffectiveAttackPowerTypes,
                  requirementStrength: o,
                  effectiveStrength: E,
                  metric: "spell",
                  evaluate: (m) =>
                    vt({
                      weapon: t,
                      attributes: m,
                      twoHanding: d,
                      upgradeLevel: R,
                      disableTwoHandingAttackPowerBonus: b,
                      includeArcaneBonus: C,
                      ineffectiveAttributePenalty: N,
                      skipScalingEfficiency: !0,
                    }).spellScaling,
                })),
              p(n === void 0 ? l(u) : G(x()("spell", u), () => (l == null ? void 0 : l(u))))
            ),
          }
        : {}),
      getScalingEfficiency: (u, m) =>
        p(n === void 0 ? _()(u, m) : G(x()("ar", u, m), () => _()(u, m))),
    };
  }
  const Pt = { ar: 1, spell: 1, status: 0.1 };
  function Vt(t) {
    const e = t && typeof t == "object" ? t : {},
      n = (s, i) =>
        typeof s == "number" && Number.isFinite(s)
          ? Math.max(0.05, Math.min(10, Math.round(s * 20) / 20))
          : i;
    return { ar: n(e.ar, Pt.ar), spell: n(e.spell, Pt.spell), status: n(e.status, Pt.status) };
  }
  function Bt(t) {
    return t.useStatus && !t.useAR && !t.useSpell;
  }
  function he(t, e, n) {
    const s = (a) => a.reduce((g, d) => g + d, 0) / Math.max(1, a.length),
      i = [];
    return (
      e.useAR && i.push(t.ar / n.ar),
      e.useSpell &&
        i.push(s([t.sorcery, t.incantation].filter((a) => a !== void 0).map((a) => a / n.spell))),
      e.useStatus &&
        i.push(
          s(
            ht
              .map(([, a]) => t[a])
              .filter((a) => a !== void 0)
              .map((a) => a / n.status),
          ),
        ),
      e.useAR && e.useStatus ? i.reduce((a, g) => a + g, 0) : s(i)
    );
  }
  function Xt(t, e, n) {
    const s = (d) => {
        const R = (n[d] ?? 0) - (e[d] ?? 0);
        return R > 1e-9 ? (100 * ((t[d] ?? 0) - (e[d] ?? 0))) / R : void 0;
      },
      i = s("ar"),
      a = ht.map(([, d]) => s(d)).filter((d) => d !== void 0),
      g = a.length ? a.reduce((d, R) => d + R, 0) / a.length : void 0;
    return i === void 0 ? g ?? 0 : g === void 0 ? i : Math.min(i, g) + (0.001 * (i + g)) / 2;
  }
  function Jt(t, e, n) {
    return (100 * (t - n)) / Math.max(1, e);
  }
  const Gt = [
    {
      id: "vagabond",
      label: "Vagabond",
      level: 10,
      vigor: 15,
      mind: 10,
      endurance: 11,
      attributes: { str: 14, dex: 13, int: 9, fai: 9, arc: 8 },
    },
    {
      id: "warrior",
      label: "Warrior",
      level: 10,
      vigor: 13,
      mind: 12,
      endurance: 11,
      attributes: { str: 10, dex: 16, int: 10, fai: 8, arc: 9 },
    },
    {
      id: "hero",
      label: "Hero",
      level: 10,
      vigor: 15,
      mind: 9,
      endurance: 13,
      attributes: { str: 16, dex: 10, int: 7, fai: 9, arc: 10 },
    },
    {
      id: "bandit",
      label: "Bandit",
      level: 10,
      vigor: 11,
      mind: 11,
      endurance: 13,
      attributes: { str: 9, dex: 14, int: 9, fai: 8, arc: 14 },
    },
    {
      id: "astrologer",
      label: "Astrologer",
      level: 10,
      vigor: 11,
      mind: 16,
      endurance: 10,
      attributes: { str: 8, dex: 12, int: 16, fai: 7, arc: 9 },
    },
    {
      id: "prophet",
      label: "Prophet",
      level: 10,
      vigor: 11,
      mind: 15,
      endurance: 9,
      attributes: { str: 11, dex: 10, int: 7, fai: 16, arc: 10 },
    },
    {
      id: "samurai",
      label: "Samurai",
      level: 10,
      vigor: 12,
      mind: 11,
      endurance: 14,
      attributes: { str: 12, dex: 15, int: 9, fai: 8, arc: 8 },
    },
    {
      id: "prisoner",
      label: "Prisoner",
      level: 10,
      vigor: 11,
      mind: 13,
      endurance: 11,
      attributes: { str: 10, dex: 14, int: 14, fai: 7, arc: 9 },
    },
    {
      id: "confessor",
      label: "Confessor",
      level: 10,
      vigor: 12,
      mind: 13,
      endurance: 10,
      attributes: { str: 12, dex: 12, int: 8, fai: 14, arc: 8 },
    },
    {
      id: "wretch",
      label: "Wretch",
      level: 10,
      vigor: 10,
      mind: 10,
      endurance: 10,
      attributes: { str: 10, dex: 10, int: 10, fai: 10, arc: 10 },
    },
    {
      id: "perfumer",
      label: "Perfumer",
      level: 10,
      vigor: 10,
      mind: 12,
      endurance: 11,
      attributes: { str: 9, dex: 14, int: 10, fai: 7, arc: 16 },
    },
    {
      id: "scout",
      label: "Scout",
      level: 10,
      vigor: 12,
      mind: 11,
      endurance: 12,
      attributes: { str: 12, dex: 11, int: 10, fai: 10, arc: 11 },
    },
    {
      id: "gladiator",
      label: "Gladiator",
      level: 10,
      vigor: 12,
      mind: 9,
      endurance: 13,
      attributes: { str: 14, dex: 14, int: 9, fai: 6, arc: 12 },
    },
    {
      id: "guide",
      label: "Guide",
      level: 10,
      vigor: 13,
      mind: 15,
      endurance: 11,
      attributes: { str: 9, dex: 11, int: 10, fai: 14, arc: 6 },
    },
    {
      id: "heavy",
      label: "Heavy",
      level: 10,
      vigor: 13,
      mind: 10,
      endurance: 14,
      attributes: { str: 15, dex: 11, int: 8, fai: 9, arc: 9 },
    },
    {
      id: "idus",
      label: "Idus",
      level: 10,
      vigor: 12,
      mind: 12,
      endurance: 11,
      attributes: { str: 13, dex: 15, int: 8, fai: 11, arc: 7 },
    },
  ];
  function Et(t) {
    return Gt.find((e) => e.id === t);
  }
  function be(t) {
    var e;
    return ((e = Et(t)) == null ? void 0 : e.id) ?? "unrestricted";
  }
  function ve(t) {
    var e;
    return ((e = Et(t)) == null ? void 0 : e.attributes) ?? St;
  }
  const Se = 722,
    Ae = $.reduce((t, e) => t + 99 - St[e], 0),
    _t = (t) => (t !== null && typeof t == "object" && !Array.isArray(t) ? t : {}),
    ct = (t, e, n, s) =>
      typeof t == "number" && Number.isFinite(t) ? Math.max(e, Math.min(n, Math.trunc(t))) : s;
  function ye(t) {
    const e = _t(t),
      n = _t(e.graftedRunes),
      s = {
        startingClass: be(e.startingClass),
        budget:
          typeof e.budget == "number" && Number.isFinite(e.budget) ? ct(e.budget, 0, Ae, 0) : null,
        priority: de(e.priority),
        ...(e.strategy === "efficient" || e.strategy === "maximum" ? { strategy: e.strategy } : {}),
        ...(e.returns !== void 0 ? { returns: Vt(e.returns) } : {}),
        graftedRunesEnabled: e.graftedRunesEnabled === !0,
        graftedRunes: {
          str: ct(n.str, 0, 4, 0),
          dex: ct(n.dex, 0, 4, 0),
          int: ct(n.int, 0, 4, 0),
          fai: ct(n.fai, 0, 4, 0),
          arc: ct(n.arc, 0, 4, 0),
        },
      },
      i = Et(s.startingClass);
    if (
      i &&
      e.levelBudget !== void 0 &&
      e.levelBudget !== null &&
      typeof e.levelBudget == "object" &&
      !Array.isArray(e.levelBudget)
    ) {
      const a = _t(e.levelBudget);
      (s.levelBudget = {
        level: ct(a.level, i.level, Se, i.level),
        vigor: ct(a.vigor, 0, 99, i.vigor),
        mind: ct(a.mind, 0, 99, i.mind),
        endurance: ct(a.endurance, 0, 99, i.endurance),
      }),
        (s.budget = Me(s).budget);
    }
    return s;
  }
  function Me(t) {
    const e = Et(t.startingClass),
      n = t.levelBudget;
    if (!e || !n) return { earned: 0, reserved: 0, raw: 0, capacity: 0, budget: null };
    const s = n.level - e.level,
      i =
        Math.max(0, n.vigor - e.vigor) +
        Math.max(0, n.mind - e.mind) +
        Math.max(0, n.endurance - e.endurance),
      a = s - i,
      g = Rt(t),
      d = $.reduce((R, b) => R + 99 - g[b], 0);
    return { earned: s, reserved: i, raw: a, capacity: d, budget: a < 0 ? null : Math.min(a, d) };
  }
  function Rt(t) {
    return Nt(
      t != null && t.graftedRunesEnabled ? t.graftedRunes : void 0,
      ve(t == null ? void 0 : t.startingClass),
    );
  }
  function Ee(t, e) {
    const n = Rt(e);
    return $.reduce((s, i) => s + Math.max(0, t[i] - n[i]), 0);
  }
  function jt(t, e) {
    const n = Rt(e);
    return (
      e.budget !== null &&
      $.every((s) => Number.isInteger(t[s]) && t[s] >= n[s] && t[s] <= 99) &&
      Ee(t, e) <= e.budget
    );
  }
  function Qt(t, e) {
    const {
      attributes: n,
      investedAttributes: s,
      remainingAttributePoints: i,
      investmentPriority: a,
      runeBonuses: g,
      startingMinimums: d,
      investmentOverBudget: R,
      twoHanding: b,
      regularUpgradeLevel: C,
      specialUpgradeLevel: N,
      maxSpecialUpgradeLevel: v,
      disableTwoHandingAttackPowerBonus: B,
      includeArcaneBonus: U,
      ineffectiveAttributePenalty: I,
    } = e;
    return {
      weapon: t,
      attributes: n,
      investedAttributes: s,
      remainingAttributePoints: i,
      investmentPriority: a,
      runeBonuses: g,
      startingMinimums: d,
      investmentOverBudget: R,
      twoHanding: b,
      disableTwoHandingAttackPowerBonus: B,
      includeArcaneBonus: U,
      ineffectiveAttributePenalty: I,
      upgradeLevel: t.attack.length - 1 === v ? N : Math.min(C, t.attack.length - 1),
    };
  }
  function lt(t, e, n = !0) {
    return {
      ...oe(t, e, n),
      ar: J.reduce((s, i) => s + (e.attackPower[i] ?? 0), 0),
      ...(t.sorceryTool ? { sorcery: e.spellScaling[z.MAGIC] ?? 0 } : {}),
      ...(t.incantationTool ? { incantation: e.spellScaling[z.HOLY] ?? 0 } : {}),
    };
  }
  function Zt(t, e, n, s) {
    const { ar: i, spell: a, status: g } = Yt(t, e),
      { priority: d, useAR: R, useSpell: b, useStatus: C } = Kt(n, i, a, !!g),
      N = lt(t, e),
      v = [];
    if (
      (t.sorceryTool && v.push("sorcery"),
      t.incantationTool && v.push("incantation"),
      !R && !b && !C)
    )
      throw Error("This weapon has no applicable objective.");
    const B = s ? lt(t, s) : N,
      U = ht.map(([, o]) => o).filter((o) => N[o] !== void 0),
      I = (o, E) => (100 * ((E[o] ?? 0) - (N[o] ?? 0))) / Math.max(1, Math.abs(B[o] ?? 0));
    return {
      priority: d,
      useAR: R,
      useSpell: b,
      useStatus: C,
      current: N,
      score: (o) =>
        ((R ? I("ar", o) : 0) +
          (b ? v.reduce((E, L) => E + I(L, o), 0) / v.length : 0) +
          (C ? U.reduce((E, L) => E + I(L, o), 0) / U.length : 0)) /
        (Number(R) + Number(b) + Number(C)),
    };
  }
  const Re = 1e-9,
    Y = (t) => $.reduce((e, n) => e + t[n], 0),
    te = (t, e) => $.reduce((n, s) => n + Math.abs(t[s] - e[s]), 0);
  function ut(t, e) {
    for (let n = 0; n < t.length; n++) if (Math.abs(t[n] - e[n]) > Re) return t[n] > e[n] ? 1 : -1;
    return 0;
  }
  function Dt({
    minimums: t,
    maximums: e,
    current: n,
    extra: s,
    additive: i,
    active: a,
    evaluate: g,
    progress: d,
  }) {
    const R = g(t);
    let b,
      C = 0;
    const N = (l) => {
        const o = g(l);
        if (o.length !== R.length || o.some((E) => !Number.isFinite(E)))
          throw Error("Invalid objective data.");
        return o;
      },
      v = (l, o) => {
        if (!o) return !0;
        const E = ut(l.scores, o.scores);
        return (
          E > 0 ||
          (E === 0 &&
            (Y(l.stats) < Y(o.stats) ||
              (Y(l.stats) === Y(o.stats) && te(l.stats, n) < te(o.stats, n))))
        );
      },
      B = (l) => {
        v(l, b) && (b = { stats: { ...l.stats }, scores: [...l.scores] });
      },
      U = () => {
        C++, C % 8192 === 0 && (d == null || d(C));
      };
    if (s < 0 || !Number.isInteger(s))
      throw Error("Not enough points for the shared requirements and locks.");
    if (R.some((l) => !Number.isFinite(l))) throw Error("Invalid objective data.");
    if (i) {
      let l = new Map([[0, { stats: { ...t }, scores: R }]]);
      for (const o of $) {
        const E = Array.from({ length: Math.min(s, e[o] - t[o]) + 1 }, (O, S) =>
            N({ ...t, [o]: t[o] + S }).map((p, c) => p - R[c]),
          ),
          L = new Map();
        for (const [O, S] of l)
          for (let p = 0; p < E.length && O + p <= s; p++) {
            const c = {
              stats: { ...S.stats, [o]: t[o] + p },
              scores: S.scores.map((x, T) => x + E[p][T]),
            };
            U(), v(c, L.get(O + p)) && L.set(O + p, c);
          }
        l = L;
      }
      for (const o of l.values()) B(o);
    } else {
      const l = { ...t },
        o = (E, L) => {
          if (E === a.length) {
            U(), B({ stats: l, scores: N(l) });
            return;
          }
          const O = a[E];
          for (let S = 0; S <= Math.min(L, e[O] - t[O]); S++) (l[O] = t[O] + S), o(E + 1, L - S);
        };
      o(0, s);
    }
    if (!b) throw Error("No legal shared allocation found.");
    const I = N(b.stats);
    if (I.some((l, o) => Math.abs(l - b.scores[o]) > 1e-7))
      throw Error("Shared build search verification failed.");
    if ($.some((l) => n[l] < t[l] || n[l] > e[l]) === !1 && Y(n) - Y(t) <= s) {
      const l = N(n);
      if (ut(I, l) < 0) throw Error("Shared build search found a worse legal allocation.");
    }
    return {
      stats: b.stats,
      scores: I,
      checked: C,
      method: i ? "dynamic programming" : "exhaustive search",
    };
  }
  function ft(t, e, n = !1) {
    return e.flatMap((s) => {
      const i = s.map((d) => (n ? t[d] : Math.max(0, t[d]))),
        a = Math.min(...i),
        g = n
          ? i.reduce((d, R) => d + R, 0) / i.length
          : i.some((d) => d === 0)
          ? 0
          : Math.exp(i.reduce((d, R) => d + Math.log(R), 0) / i.length);
      return [a, g];
    });
  }
  const Tt = 1e-7,
    xt = (t, e) => $.reduce((n, s) => n + Math.abs(t[s] - e[s]), 0);
  function Te(t) {
    const {
        minimums: e,
        maximums: n,
        current: s,
        extra: i,
        additive: a,
        evaluate: g,
        groups: d,
        progress: R,
        signed: b = !1,
      } = t,
      C = (S) => ft(g(S), d, b);
    if (!a) return Dt({ ...t, evaluate: C });
    if (d.every((S) => S.length === 1)) {
      const S = Dt({
        ...t,
        evaluate: (p) => {
          const c = g(p);
          return d.map((x) => c[x[0]]);
        },
      });
      return { ...S, scores: C(S.stats) };
    }
    const N = Dt({
      ...t,
      evaluate: (S) => {
        const p = g(S);
        return d.map((c) => c.reduce((x, T) => x + p[T], 0) / c.length);
      },
    });
    let v = { stats: N.stats, scores: C(N.stats) },
      B = N.checked;
    const U = (S) => $.every((p) => S[p] >= e[p] && S[p] <= n[p]) && Y(S) - Y(e) <= i,
      I = (S, p) => {
        const c = ut(p, v.scores);
        (c > 0 ||
          (c === 0 && (Y(S) < Y(v.stats) || (Y(S) === Y(v.stats) && xt(S, s) < xt(v.stats, s))))) &&
          (v = { stats: { ...S }, scores: [...p] });
      };
    U(s) && I(s, C(s));
    const l = g(e);
    if (l.some((S) => !Number.isFinite(S))) throw Error("Invalid balanced objective data.");
    const o = $.map((S) => ({
        a: S,
        gains: Array.from({ length: Math.min(i, n[S] - e[S]) + 1 }, (p, c) =>
          g({ ...e, [S]: e[S] + c }).map((x, T) => x - l[T]),
        ),
      })).filter((S) => S.gains.some((p) => p.some((c) => c !== 0))),
      E = Array.from({ length: o.length + 1 }, () => []);
    E[o.length] = Array.from({ length: i + 1 }, () => l.map(() => 0));
    for (let S = o.length - 1; S >= 0; S--) {
      const p = o[S].gains;
      E[S] = Array.from({ length: i + 1 }, (c, x) =>
        l.map((T, _) => {
          let G = -1 / 0;
          for (let u = 0; u < p.length && u <= x; u++)
            G = Math.max(G, p[u][_] + E[S + 1][x - u][_]);
          return G;
        }),
      );
    }
    const L = { ...e },
      O = (S, p, c) => {
        B++, B % 8192 === 0 && (R == null || R(B));
        const x = ft(
          c.map((y, M) => y + E[S][p][M] + Tt),
          d,
          b,
        );
        if (ut(x, v.scores) < 0) return;
        if (S === o.length) {
          const y = ft(c, d, b);
          y.every(Number.isFinite) &&
            ut(
              y.map((M) => M + Tt),
              v.scores,
            ) >= 0 &&
            I(L, C(L));
          return;
        }
        const { a: T, gains: _ } = o[S],
          G = Math.min(p, _.length - 1),
          u = Math.min(G, Math.max(0, v.stats[T] - e[T])),
          m = Array.from({ length: G + 1 }, (y, M) => M).sort(
            (y, M) => Math.abs(y - u) - Math.abs(M - u) || y - M,
          );
        for (const y of m)
          (L[T] = e[T] + y),
            O(
              S + 1,
              p - y,
              c.map((M, r) => M + _[y][r]),
            );
        L[T] = e[T];
      };
    if ((O(0, i, l), !U(v.stats) || v.scores.some((S) => !Number.isFinite(S))))
      throw Error("Invalid balanced allocation.");
    return { ...v, checked: B, method: "bounded balance search" };
  }
  function xe(t) {
    const {
        minimums: e,
        maximums: n,
        current: s,
        extra: i,
        active: a,
        components: g,
        project: d,
        groups: R,
        signed: b,
        progress: C,
      } = t,
      N = (l) => ft(t.evaluate(l), R, b);
    let v = { stats: { ...e }, scores: N(e) },
      B = 0;
    const U = (l) => {
      const o = N(l),
        E = ut(o, v.scores);
      (E > 0 ||
        (E === 0 && (Y(l) < Y(v.stats) || (Y(l) === Y(v.stats) && xt(l, s) < xt(v.stats, s))))) &&
        (v = { stats: { ...l }, scores: o });
    };
    $.every((l) => s[l] >= e[l] && s[l] <= n[l]) && Y(s) - Y(e) <= i && U(s);
    const I = a.includes("arc") ? Math.min(i, n.arc - e.arc) : 0;
    for (let l = 0; l <= I; l++) {
      const o = { ...e, arc: e.arc + l },
        E = i - l,
        L = g(o),
        O = a
          .filter((c) => c !== "arc")
          .map((c) => ({
            a: c,
            gains: Array.from({ length: Math.min(E, n[c] - e[c]) + 1 }, (x, T) =>
              g({ ...o, [c]: e[c] + T }).map((_, G) => _ - L[G]),
            ),
          })),
        S = Array.from({ length: O.length + 1 }, () => []);
      S[O.length] = Array.from({ length: E + 1 }, () => L.map(() => 0));
      for (let c = O.length - 1; c >= 0; c--) {
        const x = O[c].gains;
        S[c] = Array.from({ length: E + 1 }, (T, _) =>
          L.map((G, u) => {
            let m = -1 / 0;
            for (let y = 0; y < x.length && y <= _; y++)
              m = Math.max(m, x[y][u] + S[c + 1][_ - y][u]);
            return m;
          }),
        );
      }
      const p = (c, x, T) => {
        B++, B % 8192 === 0 && (C == null || C(B));
        const _ = ft(d(T.map((r, f) => r + S[c][x][f] + Tt)), R, b);
        if (ut(_, v.scores) < 0) return;
        if (c === O.length) {
          const r = ft(d(T), R, b);
          ut(
            r.map((f) => f + Tt),
            v.scores,
          ) >= 0 && U(o);
          return;
        }
        const { a: G, gains: u } = O[c],
          m = Math.min(x, u.length - 1),
          y = Math.min(m, Math.max(0, v.stats[G] - e[G])),
          M = Array.from({ length: m + 1 }, (r, f) => f).sort(
            (r, f) => Math.abs(r - y) - Math.abs(f - y) || r - f,
          );
        for (const r of M)
          (o[G] = e[G] + r),
            p(
              c + 1,
              x - r,
              T.map((f, A) => f + u[r][A]),
            );
        o[G] = e[G];
      };
      p(0, E, L);
    }
    return { ...v, checked: B, method: "bounded balance search" };
  }
  function Ce(t) {
    return (
      t.weaponType === pt.GLINTSTONE_STAFF ||
      t.weaponType === pt.SACRED_SEAL ||
      t.weaponType === pt.DUAL_CATALYST
    );
  }
  function ee(t, e) {
    return {
      ar: !Ce(t) && J.some((n) => (t.attack[e][n] ?? 0) > 0),
      spell: !!(t.sorceryTool || t.incantationTool),
      ...(qt(t, e) ? { status: !0 } : {}),
    };
  }
  function ke(t, e) {
    return e === "status" && t.status
      ? "status"
      : e === "arStatus" && t.ar && t.status
      ? "arStatus"
      : e === "status" || e === "arStatus"
      ? t.ar
        ? "ar"
        : t.status
        ? "status"
        : t.spell
        ? "spell"
        : "equal"
      : t.ar && t.spell
      ? e
      : t.ar
      ? "ar"
      : t.spell
      ? "spell"
      : t.status
      ? "status"
      : "equal";
  }
  function Ie(t, e) {
    const n = [...new Set(t.map((a) => a.tier))].sort((a, g) => a - g),
      s = e === "equal" || e === "arStatus",
      i = s
        ? [e]
        : e === "ar"
        ? ["ar", "spell", "status"]
        : e === "spell"
        ? ["spell", "ar", "status"]
        : ["status", "ar", "spell"];
    return n.flatMap((a) =>
      i
        .map((g) => ({
          tier: a,
          channel: g,
          indices: t.flatMap((d, R) => (d.tier === a && (s || d.priority === g) ? [R] : [])),
        }))
        .filter((g) => g.indices.length > 0),
    );
  }
  const ne = 6;
  function Ne(t, e) {
    const n = t.map(({ weapon: a }) => ee(a, Qt(a, e).upgradeLevel)),
      s = n.some((a) => a.ar),
      i = n.some((a) => a.spell);
    return { ar: s, spell: i, ...(n.some((a) => a.status) ? { status: !0 } : {}) };
  }
  function Le(t) {
    const { ar: e, spell: n, status: s } = Ne(t.weapons, t.scenario);
    return zt(t.investment.priority, e, n, !!s);
  }
  class mt extends Error {}
  function Oe(t, e, n) {
    const { weapons: s, scenario: i, investment: a, locked: g, minimumLocks: d } = t;
    if (s.length < 2 || s.length > ne || new Set(s.map((r) => r.id)).size !== s.length)
      throw Error("Choose two to six distinct weapon/affinity variants.");
    if (s.some((r) => !Number.isInteger(r.tier) || r.tier < 1 || r.tier > ne))
      throw Error("Invalid weapon priority tier.");
    const R = a.budget,
      b = i.attributes;
    if (R === null)
      throw new mt("Enable the budget or correct the Rune Level and non-offensive targets first.");
    if (!n && !jt(b, a)) throw Error("Enable the budget and correct the current attributes first.");
    const C = Le(t),
      N = Rt(a),
      v = { ...N },
      B = a.strategy === "efficient",
      U = Vt(a.returns),
      I = { str: 99, dex: 99, int: 99, fai: 99, arc: 99 },
      l = s.map((r) => {
        const f = Qt(r.weapon, i),
          A = (st) =>
            vt({ ...f, attributes: st, investedAttributes: st, skipScalingEfficiency: !0 }),
          j = ee(r.weapon, f.upgradeLevel);
        if (!j.ar && !j.spell && !j.status)
          throw Error(`${r.weapon.name}: no applicable shared-build objective.`);
        const F = ke(j, C),
          it = A({ str: 99, dex: 99, int: 99, fai: 99, arc: 99 }),
          Q = Zt(r.weapon, it, F),
          X = Zt(r.weapon, A(b), F, Q.useStatus ? it : void 0),
          ot = (st) => 100 + Q.score(st),
          tt = (st) => he(st, Q, U),
          q = tt(Q.current);
        return {
          ...r,
          options: f,
          evaluate: A,
          objective: Q,
          display: X,
          performance: ot,
          utility: tt,
          referenceUtility: q,
          referenceMetrics: lt(r.weapon, it),
        };
      });
    for (const r of $) {
      const f = d[r];
      if (f !== void 0) {
        if (!Number.isInteger(f) || f < 0 || f > 99)
          throw Error(`Invalid ${r.toUpperCase()} minimum.`);
        v[r] = Math.max(v[r], f);
      }
      if (g.includes(r)) {
        if (b[r] < v[r]) throw new mt(`${r.toUpperCase()} exact lock conflicts with its minimum.`);
        v[r] = I[r] = b[r];
      }
      for (const A of l) {
        for (
          ;
          v[r] <= I[r] &&
          Ot({ weapon: A.weapon, attributes: v, twoHanding: A.options.twoHanding })[r] <
            (A.weapon.requirements[r] ?? 0);

        )
          v[r]++;
        if (v[r] > I[r])
          throw new mt(
            `${A.weapon.name}: cannot meet ${r.toUpperCase()} requirement with these locks.`,
          );
      }
    }
    const o = R + Y(N) - Y(v);
    if (o < 0) throw new mt("Not enough paid points to satisfy every weapon requirement and lock.");
    const E = Ie(
        l.map((r) => ({ tier: r.tier, priority: r.objective.priority })),
        C,
      ),
      L = E.map((r) => r.indices),
      O = l.map((r) => {
        const f = r.evaluate(v);
        if (f.ineffectiveAttributes.length)
          throw new mt(`Cannot satisfy requirements for ${r.weapon.name}.`);
        return J.filter(
          (A) =>
            (r.objective.useAR && (f.baseAttackPower[A] ?? 0) > 0) ||
            (r.objective.useSpell &&
              ((A === z.MAGIC && r.weapon.sorceryTool) ||
                (A === z.HOLY && r.weapon.incantationTool))),
        );
      }),
      S = l.every(
        (r, f) =>
          !(B && r.objective.useAR && r.objective.useStatus) &&
          O[f].every((A) => {
            var j;
            return !Object.keys(
              ((j = r.weapon.attackElementInfluence) == null ? void 0 : j[A]) ?? {},
            ).length;
          }) &&
          (!r.objective.useStatus || ce(r.weapon, r.options.upgradeLevel, i.includeArcaneBonus)),
      ),
      p = $.filter(
        (r) =>
          I[r] > v[r] &&
          l.some(
            (f, A) =>
              O[A].some((j) => {
                var F;
                return !!((F = f.weapon.attackElementCorrect[j]) != null && F[r]);
              }) ||
              (f.objective.useStatus &&
                le(f.weapon, f.options.upgradeLevel, r, i.includeArcaneBonus)),
          ),
      ),
      c = (r) =>
        l.map((f) => {
          const A = f.evaluate(r);
          if (A.ineffectiveAttributes.length)
            throw Error("Shared allocation failed a weapon requirement.");
          return f.performance(lt(f.weapon, A));
        }),
      x = ft(
        l.map((r) => r.performance(r.display.current)),
        L,
      ),
      T = l.map((r) => lt(r.weapon, r.evaluate(v))),
      G = {
        minimums: v,
        maximums: I,
        current: b,
        extra: o,
        additive: S,
        active: p,
        evaluate: B
          ? (r) =>
              l.map((f, A) => {
                const j = lt(f.weapon, f.evaluate(r));
                return f.objective.useAR && f.objective.useStatus
                  ? Xt(j, T[A], f.referenceMetrics)
                  : Bt(f.objective)
                  ? f.performance(j)
                  : Jt(f.utility(j), f.referenceUtility, Y(r) - Y(N));
              })
          : c,
        groups: L,
        progress: e,
        signed: B && l.some((r) => !Bt(r.objective)),
      },
      u =
        !S &&
        O.every((r, f) =>
          r.every((A) => {
            var j;
            return !Object.keys(
              ((j = l[f].weapon.attackElementInfluence) == null ? void 0 : j[A]) ?? {},
            ).length;
          }),
        ),
      m = l.map((r) => Object.keys(r.referenceMetrics)),
      y = u
        ? xe({
            ...G,
            components: (r) => [
              Y(N) - Y(r),
              ...l.flatMap((f, A) => {
                const j = lt(f.weapon, f.evaluate(r));
                return m[A].map((F) => j[F] ?? 0);
              }),
            ],
            project: (r) => {
              let f = 1;
              return l.map((A, j) => {
                const F = Object.fromEntries(m[j].map((it) => [it, r[f++]]));
                return !B || Bt(A.objective)
                  ? A.performance(F)
                  : A.objective.useAR && A.objective.useStatus
                  ? Xt(F, T[j], A.referenceMetrics)
                  : Jt(A.utility(F), A.referenceUtility, -r[0]);
              });
            },
          })
        : Te(G),
      M = ft(c(y.stats), L);
    if (!jt(y.stats, a) || $.some((r) => y.stats[r] < v[r] || y.stats[r] > I[r]))
      throw Error("Invalid shared allocation; nothing applied.");
    return {
      ...y,
      rankingScores: y.scores,
      minimums: v,
      paidPoints: Y(y.stats) - Y(N),
      budget: R,
      tiers: E.map(({ tier: r, channel: f }, A) => ({
        tier: r,
        channel: f,
        score: M[2 * A],
        balance: M[2 * A + 1],
        gain: (100 * (M[2 * A + 1] - x[2 * A + 1])) / Math.max(1, x[2 * A + 1]),
      })),
      weapons: l.map((r) => {
        const f = lt(r.weapon, r.evaluate(y.stats));
        return {
          id: r.id,
          name: r.weapon.name,
          tier: r.tier,
          upgrade: r.options.upgradeLevel,
          priority: r.objective.priority,
          current: r.display.current,
          optimal: f,
          nativeCurrent: lt(r.weapon, r.evaluate(b), !1),
          nativeOptimal: lt(r.weapon, r.evaluate(y.stats), !1),
          gain: r.display.score(f),
          currentPerformance: r.performance(r.display.current),
          performance: r.performance(f),
        };
      }),
    };
  }
  const Ct = (t) => t.rankingScores;
  function Pe(t, e = () => {}) {
    var a;
    if (!t.investment.levelBudget && !jt(t.scenario.attributes, t.investment))
      throw Error("Enable the budget and correct the current allocation first.");
    const n = [];
    let s = 0;
    for (const g of Gt) {
      const d = { id: g.id, label: g.label, best: !1 },
        R = (b) => e({ completed: n.length, total: Gt.length, label: g.label, checked: s + b });
      R(0);
      try {
        const b = ye({ ...t.investment, startingClass: g.id });
        (d.result = Oe({ ...t, investment: b }, R, !0)), (s += d.result.checked);
      } catch (b) {
        if (!(b instanceof mt)) throw b;
        d.reason = b.message;
      }
      n.push(d);
    }
    n.sort((g, d) =>
      g.result && d.result
        ? ut(Ct(d.result), Ct(g.result)) || g.label.localeCompare(d.label)
        : g.result
        ? -1
        : d.result
        ? 1
        : g.label.localeCompare(d.label),
    );
    const i = (a = n[0]) == null ? void 0 : a.result;
    for (const g of n) g.best = !!i && !!g.result && ut(Ct(g.result), Ct(i)) === 0;
    return n;
  }
  const kt = self;
  kt.onmessage = ({ data: t }) => {
    try {
      const e = Pe(t, (n) => kt.postMessage({ kind: "progress", progress: n }));
      kt.postMessage({ kind: "result", rows: e });
    } catch (e) {
      kt.postMessage({ kind: "error", message: e instanceof Error ? e.message : String(e) });
    }
  };
})();
