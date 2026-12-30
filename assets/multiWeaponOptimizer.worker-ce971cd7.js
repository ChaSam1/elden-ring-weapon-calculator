(function () {
  "use strict";
  const q = ["str", "dex", "int", "fai", "arc"],
    bt = { str: 8, dex: 10, int: 7, fai: 6, arc: 6 };
  function xt(t, e = bt) {
    const n = { ...e };
    for (const r of q) n[r] += (t == null ? void 0 : t[r]) ?? 0;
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
    kt = [z.POISON, z.SCARLET_ROT, z.BLEED, z.FROST, z.SLEEP, z.MADNESS, z.DEATH_BLIGHT];
  [...J, ...kt];
  const at = 1e-8,
    nt = 99,
    pt = 5,
    Qt = 1,
    Pt = 1,
    Gt = 2;
  function _t(t) {
    return t <= at
      ? "capped"
      : t + at >= Gt
      ? "efficient"
      : t + at >= Pt
      ? "diminishing"
      : "severe";
  }
  const Zt = (t) => Math.floor(t + 1e-9),
    te = {
      efficient: "Efficient scaling",
      diminishing: "Diminishing returns",
      severe: "Severe diminishing returns",
      capped: "Hard capped",
    };
  function ee(t, e) {
    const { values: n, displayed: r, min: o } = t;
    if (e < o || e > nt || !Number.isFinite(n[e])) return;
    let a = o;
    for (let i = o; i < nt; i++) n[i + 1] - n[i] > at && (a = i + 1);
    let T = a;
    const m = Math.min(pt, nt - o);
    if (m > 0) {
      let i = o - 1;
      for (let y = o; y + m <= nt; y++) n[y + m] - n[y] + at >= Qt * m && (i = y);
      i < nt - m && (T = Math.min(a, Math.max(o, i + 1)));
    }
    const R = [];
    for (let i = o; i < a; i++) {
      const y = Math.min(a, i + pt),
        L = Math.max(0, (n[y] - n[i]) / (y - i));
      R[i] = L + at >= Gt ? 0 : L + at >= Pt ? 1 : 2;
    }
    const M = [],
      k = [],
      N = [];
    for (let i = o; i < a; i++) {
      let y = R[i];
      for (let O = i + 1; O < Math.min(a, i + pt); O++) y = Math.min(y, R[O]);
      M[i] = y;
      const L = M[i - 1] ?? 0;
      y >= 1 && L < 1 && k.push(i), y >= 2 && L < 2 && N.push(i);
    }
    const g = Math.min(a, e + pt),
      G = g > e ? (n[g] - n[e]) / (g - e) : 0,
      $ = e >= a ? "capped" : G <= at ? "severe" : _t(G);
    let I = n[e],
      l = r[e];
    for (let i = e + 1; i <= nt; i++) (I = Math.max(I, n[i])), (l = Math.max(l, r[i]));
    return {
      stage: $,
      next: e === nt ? 0 : n[e + 1] - n[e],
      remaining: Math.max(0, I - n[e]),
      soft: k,
      severe: N,
      hard: a,
      practical: T,
      displayedNext: e === nt ? 0 : r[e + 1] - r[e],
      displayedRemaining: Math.max(0, l - r[e]),
    };
  }
  function jt(t, e, n) {
    const r = Math.min(nt, e + Math.max(0, Math.trunc(n)));
    let o = 0,
      a = 0;
    for (let T = e + 1; T <= r; T++) {
      const m = t[T] - t[e];
      Number.isFinite(m) && ((a = Math.max(a, m)), T - e <= pt && (o = Math.max(o, m / (T - e))));
    }
    return { rate: o, potential: a, end: r };
  }
  function Bt(t, e, n = t) {
    return t <= at || e <= at ? "capped" : _t(n);
  }
  function Dt(t) {
    const {
        weapon: e,
        attributes: n,
        upgradeLevel: r,
        ineffectiveAttackPowerTypes: o,
        requirementStrength: a,
        effectiveStrength: T,
        evaluate: m,
        metric: R = "ar",
        remainingAttributePoints: M,
      } = t,
      k = R === "spell",
      N = k ? "spell scaling" : "AR",
      g = new Map(),
      G = new Map(),
      $ = new Map();
    function I(d, c) {
      const x = d + ":" + c;
      let E = $.get(x);
      return E || ((E = m({ ...n, [d]: c })), $.set(x, E)), E;
    }
    function l(d, c) {
      var ot, tt;
      const x = d + ":" + c;
      if (g.has(x)) return g.get(x);
      if ((g.set(x, void 0), o.includes(d))) return;
      const E = k ? 100 : e.attack[r][d] ?? 0,
        j = (ot = e.attackElementCorrect[d]) == null ? void 0 : ot[c],
        _ = e.attributeScaling[r][c] ?? 0,
        u = e.attributeScaling[0][c] ?? 0,
        p = j === !0 ? _ : j && u ? (j * _) / u : 0;
      if (!E || !p || !Number.isFinite(p)) return;
      const S = e.requirements[c] ?? 0;
      let A = Math.max(1, bt[c]);
      for (; A < nt && (c === "str" ? a(A) : A) < S; ) A++;
      const s = e.calcCorrectGraphs[d];
      if (!s) return;
      const f = [],
        b =
          Object.keys(((tt = e.attackElementInfluence) == null ? void 0 : tt[d]) ?? {}).length > 0;
      for (let U = A; U <= nt; U++)
        if (
          ((f[U] = b ? I(c, U)[d] ?? 0 : E * p * s[c === "str" ? T(U) : U]), !Number.isFinite(f[U]))
        )
          return;
      if (!b && s.every((U) => Math.abs(U - s[1]) <= at)) return;
      const B = n[c];
      if (!Number.isFinite(f[B])) return;
      const w = I(c, B)[d];
      if (w === void 0 || !Number.isFinite(w)) return;
      const it = w - (k ? 0 : E) - f[B],
        Q = [];
      for (let U = A; U <= nt; U++) Q[U] = Zt(f[U] + it);
      const X = { values: f, displayed: Q, min: A };
      return g.set(x, X), X;
    }
    const i = new Map();
    function y(d) {
      if (i.has(d)) return i.get(d);
      i.set(d, void 0);
      const c = J.map((u) => l(u, d)).filter((u) => u !== void 0);
      if (!c.length) return;
      const x = Math.max(...c.map((u) => u.min)),
        E = [];
      for (let u = x; u <= nt; u++) E[u] = c.reduce((p, S) => p + S.values[u], 0);
      const j = [];
      for (let u = x; u <= nt; u++) j[u] = c.reduce((p, S) => p + S.displayed[u], 0);
      const _ = { values: E, displayed: j, min: x };
      return i.set(d, _), _;
    }
    function L(d, c) {
      const x = (j) => (j >= 0 ? "+" : "") + j.toFixed(2),
        E = te[c.stage];
      return (
        d.toUpperCase() +
        " " +
        n[d] +
        ": " +
        E +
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
    function v(d) {
      const c = k ? String(d) : "total AR",
        x = O.get(c);
      if (x) return x;
      const E = new Map();
      let j = 0;
      if (M !== void 0 && M > 0)
        for (const u of q) {
          const p = k && d !== void 0 ? l(d, u) : y(u);
          if (!p) continue;
          const S = jt(p.values, n[u], M).rate;
          E.set(u, S), (j = Math.max(j, S));
        }
      const _ = { rates: E, bestRate: j };
      return O.set(c, _), _;
    }
    return (d, c) => {
      const x = String(d) + ":" + String(c);
      if (G.has(x)) return G.get(x);
      if (
        (G.set(x, void 0),
        (k && (d === void 0 || !(e.sorceryTool || e.incantationTool))) ||
          (d !== void 0 && (!J.includes(d) || o.includes(d))) ||
          (d === void 0 && o.some((A) => J.includes(A))))
      )
        return;
      const E = [],
        { rates: j, bestRate: _ } = v(d);
      for (const A of c ? [c] : q) {
        const s = d === void 0 ? y(A) : l(d, A);
        if (!s) continue;
        const f = ee(s, n[A]);
        if (f)
          if (M === void 0) E.push({ attribute: A, analysis: f });
          else {
            const b = jt(s.values, n[A], M),
              B = b.rate > at ? j.get(A) ?? b.rate : 0;
            E.push({ attribute: A, analysis: f, budget: b, rankRate: B });
          }
      }
      if (!E.length) return;
      M !== void 0
        ? E.sort((A, s) => (s.rankRate ?? 0) - (A.rankRate ?? 0))
        : E.sort(
            (A, s) =>
              +(A.analysis.stage === "capped") - +(s.analysis.stage === "capped") ||
              s.analysis.next - A.analysis.next ||
              s.analysis.remaining - A.analysis.remaining,
          );
      const u = E[0];
      let p;
      const S = {
        stage: M === void 0 ? u.analysis.stage : Bt(u.rankRate ?? 0, _),
        get title() {
          return (
            p ??
            (p =
              (c && !k
                ? "Total weapon AR"
                : (k ? "This spell scaling type" : "This damage type") +
                  (E.length > 1
                    ? (M === void 0
                        ? " — colour follows best uncapped stat (if any): "
                        : " — best affordable contributing stat (if any): ") +
                      u.attribute.toUpperCase()
                    : "")) +
              (M === void 0
                ? ""
                : `

Budget mode — ` +
                  M +
                  ` point(s) available.
` +
                  (M === 0
                    ? "No affordable investment. Grey is budget exhaustion, not necessarily a hard cap."
                    : "Colour uses numerical gain per point: green ≥2, yellow ≥1 and below 2, orange above 0 and below 1. Grey = no positive short-window gain.") +
                  `
` +
                  E.map((A) => {
                    var s, f, b;
                    return (
                      A.attribute.toUpperCase() +
                      ": affordable average " +
                      (((s = A.budget) == null ? void 0 : s.rate) ?? 0).toFixed(2) +
                      " " +
                      N +
                      "/point; ranking rate " +
                      (A.rankRate ?? 0).toFixed(2) +
                      " " +
                      (k ? "spell scaling" : "total AR") +
                      "/point; single-stat affordable gain up to +" +
                      (((f = A.budget) == null ? void 0 : f.potential) ?? 0).toFixed(2) +
                      " (through effective " +
                      ((b = A.budget) == null ? void 0 : b.end) +
                      ")."
                    );
                  }).join(`
`) +
                  `
Each estimate spends the same shared pool separately; do not add them together. Not a globally optimal allocation. Unrestricted cap reference below:`) +
              `

` +
              E.map((A) => L(A.attribute, A.analysis)).join(`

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
      return G.set(x, S), S;
    };
  }
  const mt = [
    [z.POISON, "poison", "Poison"],
    [z.SCARLET_ROT, "rot", "Scarlet rot"],
    [z.BLEED, "bleed", "Blood loss"],
    [z.FROST, "frost", "Frost"],
    [z.SLEEP, "sleep", "Sleep"],
    [z.MADNESS, "madness", "Madness"],
    [z.DEATH_BLIGHT, "deathBlight", "Death blight"],
  ];
  function St(t, e) {
    return kt.filter((n) => {
      var r;
      return (((r = t.attack[e]) == null ? void 0 : r[n]) ?? 0) > 0;
    });
  }
  function Ft(t, e) {
    return St(t, e).length > 0;
  }
  function ne(t, e, n = !0) {
    var o, a, T;
    const r = {};
    for (const [m, R] of mt)
      (((o = t.attack[e.upgradeLevel]) == null ? void 0 : o[m]) ?? 0) > 0 &&
        (r[R] = n
          ? ((a = e.effectiveStatusBuildup) == null ? void 0 : a[m]) ?? e.attackPower[m] ?? 0
          : ((T = e.nativeStatusBuildup) == null ? void 0 : T[m]) ?? e.attackPower[m] ?? 0);
    return r;
  }
  function se(t, e, n) {
    return (
      !n ||
      !t.statusAdditionalCalcCorrectGraph ||
      St(t, e).every((r) =>
        Object.entries(t.attackElementCorrect[r] ?? {}).every(
          ([o, a]) => o === "arc" || !a || !t.attributeScaling[e][o],
        ),
      )
    );
  }
  function re(t, e, n, r) {
    return St(t, e).some((o) => {
      var a;
      return (
        !!((a = t.attackElementCorrect[o]) != null && a[n]) ||
        (n === "arc" && r && !!t.statusAdditionalCalcCorrectGraph)
      );
    });
  }
  const ae = {
    equal: "Equal priority",
    ar: "AR priority",
    spell: "Spell scaling priority",
    status: "Status buildup",
    arStatus: "Status buildup",
  };
  function wt(t, e, n, r = !1) {
    return t === "arStatus"
      ? e && r
        ? t
        : r
        ? "status"
        : e
        ? "ar"
        : "equal"
      : (t === "status" && !r) || (t === "ar" && !e) || (t === "spell" && !n)
      ? "equal"
      : t;
  }
  function Wt(t, e) {
    const n = Ft(t, e.upgradeLevel);
    return {
      ar: J.some((r) => (e.baseAttackPower[r] ?? 0) > 0),
      spell: !!(t.sorceryTool || t.incantationTool),
      ...(n ? { status: !0 } : {}),
    };
  }
  function Ht(t, e, n, r) {
    let o = wt(t, e, n, r);
    return (
      !e && !n && r && (o = "status"),
      {
        priority: o,
        useAR: e && (o === "arStatus" || o === "ar" || o === "equal"),
        useSpell: n && (o === "spell" || o === "equal"),
        useStatus: r && (o === "status" || o === "arStatus"),
      }
    );
  }
  const st = 1e-8,
    ie = 5,
    oe = 5,
    At = (t) => q.reduce((e, n) => e + t[n], 0),
    ht = (t) => J.reduce((e, n) => e + (t.attackPower[n] ?? 0), 0),
    Mt = (t) => q.map((e) => t[e]).join(":");
  function ce(t) {
    const {
        weapon: e,
        invested: n,
        runeBonuses: r,
        startingMinimums: o,
        current: a,
        remaining: T,
        overBudget: m,
        evaluate: R,
      } = t,
      { ar: M, spell: k, status: N } = Wt(e, a),
      { priority: g, useAR: G, useSpell: $, useStatus: I } = Ht(t.priority, M, k, !!N),
      l = I ? St(e, a.upgradeLevel) : [],
      i = [...(e.sorceryTool ? [z.MAGIC] : []), ...(e.incantationTool ? [z.HOLY] : [])],
      y = ht(a),
      L = (h) => h.reduce((C, F) => C + F, 0) / Math.max(1, h.length);
    function O(h) {
      const C = [];
      return (
        G && C.push(ht(h)),
        $ && C.push(L(i.map((F) => h.spellScaling[F] ?? 0))),
        I &&
          C.push(
            L(
              l.map((F) => {
                var P;
                return (
                  ((P = h.effectiveStatusBuildup) == null ? void 0 : P[F]) ?? h.attackPower[F] ?? 0
                );
              }),
            ) / 0.5,
          ),
        G && I ? C.reduce((F, P) => F + P, 0) : L(C)
      );
    }
    const v = O(a);
    function d(h) {
      return O(h) - v;
    }
    function c(h, C) {
      return Math.max(0, O(h) - O(C));
    }
    const x = At(n) + Math.max(0, T),
      E = xt(r, o),
      j = q.some((h) => n[h] < E[h]),
      _ = { stats: n, result: a, score: 0, depth: 0, rate: 0 },
      u = new Map(),
      p = new Map([[Mt(n), a]]);
    function S(h) {
      const C = Mt(h);
      let F = p.get(C);
      return F || ((F = R(h)), p.set(C, F)), F;
    }
    const A = new Map(),
      s = new Map();
    let f,
      b,
      B = 0;
    const w = (h, C) =>
      !C || h.rate > C.rate + st || (Math.abs(h.rate - C.rate) <= st && h.score > C.score + st);
    function it(h) {
      if (h.score <= st || h.result.ineffectiveAttributes.length) return;
      w(h, b) && (b = h), (B = Math.max(B, h.rate));
      const C = q.filter((D) => h.stats[D] > n[D]),
        F = new Map(),
        P = new Map();
      for (const D of C) {
        const W = C.length === 1 ? a : S({ ...h.stats, [D]: n[D] }),
          H = C.length === 1 ? h.rate : (h.score - d(W)) / (h.stats[D] - n[D]),
          K = Math.max(0, Math.min(h.rate, H)),
          Z = Math.min(
            c(h.result, a) / h.depth,
            c(h.result, W) / (C.length === 1 ? h.depth : h.stats[D] - n[D]),
          );
        F.set(D, K), P.set(D, Z);
        const V = u.get(D);
        K > st &&
          (!V || K > V.rate + st || (Math.abs(K - V.rate) <= st && w(h, V.candidate))) &&
          u.set(D, { candidate: h, rate: K, absoluteRate: Z });
      }
      for (const D of J) {
        const W = Math.max(
          0,
          ...C.filter((et) => {
            var lt;
            return !!((lt = e.attackElementCorrect[D]) != null && lt[et]);
          }).map((et) => F.get(et) ?? 0),
        );
        if (W <= st) continue;
        const H = Math.max(
            0,
            ...C.filter((et) => {
              var lt;
              return !!((lt = e.attackElementCorrect[D]) != null && lt[et]);
            }).map((et) => P.get(et) ?? 0),
          ),
          K = (et, lt) => {
            const Rt = et.get(D),
              Re = Math.min(H, lt / h.depth);
            (!Rt || W > Rt.rate + st || (Math.abs(W - Rt.rate) <= st && w(h, Rt.candidate))) &&
              et.set(D, { candidate: h, rate: W, absoluteRate: Re });
          },
          Z = (h.result.attackPower[D] ?? 0) - (a.attackPower[D] ?? 0),
          V = (h.result.spellScaling[D] ?? 0) - (a.spellScaling[D] ?? 0);
        Z > st && K(A, Z), k && V > st && K(s, V);
      }
      ht(h.result) > y + st && w(h, f) && (f = h);
    }
    let Q = !1;
    function X() {
      if (Q || ((Q = !0), m || j || (!M && !k && !N))) return;
      const h = q.filter(
        (P) =>
          (e.requirements[P] ?? 0) > 0 ||
          J.some((D) => {
            var W;
            return (
              ((M && (a.baseAttackPower[D] ?? 0) > 0) || k) &&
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
      let C = [_];
      const F = new Set([Mt(n)]);
      for (let P = 1; P <= ie && C.length; P++) {
        const D = [],
          W = (H) => {
            const K = Mt(H);
            if (F.has(K)) return;
            F.add(K);
            const Z = S(H);
            if (Z.ineffectiveAttributes.some((lt) => !a.ineffectiveAttributes.includes(lt))) return;
            const V = d(Z);
            if (!Number.isFinite(V)) return;
            const et = { stats: H, result: Z, score: V, depth: P, rate: V / P };
            it(et), D.push(et);
          };
        for (const H of C)
          for (const K of h) {
            if (H.stats[K] < n[K] || H.stats[K] >= 99) continue;
            const Z = { ...H.stats, [K]: H.stats[K] + 1 };
            At(Z) <= x && W(Z);
            for (const V of q)
              V !== K && H.stats[V] <= n[V] && H.stats[V] > E[V] && W({ ...Z, [V]: Z[V] - 1 });
          }
        D.sort(
          (H, K) =>
            H.result.ineffectiveAttributes.length - K.result.ineffectiveAttributes.length ||
            K.score - H.score,
        ),
          (C = D.slice(0, oe));
      }
      p.clear();
    }
    const ot = I
        ? ae[g]
        : G && $
        ? "Equal priority (average AR and casting gains)"
        : G
        ? "AR priority"
        : $
        ? "Spell scaling priority"
        : "No applicable objective",
      tt = (h) => (h >= 0 ? "+" : "") + h.toFixed(2),
      U = (h) => {
        const C = q
            .filter((P) => h.stats[P] !== n[P])
            .map((P) => `${P.toUpperCase()} ${n[P]} → ${h.stats[P]}`)
            .join(", "),
          F = i
            .map(
              (P) =>
                `${P === z.MAGIC ? "Sorcery" : "Incantation"}: ${tt(
                  (h.result.spellScaling[P] ?? 0) - (a.spellScaling[P] ?? 0),
                )}`,
            )
            .join("; ");
        return `${C}
AR: ${tt(ht(h.result) - y)}${F ? " · " + F : ""}${l
          .map((P) => {
            var D, W, H;
            return (
              " · " +
              (((D = mt.find(([K]) => K === P)) == null ? void 0 : D[2]) ?? P) +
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
          At(h.stats) - At(n)
        } new point(s).`;
      },
      rt = new Map();
    return (h, C, F) => {
      if (
        (h === "spell" && (!k || C === void 0 || !J.includes(C))) ||
        (h === "ar" && C !== void 0 && (!J.includes(C) || !(a.baseAttackPower[C] ?? 0))) ||
        (h === "ar" && C === void 0 && F === void 0 && !M) ||
        (F &&
          !e.attributeScaling[a.upgradeLevel][F] &&
          !(I && F === "arc" && e.statusAdditionalCalcCorrectGraph)) ||
        (C !== void 0 && a.ineffectiveAttackPowerTypes.includes(C)) ||
        (h === "ar" &&
          !F &&
          C === void 0 &&
          a.ineffectiveAttackPowerTypes.some((et) => J.includes(et)))
      )
        return;
      X();
      const P = `${h}:${C}:${F}`,
        D = rt.get(P);
      if (D) return D;
      const W = F ? u.get(F) : C !== void 0 ? (h === "spell" ? s : A).get(C) : void 0,
        H = F || C !== void 0 ? (W == null ? void 0 : W.candidate) : I ? b : f,
        K =
          (W == null ? void 0 : W.absoluteRate) ??
          (H ? (I ? c(H.result, a) : Math.min(c(H.result, a), ht(H.result) - y)) / H.depth : 0);
      let Z;
      const V = {
        stage: Bt((W == null ? void 0 : W.rate) ?? (H == null ? void 0 : H.rate) ?? 0, B, K),
        get title() {
          return Z !== void 0
            ? Z
            : (Z =
                `${ot} — joint investment guidance
${T} point(s) available. ${
                  j
                    ? o
                      ? "Entered stats below class/rune-adjusted minimum; correct them before searching."
                      : "Entered stats below rune-adjusted minimum; correct them before searching."
                    : m
                    ? "Current allocation exceeds budget; reduce invested stats first."
                    : "Both spending and transfers are checked together."
                }
` +
                (H
                  ? `Best found improving plan for this cell:
${U(H)}`
                  : "No improving plan for this cell found within the search. Grey is not necessarily a hard cap.") +
                (b
                  ? `

Best overall plan found:
${U(b)}`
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
      return rt.set(P, V), V;
    };
  }
  const dt = {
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
  function Ct({ twoHanding: t = !1, weapon: e, attributes: n }) {
    let r = t;
    return (
      e.paired && (r = !1),
      (e.weaponType === dt.LIGHT_BOW ||
        e.weaponType === dt.BOW ||
        e.weaponType === dt.GREATBOW ||
        e.weaponType === dt.BALLISTA) &&
        (r = !0),
      r ? { ...n, str: Math.floor(n.str * 1.5) } : n
    );
  }
  function gt({
    weapon: t,
    attributes: e,
    investedAttributes: n = e,
    remainingAttributePoints: r,
    investmentPriority: o,
    runeBonuses: a,
    startingMinimums: T,
    investmentOverBudget: m,
    twoHanding: R,
    upgradeLevel: M,
    disableTwoHandingAttackPowerBonus: k,
    includeArcaneBonus: N,
    ineffectiveAttributePenalty: g = 0.4,
    skipScalingEfficiency: G = !1,
    traceContributions: $ = !1,
  }) {
    var u;
    const I = Ct({ twoHanding: R, weapon: t, attributes: e }),
      l = Object.entries(t.requirements)
        .filter(([p, S]) => I[p] < S)
        .map(([p]) => p),
      i = $ ? {} : void 0,
      y = [],
      L = {},
      O = {},
      v = {},
      d = {},
      c = {},
      x = {},
      E = {},
      j = t.stability ? t.stability[M] : 0;
    for (const p of [...J, ...kt]) {
      const S = J.includes(p);
      E[p] = t.guardCutRate[M][p];
      const A = t.attack[M][p] ?? 0,
        s = t.attackElementCorrect[p] ?? {},
        f = ((u = t.attackElementInfluence) == null ? void 0 : u[p]) ?? {},
        b = S && Object.keys(f).length > 0;
      let B = 0,
        w = 1;
      const it = S && l.some((Q) => s[Q]);
      if ((it && b && y.push(p), it && !b)) (w = 1 - g), y.push(p);
      else {
        const Q = !k && S ? I : e;
        for (const X of q) {
          const ot = w,
            tt = s[X];
          if (tt) {
            let U;
            if (
              (tt === !0
                ? (U = t.attributeScaling[M][X] ?? 0)
                : (U = (tt * (t.attributeScaling[M][X] ?? 0)) / (t.attributeScaling[0][X] ?? 0)),
              b)
            ) {
              const rt = f[X] ?? 1,
                h = U ? t.calcCorrectGraphs[p][Q[X]] * U : 0,
                C = l.includes(X) ? (1 - g) * rt - 1 : rt - 1 + h * rt;
              (w += C), (B = Math.min(B, C));
            } else U && (w += t.calcCorrectGraphs[p][Q[X]] * U);
          }
          if (i && S) {
            const U = i[p] ?? (i[p] = {});
            U[X] = (w - ot) * A;
          }
        }
      }
      if ((b && (w = Math.max(w, 1 + B)), A && ((L[p] = A), (O[p] = A * w), !S))) {
        const Q =
            N && t.statusAdditionalCalcCorrectGraph
              ? 100 * t.statusAdditionalCalcCorrectGraph[I.arc]
              : 1,
          X = O[p];
        v[p] = X;
        const ot = X * Q;
        (d[p] = ot), (O[p] = ot);
      }
      S && (t.sorceryTool || t.incantationTool) && (x[p] = 100 * w), (c[p] = (w - 1) * 100);
    }
    const _ = {
      ...(r === void 0 ? {} : { remainingAttributePoints: r }),
      attributeARContributions: i,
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
      upgradeLevel: M,
      baseAttackPower: L,
      scalingPercent: c,
      attackPower: O,
      nativeStatusBuildup: v,
      effectiveStatusBuildup: d,
      guardCutRate: E,
      stability: j,
      spellScaling: x,
      ineffectiveAttributes: l,
      ineffectiveAttackPowerTypes: y,
    };
    return G
      ? _
      : le(
          {
            weapon: t,
            attributes: e,
            investedAttributes: n,
            remainingAttributePoints: r,
            investmentPriority: o,
            runeBonuses: a,
            startingMinimums: T,
            investmentOverBudget: m,
            twoHanding: R,
            upgradeLevel: M,
            disableTwoHandingAttackPowerBonus: k,
            includeArcaneBonus: N,
            ineffectiveAttributePenalty: g,
          },
          _,
        );
  }
  function le(
    {
      weapon: t,
      attributes: e,
      remainingAttributePoints: n,
      investmentPriority: r = "equal",
      runeBonuses: o,
      startingMinimums: a,
      investmentOverBudget: T,
      twoHanding: m,
      upgradeLevel: R,
      disableTwoHandingAttackPowerBonus: M,
      includeArcaneBonus: k,
      ineffectiveAttributePenalty: N = 0.4,
    },
    g,
  ) {
    const { attackPower: G, ineffectiveAttributes: $ } = g;
    let I, l;
    const i = (u) => Ct({ weapon: t, twoHanding: m, attributes: { ...e, str: u } }).str,
      y = (u) => (M ? u : i(u)),
      L = (u) =>
        gt({
          weapon: t,
          attributes: u,
          twoHanding: m,
          upgradeLevel: R,
          disableTwoHandingAttackPowerBonus: M,
          includeArcaneBonus: k,
          ineffectiveAttributePenalty: N,
          skipScalingEfficiency: !0,
        }),
      O = !!o && q.some((u) => o[u] > 0),
      v = xt(o, a),
      d = (u) =>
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
                  q
                    .filter((p) => !!a || ((o == null ? void 0 : o[p]) ?? 0) > 0)
                    .map((p) => `${p.toUpperCase()} minimum ${v[p]} (entered ${e[p]})`)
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
      (c = ce({
        weapon: t,
        invested: e,
        remaining: n ?? 0,
        priority: r,
        runeBonuses: o,
        startingMinimums: a,
        overBudget: T,
        current: g,
        evaluate: L,
      }));
    let E;
    const j = () =>
        E ??
        (E = Dt({
          weapon: t,
          attributes: e,
          upgradeLevel: R,
          ineffectiveAttackPowerTypes: g.ineffectiveAttackPowerTypes,
          requirementStrength: i,
          effectiveStrength: y,
          evaluate: (u) => L(u).attackPower,
        })),
      _ = (u, p) => {
        if (!u) return;
        let S;
        return {
          stage: u.stage,
          get title() {
            if (S === void 0) {
              const A = p();
              S =
                u.title +
                (A
                  ? `

Unrestricted cap reference:
` + A.title
                  : "");
            }
            return S;
          },
        };
      };
    return {
      ...g,
      evaluateWeaponScenario: (u, p = R, S = !1) =>
        gt({
          weapon: t,
          attributes: { ...e, ...u },
          twoHanding: m,
          upgradeLevel: Math.max(0, Math.min(t.attack.length - 1, Math.trunc(p))),
          disableTwoHandingAttackPowerBonus: M,
          includeArcaneBonus: k,
          ineffectiveAttributePenalty: N,
          skipScalingEfficiency: !0,
          traceContributions: S,
        }),
      getNextPointARGain: (u) => {
        if ((I ?? (I = new Map()), I.has(u))) return I.get(u);
        const p = e[u];
        let S;
        if (Number.isInteger(p) && p >= 1 && p <= 99) {
          const A = J.reduce((s, f) => s + (G[f] ?? 0), 0);
          if (Number.isFinite(A))
            if (p === 99)
              S = { gain: 0, displayedGain: 0, level: p, atLimit: !0, requirementMet: !1 };
            else {
              const s = gt({
                  weapon: t,
                  attributes: { ...e, [u]: p + 1 },
                  twoHanding: m,
                  upgradeLevel: R,
                  disableTwoHandingAttackPowerBonus: M,
                  includeArcaneBonus: k,
                  ineffectiveAttributePenalty: N,
                  skipScalingEfficiency: !0,
                }),
                f = J.reduce((b, B) => b + (s.attackPower[B] ?? 0), 0);
              if (Number.isFinite(f)) {
                const b = f - A;
                S = {
                  gain: Math.abs(b) < 1e-8 ? 0 : b,
                  displayedGain: Math.floor(f + 1e-9) - Math.floor(A + 1e-9),
                  level: p,
                  atLimit: !1,
                  requirementMet: $.includes(u) && !s.ineffectiveAttributes.includes(u),
                };
              }
            }
        }
        return I.set(u, S), S;
      },
      ...(t.sorceryTool || t.incantationTool
        ? {
            getSpellScalingEfficiency: (u) => (
              l ??
                (l = Dt({
                  weapon: t,
                  attributes: e,
                  upgradeLevel: R,
                  ineffectiveAttackPowerTypes: g.ineffectiveAttackPowerTypes,
                  requirementStrength: i,
                  effectiveStrength: y,
                  metric: "spell",
                  evaluate: (p) =>
                    gt({
                      weapon: t,
                      attributes: p,
                      twoHanding: m,
                      upgradeLevel: R,
                      disableTwoHandingAttackPowerBonus: M,
                      includeArcaneBonus: k,
                      ineffectiveAttributePenalty: N,
                      skipScalingEfficiency: !0,
                    }).spellScaling,
                })),
              d(n === void 0 ? l(u) : _(x()("spell", u), () => (l == null ? void 0 : l(u))))
            ),
          }
        : {}),
      getScalingEfficiency: (u, p) =>
        d(n === void 0 ? j()(u, p) : _(x()("ar", u, p), () => j()(u, p))),
    };
  }
  const It = { ar: 1, spell: 1, status: 0.1 };
  function ue(t) {
    const e = t && typeof t == "object" ? t : {},
      n = (r, o) =>
        typeof r == "number" && Number.isFinite(r)
          ? Math.max(0.05, Math.min(10, Math.round(r * 20) / 20))
          : o;
    return { ar: n(e.ar, It.ar), spell: n(e.spell, It.spell), status: n(e.status, It.status) };
  }
  function Nt(t) {
    return t.useStatus && !t.useAR && !t.useSpell;
  }
  function fe(t, e, n) {
    const r = (a) => a.reduce((T, m) => T + m, 0) / Math.max(1, a.length),
      o = [];
    return (
      e.useAR && o.push(t.ar / n.ar),
      e.useSpell &&
        o.push(r([t.sorcery, t.incantation].filter((a) => a !== void 0).map((a) => a / n.spell))),
      e.useStatus &&
        o.push(
          r(
            mt
              .map(([, a]) => t[a])
              .filter((a) => a !== void 0)
              .map((a) => a / n.status),
          ),
        ),
      e.useAR && e.useStatus ? o.reduce((a, T) => a + T, 0) : r(o)
    );
  }
  function $t(t, e, n) {
    const r = (m) => {
        const R = (n[m] ?? 0) - (e[m] ?? 0);
        return R > 1e-9 ? (100 * ((t[m] ?? 0) - (e[m] ?? 0))) / R : void 0;
      },
      o = r("ar"),
      a = mt.map(([, m]) => r(m)).filter((m) => m !== void 0),
      T = a.length ? a.reduce((m, R) => m + R, 0) / a.length : void 0;
    return o === void 0 ? T ?? 0 : T === void 0 ? o : Math.min(o, T) + (0.001 * (o + T)) / 2;
  }
  function Ut(t, e, n) {
    return (100 * (t - n)) / Math.max(1, e);
  }
  const de = [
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
  function pe(t) {
    return de.find((e) => e.id === t);
  }
  function me(t) {
    var e;
    return ((e = pe(t)) == null ? void 0 : e.attributes) ?? bt;
  }
  q.reduce((t, e) => t + 99 - bt[e], 0);
  function Lt(t) {
    return xt(
      t != null && t.graftedRunesEnabled ? t.graftedRunes : void 0,
      me(t == null ? void 0 : t.startingClass),
    );
  }
  function he(t, e) {
    const n = Lt(e);
    return q.reduce((r, o) => r + Math.max(0, t[o] - n[o]), 0);
  }
  function qt(t, e) {
    const n = Lt(e);
    return (
      e.budget !== null &&
      q.every((r) => Number.isInteger(t[r]) && t[r] >= n[r] && t[r] <= 99) &&
      he(t, e) <= e.budget
    );
  }
  function zt(t, e) {
    const {
      attributes: n,
      investedAttributes: r,
      remainingAttributePoints: o,
      investmentPriority: a,
      runeBonuses: T,
      startingMinimums: m,
      investmentOverBudget: R,
      twoHanding: M,
      regularUpgradeLevel: k,
      specialUpgradeLevel: N,
      maxSpecialUpgradeLevel: g,
      disableTwoHandingAttackPowerBonus: G,
      includeArcaneBonus: $,
      ineffectiveAttributePenalty: I,
    } = e;
    return {
      weapon: t,
      attributes: n,
      investedAttributes: r,
      remainingAttributePoints: o,
      investmentPriority: a,
      runeBonuses: T,
      startingMinimums: m,
      investmentOverBudget: R,
      twoHanding: M,
      disableTwoHandingAttackPowerBonus: G,
      includeArcaneBonus: $,
      ineffectiveAttributePenalty: I,
      upgradeLevel: t.attack.length - 1 === g ? N : Math.min(k, t.attack.length - 1),
    };
  }
  function ct(t, e, n = !0) {
    return {
      ...ne(t, e, n),
      ar: J.reduce((r, o) => r + (e.attackPower[o] ?? 0), 0),
      ...(t.sorceryTool ? { sorcery: e.spellScaling[z.MAGIC] ?? 0 } : {}),
      ...(t.incantationTool ? { incantation: e.spellScaling[z.HOLY] ?? 0 } : {}),
    };
  }
  function Yt(t, e, n, r) {
    const { ar: o, spell: a, status: T } = Wt(t, e),
      { priority: m, useAR: R, useSpell: M, useStatus: k } = Ht(n, o, a, !!T),
      N = ct(t, e),
      g = [];
    if (
      (t.sorceryTool && g.push("sorcery"),
      t.incantationTool && g.push("incantation"),
      !R && !M && !k)
    )
      throw Error("This weapon has no applicable objective.");
    const G = r ? ct(t, r) : N,
      $ = mt.map(([, i]) => i).filter((i) => N[i] !== void 0),
      I = (i, y) => (100 * ((y[i] ?? 0) - (N[i] ?? 0))) / Math.max(1, Math.abs(G[i] ?? 0));
    return {
      priority: m,
      useAR: R,
      useSpell: M,
      useStatus: k,
      current: N,
      score: (i) =>
        ((R ? I("ar", i) : 0) +
          (M ? g.reduce((y, L) => y + I(L, i), 0) / g.length : 0) +
          (k ? $.reduce((y, L) => y + I(L, i), 0) / $.length : 0)) /
        (Number(R) + Number(M) + Number(k)),
    };
  }
  const ge = 1e-9,
    Y = (t) => q.reduce((e, n) => e + t[n], 0),
    Kt = (t, e) => q.reduce((n, r) => n + Math.abs(t[r] - e[r]), 0);
  function ut(t, e) {
    for (let n = 0; n < t.length; n++) if (Math.abs(t[n] - e[n]) > ge) return t[n] > e[n] ? 1 : -1;
    return 0;
  }
  function Ot({
    minimums: t,
    maximums: e,
    current: n,
    extra: r,
    additive: o,
    active: a,
    evaluate: T,
    progress: m,
  }) {
    const R = T(t);
    let M,
      k = 0;
    const N = (l) => {
        const i = T(l);
        if (i.length !== R.length || i.some((y) => !Number.isFinite(y)))
          throw Error("Invalid objective data.");
        return i;
      },
      g = (l, i) => {
        if (!i) return !0;
        const y = ut(l.scores, i.scores);
        return (
          y > 0 ||
          (y === 0 &&
            (Y(l.stats) < Y(i.stats) ||
              (Y(l.stats) === Y(i.stats) && Kt(l.stats, n) < Kt(i.stats, n))))
        );
      },
      G = (l) => {
        g(l, M) && (M = { stats: { ...l.stats }, scores: [...l.scores] });
      },
      $ = () => {
        k++, k % 8192 === 0 && (m == null || m(k));
      };
    if (r < 0 || !Number.isInteger(r))
      throw Error("Not enough points for the shared requirements and locks.");
    if (R.some((l) => !Number.isFinite(l))) throw Error("Invalid objective data.");
    if (o) {
      let l = new Map([[0, { stats: { ...t }, scores: R }]]);
      for (const i of q) {
        const y = Array.from({ length: Math.min(r, e[i] - t[i]) + 1 }, (O, v) =>
            N({ ...t, [i]: t[i] + v }).map((d, c) => d - R[c]),
          ),
          L = new Map();
        for (const [O, v] of l)
          for (let d = 0; d < y.length && O + d <= r; d++) {
            const c = {
              stats: { ...v.stats, [i]: t[i] + d },
              scores: v.scores.map((x, E) => x + y[d][E]),
            };
            $(), g(c, L.get(O + d)) && L.set(O + d, c);
          }
        l = L;
      }
      for (const i of l.values()) G(i);
    } else {
      const l = { ...t },
        i = (y, L) => {
          if (y === a.length) {
            $(), G({ stats: l, scores: N(l) });
            return;
          }
          const O = a[y];
          for (let v = 0; v <= Math.min(L, e[O] - t[O]); v++) (l[O] = t[O] + v), i(y + 1, L - v);
        };
      i(0, r);
    }
    if (!M) throw Error("No legal shared allocation found.");
    const I = N(M.stats);
    if (I.some((l, i) => Math.abs(l - M.scores[i]) > 1e-7))
      throw Error("Shared build search verification failed.");
    if (q.some((l) => n[l] < t[l] || n[l] > e[l]) === !1 && Y(n) - Y(t) <= r) {
      const l = N(n);
      if (ut(I, l) < 0) throw Error("Shared build search found a worse legal allocation.");
    }
    return {
      stats: M.stats,
      scores: I,
      checked: k,
      method: o ? "dynamic programming" : "exhaustive search",
    };
  }
  function ft(t, e, n = !1) {
    return e.flatMap((r) => {
      const o = r.map((m) => (n ? t[m] : Math.max(0, t[m]))),
        a = Math.min(...o),
        T = n
          ? o.reduce((m, R) => m + R, 0) / o.length
          : o.some((m) => m === 0)
          ? 0
          : Math.exp(o.reduce((m, R) => m + Math.log(R), 0) / o.length);
      return [a, T];
    });
  }
  const yt = 1e-7,
    Et = (t, e) => q.reduce((n, r) => n + Math.abs(t[r] - e[r]), 0);
  function ve(t) {
    const {
        minimums: e,
        maximums: n,
        current: r,
        extra: o,
        additive: a,
        evaluate: T,
        groups: m,
        progress: R,
        signed: M = !1,
      } = t,
      k = (v) => ft(T(v), m, M);
    if (!a) return Ot({ ...t, evaluate: k });
    if (m.every((v) => v.length === 1)) {
      const v = Ot({
        ...t,
        evaluate: (d) => {
          const c = T(d);
          return m.map((x) => c[x[0]]);
        },
      });
      return { ...v, scores: k(v.stats) };
    }
    const N = Ot({
      ...t,
      evaluate: (v) => {
        const d = T(v);
        return m.map((c) => c.reduce((x, E) => x + d[E], 0) / c.length);
      },
    });
    let g = { stats: N.stats, scores: k(N.stats) },
      G = N.checked;
    const $ = (v) => q.every((d) => v[d] >= e[d] && v[d] <= n[d]) && Y(v) - Y(e) <= o,
      I = (v, d) => {
        const c = ut(d, g.scores);
        (c > 0 ||
          (c === 0 && (Y(v) < Y(g.stats) || (Y(v) === Y(g.stats) && Et(v, r) < Et(g.stats, r))))) &&
          (g = { stats: { ...v }, scores: [...d] });
      };
    $(r) && I(r, k(r));
    const l = T(e);
    if (l.some((v) => !Number.isFinite(v))) throw Error("Invalid balanced objective data.");
    const i = q
        .map((v) => ({
          a: v,
          gains: Array.from({ length: Math.min(o, n[v] - e[v]) + 1 }, (d, c) =>
            T({ ...e, [v]: e[v] + c }).map((x, E) => x - l[E]),
          ),
        }))
        .filter((v) => v.gains.some((d) => d.some((c) => c !== 0))),
      y = Array.from({ length: i.length + 1 }, () => []);
    y[i.length] = Array.from({ length: o + 1 }, () => l.map(() => 0));
    for (let v = i.length - 1; v >= 0; v--) {
      const d = i[v].gains;
      y[v] = Array.from({ length: o + 1 }, (c, x) =>
        l.map((E, j) => {
          let _ = -1 / 0;
          for (let u = 0; u < d.length && u <= x; u++)
            _ = Math.max(_, d[u][j] + y[v + 1][x - u][j]);
          return _;
        }),
      );
    }
    const L = { ...e },
      O = (v, d, c) => {
        G++, G % 8192 === 0 && (R == null || R(G));
        const x = ft(
          c.map((S, A) => S + y[v][d][A] + yt),
          m,
          M,
        );
        if (ut(x, g.scores) < 0) return;
        if (v === i.length) {
          const S = ft(c, m, M);
          S.every(Number.isFinite) &&
            ut(
              S.map((A) => A + yt),
              g.scores,
            ) >= 0 &&
            I(L, k(L));
          return;
        }
        const { a: E, gains: j } = i[v],
          _ = Math.min(d, j.length - 1),
          u = Math.min(_, Math.max(0, g.stats[E] - e[E])),
          p = Array.from({ length: _ + 1 }, (S, A) => A).sort(
            (S, A) => Math.abs(S - u) - Math.abs(A - u) || S - A,
          );
        for (const S of p)
          (L[E] = e[E] + S),
            O(
              v + 1,
              d - S,
              c.map((A, s) => A + j[S][s]),
            );
        L[E] = e[E];
      };
    if ((O(0, o, l), !$(g.stats) || g.scores.some((v) => !Number.isFinite(v))))
      throw Error("Invalid balanced allocation.");
    return { ...g, checked: G, method: "bounded balance search" };
  }
  function be(t) {
    const {
        minimums: e,
        maximums: n,
        current: r,
        extra: o,
        active: a,
        components: T,
        project: m,
        groups: R,
        signed: M,
        progress: k,
      } = t,
      N = (l) => ft(t.evaluate(l), R, M);
    let g = { stats: { ...e }, scores: N(e) },
      G = 0;
    const $ = (l) => {
      const i = N(l),
        y = ut(i, g.scores);
      (y > 0 ||
        (y === 0 && (Y(l) < Y(g.stats) || (Y(l) === Y(g.stats) && Et(l, r) < Et(g.stats, r))))) &&
        (g = { stats: { ...l }, scores: i });
    };
    q.every((l) => r[l] >= e[l] && r[l] <= n[l]) && Y(r) - Y(e) <= o && $(r);
    const I = a.includes("arc") ? Math.min(o, n.arc - e.arc) : 0;
    for (let l = 0; l <= I; l++) {
      const i = { ...e, arc: e.arc + l },
        y = o - l,
        L = T(i),
        O = a
          .filter((c) => c !== "arc")
          .map((c) => ({
            a: c,
            gains: Array.from({ length: Math.min(y, n[c] - e[c]) + 1 }, (x, E) =>
              T({ ...i, [c]: e[c] + E }).map((j, _) => j - L[_]),
            ),
          })),
        v = Array.from({ length: O.length + 1 }, () => []);
      v[O.length] = Array.from({ length: y + 1 }, () => L.map(() => 0));
      for (let c = O.length - 1; c >= 0; c--) {
        const x = O[c].gains;
        v[c] = Array.from({ length: y + 1 }, (E, j) =>
          L.map((_, u) => {
            let p = -1 / 0;
            for (let S = 0; S < x.length && S <= j; S++)
              p = Math.max(p, x[S][u] + v[c + 1][j - S][u]);
            return p;
          }),
        );
      }
      const d = (c, x, E) => {
        G++, G % 8192 === 0 && (k == null || k(G));
        const j = ft(m(E.map((s, f) => s + v[c][x][f] + yt)), R, M);
        if (ut(j, g.scores) < 0) return;
        if (c === O.length) {
          const s = ft(m(E), R, M);
          ut(
            s.map((f) => f + yt),
            g.scores,
          ) >= 0 && $(i);
          return;
        }
        const { a: _, gains: u } = O[c],
          p = Math.min(x, u.length - 1),
          S = Math.min(p, Math.max(0, g.stats[_] - e[_])),
          A = Array.from({ length: p + 1 }, (s, f) => f).sort(
            (s, f) => Math.abs(s - S) - Math.abs(f - S) || s - f,
          );
        for (const s of A)
          (i[_] = e[_] + s),
            d(
              c + 1,
              x - s,
              E.map((f, b) => f + u[s][b]),
            );
        i[_] = e[_];
      };
      d(0, y, L);
    }
    return { ...g, checked: G, method: "bounded balance search" };
  }
  function Se(t) {
    return (
      t.weaponType === dt.GLINTSTONE_STAFF ||
      t.weaponType === dt.SACRED_SEAL ||
      t.weaponType === dt.DUAL_CATALYST
    );
  }
  function Vt(t, e) {
    return {
      ar: !Se(t) && J.some((n) => (t.attack[e][n] ?? 0) > 0),
      spell: !!(t.sorceryTool || t.incantationTool),
      ...(Ft(t, e) ? { status: !0 } : {}),
    };
  }
  function Ae(t, e) {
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
  function Me(t, e) {
    const n = [...new Set(t.map((a) => a.tier))].sort((a, T) => a - T),
      r = e === "equal" || e === "arStatus",
      o = r
        ? [e]
        : e === "ar"
        ? ["ar", "spell", "status"]
        : e === "spell"
        ? ["spell", "ar", "status"]
        : ["status", "ar", "spell"];
    return n.flatMap((a) =>
      o
        .map((T) => ({
          tier: a,
          channel: T,
          indices: t.flatMap((m, R) => (m.tier === a && (r || m.priority === T) ? [R] : [])),
        }))
        .filter((T) => T.indices.length > 0),
    );
  }
  const Xt = 6;
  function ye(t, e) {
    const n = t.map(({ weapon: a }) => Vt(a, zt(a, e).upgradeLevel)),
      r = n.some((a) => a.ar),
      o = n.some((a) => a.spell);
    return { ar: r, spell: o, ...(n.some((a) => a.status) ? { status: !0 } : {}) };
  }
  function Ee(t) {
    const { ar: e, spell: n, status: r } = ye(t.weapons, t.scenario);
    return wt(t.investment.priority, e, n, !!r);
  }
  class vt extends Error {}
  function Te(t, e = () => {}) {
    const n = Jt(t, e, !1);
    if (t.investment.strategy !== "efficient") return n;
    const r = Jt(
      { ...t, investment: { ...t.investment, strategy: "maximum" } },
      (o) => e(n.checked + o),
      !1,
    );
    return {
      ...n,
      checked: n.checked + r.checked,
      maximum: { stats: r.stats, paidPoints: r.paidPoints, weapons: r.weapons },
    };
  }
  function Jt(t, e, n) {
    const { weapons: r, scenario: o, investment: a, locked: T, minimumLocks: m } = t;
    if (r.length < 2 || r.length > Xt || new Set(r.map((s) => s.id)).size !== r.length)
      throw Error("Choose two to six distinct weapon/affinity variants.");
    if (r.some((s) => !Number.isInteger(s.tier) || s.tier < 1 || s.tier > Xt))
      throw Error("Invalid weapon priority tier.");
    const R = a.budget,
      M = o.attributes;
    if (R === null)
      throw new vt("Enable the budget or correct the Rune Level and non-offensive targets first.");
    if (!n && !qt(M, a)) throw Error("Enable the budget and correct the current attributes first.");
    const k = Ee(t),
      N = Lt(a),
      g = { ...N },
      G = a.strategy === "efficient",
      $ = ue(a.returns),
      I = { str: 99, dex: 99, int: 99, fai: 99, arc: 99 },
      l = r.map((s) => {
        const f = zt(s.weapon, o),
          b = (rt) =>
            gt({ ...f, attributes: rt, investedAttributes: rt, skipScalingEfficiency: !0 }),
          B = Vt(s.weapon, f.upgradeLevel);
        if (!B.ar && !B.spell && !B.status)
          throw Error(`${s.weapon.name}: no applicable shared-build objective.`);
        const w = Ae(B, k),
          it = b({ str: 99, dex: 99, int: 99, fai: 99, arc: 99 }),
          Q = Yt(s.weapon, it, w),
          X = Yt(s.weapon, b(M), w, Q.useStatus ? it : void 0),
          ot = (rt) => 100 + Q.score(rt),
          tt = (rt) => fe(rt, Q, $),
          U = tt(Q.current);
        return {
          ...s,
          options: f,
          evaluate: b,
          objective: Q,
          display: X,
          performance: ot,
          utility: tt,
          referenceUtility: U,
          referenceMetrics: ct(s.weapon, it),
        };
      });
    for (const s of q) {
      const f = m[s];
      if (f !== void 0) {
        if (!Number.isInteger(f) || f < 0 || f > 99)
          throw Error(`Invalid ${s.toUpperCase()} minimum.`);
        g[s] = Math.max(g[s], f);
      }
      if (T.includes(s)) {
        if (M[s] < g[s]) throw new vt(`${s.toUpperCase()} exact lock conflicts with its minimum.`);
        g[s] = I[s] = M[s];
      }
      for (const b of l) {
        for (
          ;
          g[s] <= I[s] &&
          Ct({ weapon: b.weapon, attributes: g, twoHanding: b.options.twoHanding })[s] <
            (b.weapon.requirements[s] ?? 0);

        )
          g[s]++;
        if (g[s] > I[s])
          throw new vt(
            `${b.weapon.name}: cannot meet ${s.toUpperCase()} requirement with these locks.`,
          );
      }
    }
    const i = R + Y(N) - Y(g);
    if (i < 0) throw new vt("Not enough paid points to satisfy every weapon requirement and lock.");
    const y = Me(
        l.map((s) => ({ tier: s.tier, priority: s.objective.priority })),
        k,
      ),
      L = y.map((s) => s.indices),
      O = l.map((s) => {
        const f = s.evaluate(g);
        if (f.ineffectiveAttributes.length)
          throw new vt(`Cannot satisfy requirements for ${s.weapon.name}.`);
        return J.filter(
          (b) =>
            (s.objective.useAR && (f.baseAttackPower[b] ?? 0) > 0) ||
            (s.objective.useSpell &&
              ((b === z.MAGIC && s.weapon.sorceryTool) ||
                (b === z.HOLY && s.weapon.incantationTool))),
        );
      }),
      v = l.every(
        (s, f) =>
          !(G && s.objective.useAR && s.objective.useStatus) &&
          O[f].every((b) => {
            var B;
            return !Object.keys(
              ((B = s.weapon.attackElementInfluence) == null ? void 0 : B[b]) ?? {},
            ).length;
          }) &&
          (!s.objective.useStatus || se(s.weapon, s.options.upgradeLevel, o.includeArcaneBonus)),
      ),
      d = q.filter(
        (s) =>
          I[s] > g[s] &&
          l.some(
            (f, b) =>
              O[b].some((B) => {
                var w;
                return !!((w = f.weapon.attackElementCorrect[B]) != null && w[s]);
              }) ||
              (f.objective.useStatus &&
                re(f.weapon, f.options.upgradeLevel, s, o.includeArcaneBonus)),
          ),
      ),
      c = (s) =>
        l.map((f) => {
          const b = f.evaluate(s);
          if (b.ineffectiveAttributes.length)
            throw Error("Shared allocation failed a weapon requirement.");
          return f.performance(ct(f.weapon, b));
        }),
      x = ft(
        l.map((s) => s.performance(s.display.current)),
        L,
      ),
      E = l.map((s) => ct(s.weapon, s.evaluate(g))),
      _ = {
        minimums: g,
        maximums: I,
        current: M,
        extra: i,
        additive: v,
        active: d,
        evaluate: G
          ? (s) =>
              l.map((f, b) => {
                const B = ct(f.weapon, f.evaluate(s));
                return f.objective.useAR && f.objective.useStatus
                  ? $t(B, E[b], f.referenceMetrics)
                  : Nt(f.objective)
                  ? f.performance(B)
                  : Ut(f.utility(B), f.referenceUtility, Y(s) - Y(N));
              })
          : c,
        groups: L,
        progress: e,
        signed: G && l.some((s) => !Nt(s.objective)),
      },
      u =
        !v &&
        O.every((s, f) =>
          s.every((b) => {
            var B;
            return !Object.keys(
              ((B = l[f].weapon.attackElementInfluence) == null ? void 0 : B[b]) ?? {},
            ).length;
          }),
        ),
      p = l.map((s) => Object.keys(s.referenceMetrics)),
      S = u
        ? be({
            ..._,
            components: (s) => [
              Y(N) - Y(s),
              ...l.flatMap((f, b) => {
                const B = ct(f.weapon, f.evaluate(s));
                return p[b].map((w) => B[w] ?? 0);
              }),
            ],
            project: (s) => {
              let f = 1;
              return l.map((b, B) => {
                const w = Object.fromEntries(p[B].map((it) => [it, s[f++]]));
                return !G || Nt(b.objective)
                  ? b.performance(w)
                  : b.objective.useAR && b.objective.useStatus
                  ? $t(w, E[B], b.referenceMetrics)
                  : Ut(b.utility(w), b.referenceUtility, -s[0]);
              });
            },
          })
        : ve(_),
      A = ft(c(S.stats), L);
    if (!qt(S.stats, a) || q.some((s) => S.stats[s] < g[s] || S.stats[s] > I[s]))
      throw Error("Invalid shared allocation; nothing applied.");
    return {
      ...S,
      rankingScores: S.scores,
      minimums: g,
      paidPoints: Y(S.stats) - Y(N),
      budget: R,
      tiers: y.map(({ tier: s, channel: f }, b) => ({
        tier: s,
        channel: f,
        score: A[2 * b],
        balance: A[2 * b + 1],
        gain: (100 * (A[2 * b + 1] - x[2 * b + 1])) / Math.max(1, x[2 * b + 1]),
      })),
      weapons: l.map((s) => {
        const f = ct(s.weapon, s.evaluate(S.stats));
        return {
          id: s.id,
          name: s.weapon.name,
          tier: s.tier,
          upgrade: s.options.upgradeLevel,
          priority: s.objective.priority,
          current: s.display.current,
          optimal: f,
          nativeCurrent: ct(s.weapon, s.evaluate(M), !1),
          nativeOptimal: ct(s.weapon, s.evaluate(S.stats), !1),
          gain: s.display.score(f),
          currentPerformance: s.performance(s.display.current),
          performance: s.performance(f),
        };
      }),
    };
  }
  const Tt = self;
  Tt.onmessage = ({ data: t }) => {
    try {
      const e = Te(t, (n) => Tt.postMessage({ kind: "progress", checked: n }));
      Tt.postMessage({ kind: "result", result: e });
    } catch (e) {
      Tt.postMessage({ kind: "error", message: e instanceof Error ? e.message : String(e) });
    }
  };
})();
