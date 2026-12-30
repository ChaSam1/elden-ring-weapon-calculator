(function () {
  "use strict";
  const Q = ["str", "dex", "int", "fai", "arc"],
    At = { str: 8, dex: 10, int: 7, fai: 6, arc: 6 };
  function vt(e, t = At) {
    const n = { ...t };
    for (const d of Q) n[d] += (e == null ? void 0 : e[d]) ?? 0;
    return n;
  }
  const G = {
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
    V = [G.PHYSICAL, G.MAGIC, G.FIRE, G.LIGHTNING, G.HOLY],
    mt = [G.POISON, G.SCARLET_ROT, G.BLEED, G.FROST, G.SLEEP, G.MADNESS, G.DEATH_BLIGHT];
  [...V, ...mt];
  const et = 1e-8,
    X = 99,
    lt = 5,
    Ot = 1,
    Rt = 1,
    Et = 2;
  function Tt(e) {
    return e <= et
      ? "capped"
      : e + et >= Et
      ? "efficient"
      : e + et >= Rt
      ? "diminishing"
      : "severe";
  }
  const xt = (e) => Math.floor(e + 1e-9),
    It = {
      efficient: "Efficient scaling",
      diminishing: "Diminishing returns",
      severe: "Severe diminishing returns",
      capped: "Hard capped",
    };
  function Nt(e, t) {
    const { values: n, displayed: d, min: l } = e;
    if (t < l || t > X || !Number.isFinite(n[t])) return;
    let r = l;
    for (let c = l; c < X; c++) n[c + 1] - n[c] > et && (r = c + 1);
    let P = r;
    const T = Math.min(lt, X - l);
    if (T > 0) {
      let c = l - 1;
      for (let y = l; y + T <= X; y++) n[y + T] - n[y] + et >= Ot * T && (c = y);
      c < X - T && (P = Math.min(r, Math.max(l, c + 1)));
    }
    const B = [];
    for (let c = l; c < r; c++) {
      const y = Math.min(r, c + lt),
        $ = Math.max(0, (n[y] - n[c]) / (y - c));
      B[c] = $ + et >= Et ? 0 : $ + et >= Rt ? 1 : 2;
    }
    const p = [],
      b = [],
      W = [];
    for (let c = l; c < r; c++) {
      let y = B[c];
      for (let j = c + 1; j < Math.min(r, c + lt); j++) y = Math.min(y, B[j]);
      p[c] = y;
      const $ = p[c - 1] ?? 0;
      y >= 1 && $ < 1 && b.push(c), y >= 2 && $ < 2 && W.push(c);
    }
    const D = Math.min(r, t + lt),
      H = D > t ? (n[D] - n[t]) / (D - t) : 0,
      J = t >= r ? "capped" : H <= et ? "severe" : Tt(H);
    let C = n[t],
      F = d[t];
    for (let c = t + 1; c <= X; c++) (C = Math.max(C, n[c])), (F = Math.max(F, d[c]));
    return {
      stage: J,
      next: t === X ? 0 : n[t + 1] - n[t],
      remaining: Math.max(0, C - n[t]),
      soft: b,
      severe: W,
      hard: r,
      practical: P,
      displayedNext: t === X ? 0 : d[t + 1] - d[t],
      displayedRemaining: Math.max(0, F - d[t]),
    };
  }
  function Mt(e, t, n) {
    const d = Math.min(X, t + Math.max(0, Math.trunc(n)));
    let l = 0,
      r = 0;
    for (let P = t + 1; P <= d; P++) {
      const T = e[P] - e[t];
      Number.isFinite(T) && ((r = Math.max(r, T)), P - t <= lt && (l = Math.max(l, T / (P - t))));
    }
    return { rate: l, potential: r, end: d };
  }
  function bt(e, t, n = e) {
    return e <= et || t <= et ? "capped" : Tt(n);
  }
  function yt(e) {
    const {
        weapon: t,
        attributes: n,
        upgradeLevel: d,
        ineffectiveAttackPowerTypes: l,
        requirementStrength: r,
        effectiveStrength: P,
        evaluate: T,
        metric: B = "ar",
        remainingAttributePoints: p,
      } = e,
      b = B === "spell",
      W = b ? "spell scaling" : "AR",
      D = new Map(),
      H = new Map(),
      J = new Map();
    function C(g, o) {
      const M = g + ":" + o;
      let S = J.get(M);
      return S || ((S = T({ ...n, [g]: o })), J.set(M, S)), S;
    }
    function F(g, o) {
      var st, tt;
      const M = g + ":" + o;
      if (D.has(M)) return D.get(M);
      if ((D.set(M, void 0), l.includes(g))) return;
      const S = b ? 100 : t.attack[d][g] ?? 0,
        N = (st = t.attackElementCorrect[g]) == null ? void 0 : st[o],
        U = t.attributeScaling[d][o] ?? 0,
        i = t.attributeScaling[0][o] ?? 0,
        a = N === !0 ? U : N && i ? (N * U) / i : 0;
      if (!S || !a || !Number.isFinite(a)) return;
      const A = t.requirements[o] ?? 0;
      let u = Math.max(1, At[o]);
      for (; u < X && (o === "str" ? r(u) : u) < A; ) u++;
      const k = t.calcCorrectGraphs[g];
      if (!k) return;
      const L = [],
        I =
          Object.keys(((tt = t.attackElementInfluence) == null ? void 0 : tt[g]) ?? {}).length > 0;
      for (let O = u; O <= X; O++)
        if (
          ((L[O] = I ? C(o, O)[g] ?? 0 : S * a * k[o === "str" ? P(O) : O]), !Number.isFinite(L[O]))
        )
          return;
      if (!I && k.every((O) => Math.abs(O - k[1]) <= et)) return;
      const z = n[o];
      if (!Number.isFinite(L[z])) return;
      const w = C(o, z)[g];
      if (w === void 0 || !Number.isFinite(w)) return;
      const ot = w - (b ? 0 : S) - L[z],
        nt = [];
      for (let O = u; O <= X; O++) nt[O] = xt(L[O] + ot);
      const Y = { values: L, displayed: nt, min: u };
      return D.set(M, Y), Y;
    }
    const c = new Map();
    function y(g) {
      if (c.has(g)) return c.get(g);
      c.set(g, void 0);
      const o = V.map((i) => F(i, g)).filter((i) => i !== void 0);
      if (!o.length) return;
      const M = Math.max(...o.map((i) => i.min)),
        S = [];
      for (let i = M; i <= X; i++) S[i] = o.reduce((a, A) => a + A.values[i], 0);
      const N = [];
      for (let i = M; i <= X; i++) N[i] = o.reduce((a, A) => a + A.displayed[i], 0);
      const U = { values: S, displayed: N, min: M };
      return c.set(g, U), U;
    }
    function $(g, o) {
      const M = (N) => (N >= 0 ? "+" : "") + N.toFixed(2),
        S = It[o.stage];
      return (
        g.toUpperCase() +
        " " +
        n[g] +
        ": " +
        S +
        `
Next point: ` +
        M(o.next) +
        " " +
        W +
        " (" +
        (o.displayedNext >= 0 ? "+" : "") +
        o.displayedNext +
        ` displayed)
Remaining potential: ` +
        o.remaining.toFixed(2) +
        " " +
        W +
        " (" +
        o.displayedRemaining +
        ` displayed)
Estimated soft caps: ` +
        (o.soft.join(", ") || "none") +
        `
Severe diminishing returns: ` +
        (o.severe.join(", ") || "none") +
        `
Practical threshold: ` +
        o.practical +
        (o.practical === o.hard ? " (no earlier practical threshold)" : "") +
        `
Mathematical hard cap: ` +
        o.hard +
        (o.hard === X ? " (stat limit)" : "")
      );
    }
    const j = new Map();
    function at(g) {
      const o = b ? String(g) : "total AR",
        M = j.get(o);
      if (M) return M;
      const S = new Map();
      let N = 0;
      if (p !== void 0 && p > 0)
        for (const i of Q) {
          const a = b && g !== void 0 ? F(g, i) : y(i);
          if (!a) continue;
          const A = Mt(a.values, n[i], p).rate;
          S.set(i, A), (N = Math.max(N, A));
        }
      const U = { rates: S, bestRate: N };
      return j.set(o, U), U;
    }
    return (g, o) => {
      const M = String(g) + ":" + String(o);
      if (H.has(M)) return H.get(M);
      if (
        (H.set(M, void 0),
        (b && (g === void 0 || !(t.sorceryTool || t.incantationTool))) ||
          (g !== void 0 && (!V.includes(g) || l.includes(g))) ||
          (g === void 0 && l.some((u) => V.includes(u))))
      )
        return;
      const S = [],
        { rates: N, bestRate: U } = at(g);
      for (const u of o ? [o] : Q) {
        const k = g === void 0 ? y(u) : F(g, u);
        if (!k) continue;
        const L = Nt(k, n[u]);
        if (L)
          if (p === void 0) S.push({ attribute: u, analysis: L });
          else {
            const I = Mt(k.values, n[u], p),
              z = I.rate > et ? N.get(u) ?? I.rate : 0;
            S.push({ attribute: u, analysis: L, budget: I, rankRate: z });
          }
      }
      if (!S.length) return;
      p !== void 0
        ? S.sort((u, k) => (k.rankRate ?? 0) - (u.rankRate ?? 0))
        : S.sort(
            (u, k) =>
              +(u.analysis.stage === "capped") - +(k.analysis.stage === "capped") ||
              k.analysis.next - u.analysis.next ||
              k.analysis.remaining - u.analysis.remaining,
          );
      const i = S[0];
      let a;
      const A = {
        stage: p === void 0 ? i.analysis.stage : bt(i.rankRate ?? 0, U),
        get title() {
          return (
            a ??
            (a =
              (o && !b
                ? "Total weapon AR"
                : (b ? "This spell scaling type" : "This damage type") +
                  (S.length > 1
                    ? (p === void 0
                        ? " — colour follows best uncapped stat (if any): "
                        : " — best affordable contributing stat (if any): ") +
                      i.attribute.toUpperCase()
                    : "")) +
              (p === void 0
                ? ""
                : `

Budget mode — ` +
                  p +
                  ` point(s) available.
` +
                  (p === 0
                    ? "No affordable investment. Grey is budget exhaustion, not necessarily a hard cap."
                    : "Colour uses numerical gain per point: green ≥2, yellow ≥1 and below 2, orange above 0 and below 1. Grey = no positive short-window gain.") +
                  `
` +
                  S.map((u) => {
                    var k, L, I;
                    return (
                      u.attribute.toUpperCase() +
                      ": affordable average " +
                      (((k = u.budget) == null ? void 0 : k.rate) ?? 0).toFixed(2) +
                      " " +
                      W +
                      "/point; ranking rate " +
                      (u.rankRate ?? 0).toFixed(2) +
                      " " +
                      (b ? "spell scaling" : "total AR") +
                      "/point; single-stat affordable gain up to +" +
                      (((L = u.budget) == null ? void 0 : L.potential) ?? 0).toFixed(2) +
                      " (through effective " +
                      ((I = u.budget) == null ? void 0 : I.end) +
                      ")."
                    );
                  }).join(`
`) +
                  `
Each estimate spends the same shared pool separately; do not add them together. Not a globally optimal allocation. Unrestricted cap reference below:`) +
              `

` +
              S.map((u) => $(u.attribute, u.analysis)).join(`

`) +
              `

Soft caps: sustained 5-point unrounded ` +
              W +
              ` gains below 2 or below 1 per point. Positive gains are not hard capped.
Practical threshold: no later full 5-point window averages at least 1 marginal ` +
              W +
              " per point (before rounding; displayed gains shown separately).")
          );
        },
      };
      return H.set(M, A), A;
    };
  }
  const Gt = [
    [G.POISON, "poison", "Poison"],
    [G.SCARLET_ROT, "rot", "Scarlet rot"],
    [G.BLEED, "bleed", "Blood loss"],
    [G.FROST, "frost", "Frost"],
    [G.SLEEP, "sleep", "Sleep"],
    [G.MADNESS, "madness", "Madness"],
    [G.DEATH_BLIGHT, "deathBlight", "Death blight"],
  ];
  function kt(e, t) {
    return mt.filter((n) => {
      var d;
      return (((d = e.attack[t]) == null ? void 0 : d[n]) ?? 0) > 0;
    });
  }
  function Pt(e, t) {
    return kt(e, t).length > 0;
  }
  const Dt = {
    equal: "Equal priority",
    ar: "AR priority",
    spell: "Spell scaling priority",
    status: "Status buildup",
    arStatus: "Status buildup",
  };
  function _t(e, t, n, d = !1) {
    return e === "arStatus"
      ? t && d
        ? e
        : d
        ? "status"
        : t
        ? "ar"
        : "equal"
      : (e === "status" && !d) || (e === "ar" && !t) || (e === "spell" && !n)
      ? "equal"
      : e;
  }
  function Bt(e, t) {
    const n = Pt(e, t.upgradeLevel);
    return {
      ar: V.some((d) => (t.baseAttackPower[d] ?? 0) > 0),
      spell: !!(e.sorceryTool || e.incantationTool),
      ...(n ? { status: !0 } : {}),
    };
  }
  function Wt(e, t, n, d) {
    let l = _t(e, t, n, d);
    return (
      !t && !n && d && (l = "status"),
      {
        priority: l,
        useAR: t && (l === "arStatus" || l === "ar" || l === "equal"),
        useSpell: n && (l === "spell" || l === "equal"),
        useStatus: d && (l === "status" || l === "arStatus"),
      }
    );
  }
  const Z = 1e-8,
    Ft = 5,
    wt = 5,
    dt = (e) => Q.reduce((t, n) => t + e[n], 0),
    ut = (e) => V.reduce((t, n) => t + (e.attackPower[n] ?? 0), 0),
    gt = (e) => Q.map((t) => e[t]).join(":");
  function Ht(e) {
    const {
        weapon: t,
        invested: n,
        runeBonuses: d,
        startingMinimums: l,
        current: r,
        remaining: P,
        overBudget: T,
        evaluate: B,
      } = e,
      { ar: p, spell: b, status: W } = Bt(t, r),
      { priority: D, useAR: H, useSpell: J, useStatus: C } = Wt(e.priority, p, b, !!W),
      F = C ? kt(t, r.upgradeLevel) : [],
      c = [...(t.sorceryTool ? [G.MAGIC] : []), ...(t.incantationTool ? [G.HOLY] : [])],
      y = ut(r),
      $ = (s) => s.reduce((f, v) => f + v, 0) / Math.max(1, s.length);
    function j(s) {
      const f = [];
      return (
        H && f.push(ut(s)),
        J && f.push($(c.map((v) => s.spellScaling[v] ?? 0))),
        C &&
          f.push(
            $(
              F.map((v) => {
                var h;
                return (
                  ((h = s.effectiveStatusBuildup) == null ? void 0 : h[v]) ?? s.attackPower[v] ?? 0
                );
              }),
            ) / 0.5,
          ),
        H && C ? f.reduce((v, h) => v + h, 0) : $(f)
      );
    }
    const at = j(r);
    function g(s) {
      return j(s) - at;
    }
    function o(s, f) {
      return Math.max(0, j(s) - j(f));
    }
    const M = dt(n) + Math.max(0, P),
      S = vt(d, l),
      N = Q.some((s) => n[s] < S[s]),
      U = { stats: n, result: r, score: 0, depth: 0, rate: 0 },
      i = new Map(),
      a = new Map([[gt(n), r]]);
    function A(s) {
      const f = gt(s);
      let v = a.get(f);
      return v || ((v = B(s)), a.set(f, v)), v;
    }
    const u = new Map(),
      k = new Map();
    let L,
      I,
      z = 0;
    const w = (s, f) =>
      !f || s.rate > f.rate + Z || (Math.abs(s.rate - f.rate) <= Z && s.score > f.score + Z);
    function ot(s) {
      if (s.score <= Z || s.result.ineffectiveAttributes.length) return;
      w(s, I) && (I = s), (z = Math.max(z, s.rate));
      const f = Q.filter((m) => s.stats[m] > n[m]),
        v = new Map(),
        h = new Map();
      for (const m of f) {
        const R = f.length === 1 ? r : A({ ...s.stats, [m]: n[m] }),
          E = f.length === 1 ? s.rate : (s.score - g(R)) / (s.stats[m] - n[m]),
          x = Math.max(0, Math.min(s.rate, E)),
          q = Math.min(
            o(s.result, r) / s.depth,
            o(s.result, R) / (f.length === 1 ? s.depth : s.stats[m] - n[m]),
          );
        v.set(m, x), h.set(m, q);
        const _ = i.get(m);
        x > Z &&
          (!_ || x > _.rate + Z || (Math.abs(x - _.rate) <= Z && w(s, _.candidate))) &&
          i.set(m, { candidate: s, rate: x, absoluteRate: q });
      }
      for (const m of V) {
        const R = Math.max(
          0,
          ...f
            .filter((K) => {
              var it;
              return !!((it = t.attackElementCorrect[m]) != null && it[K]);
            })
            .map((K) => v.get(K) ?? 0),
        );
        if (R <= Z) continue;
        const E = Math.max(
            0,
            ...f
              .filter((K) => {
                var it;
                return !!((it = t.attackElementCorrect[m]) != null && it[K]);
              })
              .map((K) => h.get(K) ?? 0),
          ),
          x = (K, it) => {
            const ht = K.get(m),
              qt = Math.min(E, it / s.depth);
            (!ht || R > ht.rate + Z || (Math.abs(R - ht.rate) <= Z && w(s, ht.candidate))) &&
              K.set(m, { candidate: s, rate: R, absoluteRate: qt });
          },
          q = (s.result.attackPower[m] ?? 0) - (r.attackPower[m] ?? 0),
          _ = (s.result.spellScaling[m] ?? 0) - (r.spellScaling[m] ?? 0);
        q > Z && x(u, q), b && _ > Z && x(k, _);
      }
      ut(s.result) > y + Z && w(s, L) && (L = s);
    }
    let nt = !1;
    function Y() {
      if (nt || ((nt = !0), T || N || (!p && !b && !W))) return;
      const s = Q.filter(
        (h) =>
          (t.requirements[h] ?? 0) > 0 ||
          V.some((m) => {
            var R;
            return (
              ((p && (r.baseAttackPower[m] ?? 0) > 0) || b) &&
              !!((R = t.attackElementCorrect[m]) != null && R[h]) &&
              !!t.attributeScaling[r.upgradeLevel][h]
            );
          }) ||
          (C &&
            (F.some((m) => {
              var R;
              return !!((R = t.attackElementCorrect[m]) != null && R[h]);
            }) ||
              (h === "arc" && !!t.statusAdditionalCalcCorrectGraph))),
      );
      let f = [U];
      const v = new Set([gt(n)]);
      for (let h = 1; h <= Ft && f.length; h++) {
        const m = [],
          R = (E) => {
            const x = gt(E);
            if (v.has(x)) return;
            v.add(x);
            const q = A(E);
            if (q.ineffectiveAttributes.some((it) => !r.ineffectiveAttributes.includes(it))) return;
            const _ = g(q);
            if (!Number.isFinite(_)) return;
            const K = { stats: E, result: q, score: _, depth: h, rate: _ / h };
            ot(K), m.push(K);
          };
        for (const E of f)
          for (const x of s) {
            if (E.stats[x] < n[x] || E.stats[x] >= 99) continue;
            const q = { ...E.stats, [x]: E.stats[x] + 1 };
            dt(q) <= M && R(q);
            for (const _ of Q)
              _ !== x && E.stats[_] <= n[_] && E.stats[_] > S[_] && R({ ...q, [_]: q[_] - 1 });
          }
        m.sort(
          (E, x) =>
            E.result.ineffectiveAttributes.length - x.result.ineffectiveAttributes.length ||
            x.score - E.score,
        ),
          (f = m.slice(0, wt));
      }
      a.clear();
    }
    const st = C
        ? Dt[D]
        : H && J
        ? "Equal priority (average AR and casting gains)"
        : H
        ? "AR priority"
        : J
        ? "Spell scaling priority"
        : "No applicable objective",
      tt = (s) => (s >= 0 ? "+" : "") + s.toFixed(2),
      O = (s) => {
        const f = Q.filter((h) => s.stats[h] !== n[h])
            .map((h) => `${h.toUpperCase()} ${n[h]} → ${s.stats[h]}`)
            .join(", "),
          v = c
            .map(
              (h) =>
                `${h === G.MAGIC ? "Sorcery" : "Incantation"}: ${tt(
                  (s.result.spellScaling[h] ?? 0) - (r.spellScaling[h] ?? 0),
                )}`,
            )
            .join("; ");
        return `${f}
AR: ${tt(ut(s.result) - y)}${v ? " · " + v : ""}${F.map((h) => {
          var m, R, E;
          return (
            " · " +
            (((m = Gt.find(([x]) => x === h)) == null ? void 0 : m[2]) ?? h) +
            ": " +
            tt(
              (((R = s.result.effectiveStatusBuildup) == null ? void 0 : R[h]) ??
                s.result.attackPower[h] ??
                0) -
                (((E = r.effectiveStatusBuildup) == null ? void 0 : E[h]) ?? r.attackPower[h] ?? 0),
            )
          );
        }).join("")}
Objective: ${tt(s.score)} units (${tt(s.rate)} per move); ${s.depth} move(s), ${
          dt(s.stats) - dt(n)
        } new point(s).`;
      },
      ct = new Map();
    return (s, f, v) => {
      if (
        (s === "spell" && (!b || f === void 0 || !V.includes(f))) ||
        (s === "ar" && f !== void 0 && (!V.includes(f) || !(r.baseAttackPower[f] ?? 0))) ||
        (s === "ar" && f === void 0 && v === void 0 && !p) ||
        (v &&
          !t.attributeScaling[r.upgradeLevel][v] &&
          !(C && v === "arc" && t.statusAdditionalCalcCorrectGraph)) ||
        (f !== void 0 && r.ineffectiveAttackPowerTypes.includes(f)) ||
        (s === "ar" &&
          !v &&
          f === void 0 &&
          r.ineffectiveAttackPowerTypes.some((K) => V.includes(K)))
      )
        return;
      Y();
      const h = `${s}:${f}:${v}`,
        m = ct.get(h);
      if (m) return m;
      const R = v ? i.get(v) : f !== void 0 ? (s === "spell" ? k : u).get(f) : void 0,
        E = v || f !== void 0 ? (R == null ? void 0 : R.candidate) : C ? I : L,
        x =
          (R == null ? void 0 : R.absoluteRate) ??
          (E ? (C ? o(E.result, r) : Math.min(o(E.result, r), ut(E.result) - y)) / E.depth : 0);
      let q;
      const _ = {
        stage: bt((R == null ? void 0 : R.rate) ?? (E == null ? void 0 : E.rate) ?? 0, z, x),
        get title() {
          return q !== void 0
            ? q
            : (q =
                `${st} — joint investment guidance
${P} point(s) available. ${
                  N
                    ? l
                      ? "Entered stats below class/rune-adjusted minimum; correct them before searching."
                      : "Entered stats below rune-adjusted minimum; correct them before searching."
                    : T
                    ? "Current allocation exceeds budget; reduce invested stats first."
                    : "Both spending and transfers are checked together."
                }
` +
                (E
                  ? `Best found improving plan for this cell:
${O(E)}`
                  : "No improving plan for this cell found within the search. Grey is not necessarily a hard cap.") +
                (I
                  ? `

Best overall plan found:
${O(I)}`
                  : `
No improving legal allocation found within the search.`) +
                `

Colours use unrounded numerical gain per move: green ≥2, yellow ≥1 and below 2, orange above 0 and below 1. Grey means no improving plan found, not necessarily a hard cap. For status objectives, 0.5 effective buildup equals one guidance unit; combined guidance adds AR and buildup units (optimizer balances normalized progress separately). Equal retains its AR/casting average. Dual casting and multiple statuses are averaged within their channel. One move spends or transfers one point. The bounded five-move search is guidance, not a proof of global optimality.` +
                (R
                  ? `
Conditional ranking rate: ${tt(R.rate)} units per move (limited by its own contribution).`
                  : "") +
                `
Numerical return: ${x.toFixed(2)} unrounded unit(s) per move.`);
        },
      };
      return ct.set(h, _), _;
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
  function Ct({ twoHanding: e = !1, weapon: t, attributes: n }) {
    let d = e;
    return (
      t.paired && (d = !1),
      (t.weaponType === pt.LIGHT_BOW ||
        t.weaponType === pt.BOW ||
        t.weaponType === pt.GREATBOW ||
        t.weaponType === pt.BALLISTA) &&
        (d = !0),
      d ? { ...n, str: Math.floor(n.str * 1.5) } : n
    );
  }
  function ft({
    weapon: e,
    attributes: t,
    investedAttributes: n = t,
    remainingAttributePoints: d,
    investmentPriority: l,
    runeBonuses: r,
    startingMinimums: P,
    investmentOverBudget: T,
    twoHanding: B,
    upgradeLevel: p,
    disableTwoHandingAttackPowerBonus: b,
    includeArcaneBonus: W,
    ineffectiveAttributePenalty: D = 0.4,
    skipScalingEfficiency: H = !1,
    traceContributions: J = !1,
  }) {
    var i;
    const C = Ct({ twoHanding: B, weapon: e, attributes: t }),
      F = Object.entries(e.requirements)
        .filter(([a, A]) => C[a] < A)
        .map(([a]) => a),
      c = J ? {} : void 0,
      y = [],
      $ = {},
      j = {},
      at = {},
      g = {},
      o = {},
      M = {},
      S = {},
      N = e.stability ? e.stability[p] : 0;
    for (const a of [...V, ...mt]) {
      const A = V.includes(a);
      S[a] = e.guardCutRate[p][a];
      const u = e.attack[p][a] ?? 0,
        k = e.attackElementCorrect[a] ?? {},
        L = ((i = e.attackElementInfluence) == null ? void 0 : i[a]) ?? {},
        I = A && Object.keys(L).length > 0;
      let z = 0,
        w = 1;
      const ot = A && F.some((nt) => k[nt]);
      if ((ot && I && y.push(a), ot && !I)) (w = 1 - D), y.push(a);
      else {
        const nt = !b && A ? C : t;
        for (const Y of Q) {
          const st = w,
            tt = k[Y];
          if (tt) {
            let O;
            if (
              (tt === !0
                ? (O = e.attributeScaling[p][Y] ?? 0)
                : (O = (tt * (e.attributeScaling[p][Y] ?? 0)) / (e.attributeScaling[0][Y] ?? 0)),
              I)
            ) {
              const ct = L[Y] ?? 1,
                s = O ? e.calcCorrectGraphs[a][nt[Y]] * O : 0,
                f = F.includes(Y) ? (1 - D) * ct - 1 : ct - 1 + s * ct;
              (w += f), (z = Math.min(z, f));
            } else O && (w += e.calcCorrectGraphs[a][nt[Y]] * O);
          }
          if (c && A) {
            const O = c[a] ?? (c[a] = {});
            O[Y] = (w - st) * u;
          }
        }
      }
      if ((I && (w = Math.max(w, 1 + z)), u && (($[a] = u), (j[a] = u * w), !A))) {
        const nt =
            W && e.statusAdditionalCalcCorrectGraph
              ? 100 * e.statusAdditionalCalcCorrectGraph[C.arc]
              : 1,
          Y = j[a];
        at[a] = Y;
        const st = Y * nt;
        (g[a] = st), (j[a] = st);
      }
      A && (e.sorceryTool || e.incantationTool) && (M[a] = 100 * w), (o[a] = (w - 1) * 100);
    }
    const U = {
      ...(d === void 0 ? {} : { remainingAttributePoints: d }),
      attributeARContributions: c,
      evaluateWeaponScenario: void 0,
      getNextPointARGain: void 0,
      getScalingEfficiency: void 0,
      attributeBonusMultipliers: e.attributeBonuses
        ? {
            poise: e.attributeBonuses.poise[Math.max(1, Math.min(99, Math.trunc(n.str)))] ?? 1,
            critical:
              e.attributeBonuses.critical[Math.max(1, Math.min(99, Math.trunc(n.dex)))] ?? 1,
            staminaCost:
              e.attributeBonuses.staminaCost[Math.max(1, Math.min(99, Math.trunc(n.dex)))] ?? 1,
          }
        : void 0,
      upgradeLevel: p,
      baseAttackPower: $,
      scalingPercent: o,
      attackPower: j,
      nativeStatusBuildup: at,
      effectiveStatusBuildup: g,
      guardCutRate: S,
      stability: N,
      spellScaling: M,
      ineffectiveAttributes: F,
      ineffectiveAttackPowerTypes: y,
    };
    return H
      ? U
      : $t(
          {
            weapon: e,
            attributes: t,
            investedAttributes: n,
            remainingAttributePoints: d,
            investmentPriority: l,
            runeBonuses: r,
            startingMinimums: P,
            investmentOverBudget: T,
            twoHanding: B,
            upgradeLevel: p,
            disableTwoHandingAttackPowerBonus: b,
            includeArcaneBonus: W,
            ineffectiveAttributePenalty: D,
          },
          U,
        );
  }
  function $t(
    {
      weapon: e,
      attributes: t,
      remainingAttributePoints: n,
      investmentPriority: d = "equal",
      runeBonuses: l,
      startingMinimums: r,
      investmentOverBudget: P,
      twoHanding: T,
      upgradeLevel: B,
      disableTwoHandingAttackPowerBonus: p,
      includeArcaneBonus: b,
      ineffectiveAttributePenalty: W = 0.4,
    },
    D,
  ) {
    const { attackPower: H, ineffectiveAttributes: J } = D;
    let C, F;
    const c = (i) => Ct({ weapon: e, twoHanding: T, attributes: { ...t, str: i } }).str,
      y = (i) => (p ? i : c(i)),
      $ = (i) =>
        ft({
          weapon: e,
          attributes: i,
          twoHanding: T,
          upgradeLevel: B,
          disableTwoHandingAttackPowerBonus: p,
          includeArcaneBonus: b,
          ineffectiveAttributePenalty: W,
          skipScalingEfficiency: !0,
        }),
      j = !!l && Q.some((i) => l[i] > 0),
      at = vt(l, r),
      g = (i) =>
        (!j && !r) || !i
          ? i
          : {
              stage: i.stage,
              get title() {
                return (
                  (r
                    ? `Starting class prediction floors — entered stats include any active runes; no bonus is added again.
`
                    : `Grafted Rune prediction floors — entered stats already include rune bonuses. No bonus is added again.
`) +
                  Q.filter((a) => !!r || ((l == null ? void 0 : l[a]) ?? 0) > 0)
                    .map((a) => `${a.toUpperCase()} minimum ${at[a]} (entered ${t[a]})`)
                    .join(" · ") +
                  `
Class minimums and rune points cannot be transferred.

` +
                  i.title
                );
              },
            };
    let o;
    const M = () =>
      o ??
      (o = Ht({
        weapon: e,
        invested: t,
        remaining: n ?? 0,
        priority: d,
        runeBonuses: l,
        startingMinimums: r,
        overBudget: P,
        current: D,
        evaluate: $,
      }));
    let S;
    const N = () =>
        S ??
        (S = yt({
          weapon: e,
          attributes: t,
          upgradeLevel: B,
          ineffectiveAttackPowerTypes: D.ineffectiveAttackPowerTypes,
          requirementStrength: c,
          effectiveStrength: y,
          evaluate: (i) => $(i).attackPower,
        })),
      U = (i, a) => {
        if (!i) return;
        let A;
        return {
          stage: i.stage,
          get title() {
            if (A === void 0) {
              const u = a();
              A =
                i.title +
                (u
                  ? `

Unrestricted cap reference:
` + u.title
                  : "");
            }
            return A;
          },
        };
      };
    return {
      ...D,
      evaluateWeaponScenario: (i, a = B, A = !1) =>
        ft({
          weapon: e,
          attributes: { ...t, ...i },
          twoHanding: T,
          upgradeLevel: Math.max(0, Math.min(e.attack.length - 1, Math.trunc(a))),
          disableTwoHandingAttackPowerBonus: p,
          includeArcaneBonus: b,
          ineffectiveAttributePenalty: W,
          skipScalingEfficiency: !0,
          traceContributions: A,
        }),
      getNextPointARGain: (i) => {
        if ((C ?? (C = new Map()), C.has(i))) return C.get(i);
        const a = t[i];
        let A;
        if (Number.isInteger(a) && a >= 1 && a <= 99) {
          const u = V.reduce((k, L) => k + (H[L] ?? 0), 0);
          if (Number.isFinite(u))
            if (a === 99)
              A = { gain: 0, displayedGain: 0, level: a, atLimit: !0, requirementMet: !1 };
            else {
              const k = ft({
                  weapon: e,
                  attributes: { ...t, [i]: a + 1 },
                  twoHanding: T,
                  upgradeLevel: B,
                  disableTwoHandingAttackPowerBonus: p,
                  includeArcaneBonus: b,
                  ineffectiveAttributePenalty: W,
                  skipScalingEfficiency: !0,
                }),
                L = V.reduce((I, z) => I + (k.attackPower[z] ?? 0), 0);
              if (Number.isFinite(L)) {
                const I = L - u;
                A = {
                  gain: Math.abs(I) < 1e-8 ? 0 : I,
                  displayedGain: Math.floor(L + 1e-9) - Math.floor(u + 1e-9),
                  level: a,
                  atLimit: !1,
                  requirementMet: J.includes(i) && !k.ineffectiveAttributes.includes(i),
                };
              }
            }
        }
        return C.set(i, A), A;
      },
      ...(e.sorceryTool || e.incantationTool
        ? {
            getSpellScalingEfficiency: (i) => (
              F ??
                (F = yt({
                  weapon: e,
                  attributes: t,
                  upgradeLevel: B,
                  ineffectiveAttackPowerTypes: D.ineffectiveAttackPowerTypes,
                  requirementStrength: c,
                  effectiveStrength: y,
                  metric: "spell",
                  evaluate: (a) =>
                    ft({
                      weapon: e,
                      attributes: a,
                      twoHanding: T,
                      upgradeLevel: B,
                      disableTwoHandingAttackPowerBonus: p,
                      includeArcaneBonus: b,
                      ineffectiveAttributePenalty: W,
                      skipScalingEfficiency: !0,
                    }).spellScaling,
                })),
              g(n === void 0 ? F(i) : U(M()("spell", i), () => (F == null ? void 0 : F(i))))
            ),
          }
        : {}),
      getScalingEfficiency: (i, a) =>
        g(n === void 0 ? N()(i, a) : U(M()("ar", i, a), () => N()(i, a))),
    };
  }
  function jt(e, t) {
    const {
      attributes: n,
      investedAttributes: d,
      remainingAttributePoints: l,
      investmentPriority: r,
      runeBonuses: P,
      startingMinimums: T,
      investmentOverBudget: B,
      twoHanding: p,
      regularUpgradeLevel: b,
      specialUpgradeLevel: W,
      maxSpecialUpgradeLevel: D,
      disableTwoHandingAttackPowerBonus: H,
      includeArcaneBonus: J,
      ineffectiveAttributePenalty: C,
    } = t;
    return {
      weapon: e,
      attributes: n,
      investedAttributes: d,
      remainingAttributePoints: l,
      investmentPriority: r,
      runeBonuses: P,
      startingMinimums: T,
      investmentOverBudget: B,
      twoHanding: p,
      disableTwoHandingAttackPowerBonus: H,
      includeArcaneBonus: J,
      ineffectiveAttributePenalty: C,
      upgradeLevel: e.attack.length - 1 === D ? W : Math.min(b, e.attack.length - 1),
    };
  }
  function Ut(e, t) {
    return ft({ ...jt(e, t), skipScalingEfficiency: !0 });
  }
  const St = self;
  let Lt = [],
    rt;
  St.onmessage = ({ data: e }) => {
    if (e.kind === "init") {
      (rt = void 0), (Lt = e.weapons);
      return;
    }
    if (e.kind === "cancel") {
      rt === e.id && (rt = void 0);
      return;
    }
    rt = e.id;
    const { id: t, indices: n, scenario: d } = e,
      l = [];
    let r = 0;
    function P() {
      if (rt === t)
        try {
          const T = performance.now(),
            B = Math.min(n.length, l.length + 256);
          for (let p = l.length; p < B; p++) l.push(Ut(Lt[n[p]], d));
          (r += performance.now() - T),
            l.length < n.length
              ? setTimeout(P, 0)
              : ((rt = void 0), St.postMessage({ id: t, ok: !0, results: l, computeMs: r }));
        } catch (T) {
          (rt = void 0),
            St.postMessage({ id: t, ok: !1, message: T instanceof Error ? T.message : String(T) });
        }
    }
    P();
  };
})();
