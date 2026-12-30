(function () {
  "use strict";
  const W = ["str", "dex", "int", "fai", "arc"],
    Rt = { str: 8, dex: 10, int: 7, fai: 6, arc: 6 };
  function Pt(t, e = Rt) {
    const s = { ...e };
    for (const i of W) s[i] += (t == null ? void 0 : t[i]) ?? 0;
    return s;
  }
  const j = {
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
    et = [j.PHYSICAL, j.MAGIC, j.FIRE, j.LIGHTNING, j.HOLY],
    Gt = [j.POISON, j.SCARLET_ROT, j.BLEED, j.FROST, j.SLEEP, j.MADNESS, j.DEATH_BLIGHT];
  [...et, ...Gt];
  const ut = 1e-8,
    it = 99,
    Mt = 5,
    te = 1,
    jt = 1,
    Ut = 2;
  function qt(t) {
    return t <= ut
      ? "capped"
      : t + ut >= Ut
      ? "efficient"
      : t + ut >= jt
      ? "diminishing"
      : "severe";
  }
  const ee = (t) => Math.floor(t + 1e-9),
    ne = {
      efficient: "Efficient scaling",
      diminishing: "Diminishing returns",
      severe: "Severe diminishing returns",
      capped: "Hard capped",
    };
  function se(t, e) {
    const { values: s, displayed: i, min: o } = t;
    if (e < o || e > it || !Number.isFinite(s[e])) return;
    let a = o;
    for (let r = o; r < it; r++) s[r + 1] - s[r] > ut && (a = r + 1);
    let P = a;
    const b = Math.min(Mt, it - o);
    if (b > 0) {
      let r = o - 1;
      for (let M = o; M + b <= it; M++) s[M + b] - s[M] + ut >= te * b && (r = M);
      r < it - b && (P = Math.min(a, Math.max(o, r + 1)));
    }
    const S = [];
    for (let r = o; r < a; r++) {
      const M = Math.min(a, r + Mt),
        B = Math.max(0, (s[M] - s[r]) / (M - r));
      S[r] = B + ut >= Ut ? 0 : B + ut >= jt ? 1 : 2;
    }
    const y = [],
      C = [],
      I = [];
    for (let r = o; r < a; r++) {
      let M = S[r];
      for (let Y = r + 1; Y < Math.min(a, r + Mt); Y++) M = Math.min(M, S[Y]);
      y[r] = M;
      const B = y[r - 1] ?? 0;
      M >= 1 && B < 1 && C.push(r), M >= 2 && B < 2 && I.push(r);
    }
    const w = Math.min(a, e + Mt),
      z = w > e ? (s[w] - s[e]) / (w - e) : 0,
      Q = e >= a ? "capped" : z <= ut ? "severe" : qt(z);
    let A = s[e],
      $ = i[e];
    for (let r = e + 1; r <= it; r++) (A = Math.max(A, s[r])), ($ = Math.max($, i[r]));
    return {
      stage: Q,
      next: e === it ? 0 : s[e + 1] - s[e],
      remaining: Math.max(0, A - s[e]),
      soft: C,
      severe: I,
      hard: a,
      practical: P,
      displayedNext: e === it ? 0 : i[e + 1] - i[e],
      displayedRemaining: Math.max(0, $ - i[e]),
    };
  }
  function zt(t, e, s) {
    const i = Math.min(it, e + Math.max(0, Math.trunc(s)));
    let o = 0,
      a = 0;
    for (let P = e + 1; P <= i; P++) {
      const b = t[P] - t[e];
      Number.isFinite(b) && ((a = Math.max(a, b)), P - e <= Mt && (o = Math.max(o, b / (P - e))));
    }
    return { rate: o, potential: a, end: i };
  }
  function Yt(t, e, s = t) {
    return t <= ut || e <= ut ? "capped" : qt(s);
  }
  function Kt(t) {
    const {
        weapon: e,
        attributes: s,
        upgradeLevel: i,
        ineffectiveAttackPowerTypes: o,
        requirementStrength: a,
        effectiveStrength: P,
        evaluate: b,
        metric: S = "ar",
        remainingAttributePoints: y,
      } = t,
      C = S === "spell",
      I = C ? "spell scaling" : "AR",
      w = new Map(),
      z = new Map(),
      Q = new Map();
    function A(v, d) {
      const G = v + ":" + d;
      let O = Q.get(G);
      return O || ((O = b({ ...s, [v]: d })), Q.set(G, O)), O;
    }
    function $(v, d) {
      var ct, Z;
      const G = v + ":" + d;
      if (w.has(G)) return w.get(G);
      if ((w.set(G, void 0), o.includes(v))) return;
      const O = C ? 100 : e.attack[i][v] ?? 0,
        q = (ct = e.attackElementCorrect[v]) == null ? void 0 : ct[d],
        U = e.attributeScaling[i][d] ?? 0,
        c = e.attributeScaling[0][d] ?? 0,
        f = q === !0 ? U : q && c ? (q * U) / c : 0;
      if (!O || !f || !Number.isFinite(f)) return;
      const L = e.requirements[d] ?? 0;
      let p = Math.max(1, Rt[d]);
      for (; p < it && (d === "str" ? a(p) : p) < L; ) p++;
      const _ = e.calcCorrectGraphs[v];
      if (!_) return;
      const F = [],
        R = Object.keys(((Z = e.attackElementInfluence) == null ? void 0 : Z[v]) ?? {}).length > 0;
      for (let H = p; H <= it; H++)
        if (
          ((F[H] = R ? A(d, H)[v] ?? 0 : O * f * _[d === "str" ? P(H) : H]), !Number.isFinite(F[H]))
        )
          return;
      if (!R && _.every((H) => Math.abs(H - _[1]) <= ut)) return;
      const J = s[d];
      if (!Number.isFinite(F[J])) return;
      const X = A(d, J)[v];
      if (X === void 0 || !Number.isFinite(X)) return;
      const gt = X - (C ? 0 : O) - F[J],
        st = [];
      for (let H = p; H <= it; H++) st[H] = ee(F[H] + gt);
      const V = { values: F, displayed: st, min: p };
      return w.set(G, V), V;
    }
    const r = new Map();
    function M(v) {
      if (r.has(v)) return r.get(v);
      r.set(v, void 0);
      const d = et.map((c) => $(c, v)).filter((c) => c !== void 0);
      if (!d.length) return;
      const G = Math.max(...d.map((c) => c.min)),
        O = [];
      for (let c = G; c <= it; c++) O[c] = d.reduce((f, L) => f + L.values[c], 0);
      const q = [];
      for (let c = G; c <= it; c++) q[c] = d.reduce((f, L) => f + L.displayed[c], 0);
      const U = { values: O, displayed: q, min: G };
      return r.set(v, U), U;
    }
    function B(v, d) {
      const G = (q) => (q >= 0 ? "+" : "") + q.toFixed(2),
        O = ne[d.stage];
      return (
        v.toUpperCase() +
        " " +
        s[v] +
        ": " +
        O +
        `
Next point: ` +
        G(d.next) +
        " " +
        I +
        " (" +
        (d.displayedNext >= 0 ? "+" : "") +
        d.displayedNext +
        ` displayed)
Remaining potential: ` +
        d.remaining.toFixed(2) +
        " " +
        I +
        " (" +
        d.displayedRemaining +
        ` displayed)
Estimated soft caps: ` +
        (d.soft.join(", ") || "none") +
        `
Severe diminishing returns: ` +
        (d.severe.join(", ") || "none") +
        `
Practical threshold: ` +
        d.practical +
        (d.practical === d.hard ? " (no earlier practical threshold)" : "") +
        `
Mathematical hard cap: ` +
        d.hard +
        (d.hard === it ? " (stat limit)" : "")
      );
    }
    const Y = new Map();
    function ot(v) {
      const d = C ? String(v) : "total AR",
        G = Y.get(d);
      if (G) return G;
      const O = new Map();
      let q = 0;
      if (y !== void 0 && y > 0)
        for (const c of W) {
          const f = C && v !== void 0 ? $(v, c) : M(c);
          if (!f) continue;
          const L = zt(f.values, s[c], y).rate;
          O.set(c, L), (q = Math.max(q, L));
        }
      const U = { rates: O, bestRate: q };
      return Y.set(d, U), U;
    }
    return (v, d) => {
      const G = String(v) + ":" + String(d);
      if (z.has(G)) return z.get(G);
      if (
        (z.set(G, void 0),
        (C && (v === void 0 || !(e.sorceryTool || e.incantationTool))) ||
          (v !== void 0 && (!et.includes(v) || o.includes(v))) ||
          (v === void 0 && o.some((p) => et.includes(p))))
      )
        return;
      const O = [],
        { rates: q, bestRate: U } = ot(v);
      for (const p of d ? [d] : W) {
        const _ = v === void 0 ? M(p) : $(v, p);
        if (!_) continue;
        const F = se(_, s[p]);
        if (F)
          if (y === void 0) O.push({ attribute: p, analysis: F });
          else {
            const R = zt(_.values, s[p], y),
              J = R.rate > ut ? q.get(p) ?? R.rate : 0;
            O.push({ attribute: p, analysis: F, budget: R, rankRate: J });
          }
      }
      if (!O.length) return;
      y !== void 0
        ? O.sort((p, _) => (_.rankRate ?? 0) - (p.rankRate ?? 0))
        : O.sort(
            (p, _) =>
              +(p.analysis.stage === "capped") - +(_.analysis.stage === "capped") ||
              _.analysis.next - p.analysis.next ||
              _.analysis.remaining - p.analysis.remaining,
          );
      const c = O[0];
      let f;
      const L = {
        stage: y === void 0 ? c.analysis.stage : Yt(c.rankRate ?? 0, U),
        get title() {
          return (
            f ??
            (f =
              (d && !C
                ? "Total weapon AR"
                : (C ? "This spell scaling type" : "This damage type") +
                  (O.length > 1
                    ? (y === void 0
                        ? " — colour follows best uncapped stat (if any): "
                        : " — best affordable contributing stat (if any): ") +
                      c.attribute.toUpperCase()
                    : "")) +
              (y === void 0
                ? ""
                : `

Budget mode — ` +
                  y +
                  ` point(s) available.
` +
                  (y === 0
                    ? "No affordable investment. Grey is budget exhaustion, not necessarily a hard cap."
                    : "Colour uses numerical gain per point: green ≥2, yellow ≥1 and below 2, orange above 0 and below 1. Grey = no positive short-window gain.") +
                  `
` +
                  O.map((p) => {
                    var _, F, R;
                    return (
                      p.attribute.toUpperCase() +
                      ": affordable average " +
                      (((_ = p.budget) == null ? void 0 : _.rate) ?? 0).toFixed(2) +
                      " " +
                      I +
                      "/point; ranking rate " +
                      (p.rankRate ?? 0).toFixed(2) +
                      " " +
                      (C ? "spell scaling" : "total AR") +
                      "/point; single-stat affordable gain up to +" +
                      (((F = p.budget) == null ? void 0 : F.potential) ?? 0).toFixed(2) +
                      " (through effective " +
                      ((R = p.budget) == null ? void 0 : R.end) +
                      ")."
                    );
                  }).join(`
`) +
                  `
Each estimate spends the same shared pool separately; do not add them together. Not a globally optimal allocation. Unrestricted cap reference below:`) +
              `

` +
              O.map((p) => B(p.attribute, p.analysis)).join(`

`) +
              `

Soft caps: sustained 5-point unrounded ` +
              I +
              ` gains below 2 or below 1 per point. Positive gains are not hard capped.
Practical threshold: no later full 5-point window averages at least 1 marginal ` +
              I +
              " per point (before rounding; displayed gains shown separately).")
          );
        },
      };
      return z.set(G, L), L;
    };
  }
  const vt = [
    [j.POISON, "poison", "Poison"],
    [j.SCARLET_ROT, "rot", "Scarlet rot"],
    [j.BLEED, "bleed", "Blood loss"],
    [j.FROST, "frost", "Frost"],
    [j.SLEEP, "sleep", "Sleep"],
    [j.MADNESS, "madness", "Madness"],
    [j.DEATH_BLIGHT, "deathBlight", "Death blight"],
  ];
  function Tt(t, e) {
    return Gt.filter((s) => {
      var i;
      return (((i = t.attack[e]) == null ? void 0 : i[s]) ?? 0) > 0;
    });
  }
  function ie(t, e) {
    return Tt(t, e).length > 0;
  }
  function re(t, e, s = !0) {
    var o, a, P;
    const i = {};
    for (const [b, S] of vt)
      (((o = t.attack[e.upgradeLevel]) == null ? void 0 : o[b]) ?? 0) > 0 &&
        (i[S] = s
          ? ((a = e.effectiveStatusBuildup) == null ? void 0 : a[b]) ?? e.attackPower[b] ?? 0
          : ((P = e.nativeStatusBuildup) == null ? void 0 : P[b]) ?? e.attackPower[b] ?? 0);
    return i;
  }
  function ae(t, e, s) {
    return (
      !s ||
      !t.statusAdditionalCalcCorrectGraph ||
      Tt(t, e).every((i) =>
        Object.entries(t.attackElementCorrect[i] ?? {}).every(
          ([o, a]) => o === "arc" || !a || !t.attributeScaling[e][o],
        ),
      )
    );
  }
  function oe(t, e, s, i) {
    return Tt(t, e).some((o) => {
      var a;
      return (
        !!((a = t.attackElementCorrect[o]) != null && a[s]) ||
        (s === "arc" && i && !!t.statusAdditionalCalcCorrectGraph)
      );
    });
  }
  const ce = {
    equal: "Equal priority",
    ar: "AR priority",
    spell: "Spell scaling priority",
    status: "Status buildup",
    arStatus: "Status buildup",
  };
  function le(t, e, s, i = !1) {
    return t === "arStatus"
      ? e && i
        ? t
        : i
        ? "status"
        : e
        ? "ar"
        : "equal"
      : (t === "status" && !i) || (t === "ar" && !e) || (t === "spell" && !s)
      ? "equal"
      : t;
  }
  function wt(t, e) {
    const s = ie(t, e.upgradeLevel);
    return {
      ar: et.some((i) => (e.baseAttackPower[i] ?? 0) > 0),
      spell: !!(t.sorceryTool || t.incantationTool),
      ...(s ? { status: !0 } : {}),
    };
  }
  function _t(t, e, s, i) {
    let o = le(t, e, s, i);
    return (
      !e && !s && i && (o = "status"),
      {
        priority: o,
        useAR: e && (o === "arStatus" || o === "ar" || o === "equal"),
        useSpell: s && (o === "spell" || o === "equal"),
        useStatus: i && (o === "status" || o === "arStatus"),
      }
    );
  }
  const at = 1e-8,
    ue = 5,
    fe = 5,
    xt = (t) => W.reduce((e, s) => e + t[s], 0),
    Et = (t) => et.reduce((e, s) => e + (t.attackPower[s] ?? 0), 0),
    kt = (t) => W.map((e) => t[e]).join(":");
  function de(t) {
    const {
        weapon: e,
        invested: s,
        runeBonuses: i,
        startingMinimums: o,
        current: a,
        remaining: P,
        overBudget: b,
        evaluate: S,
      } = t,
      { ar: y, spell: C, status: I } = wt(e, a),
      { priority: w, useAR: z, useSpell: Q, useStatus: A } = _t(t.priority, y, C, !!I),
      $ = A ? Tt(e, a.upgradeLevel) : [],
      r = [...(e.sorceryTool ? [j.MAGIC] : []), ...(e.incantationTool ? [j.HOLY] : [])],
      M = Et(a),
      B = (l) => l.reduce((h, N) => h + N, 0) / Math.max(1, l.length);
    function Y(l) {
      const h = [];
      return (
        z && h.push(Et(l)),
        Q && h.push(B(r.map((N) => l.spellScaling[N] ?? 0))),
        A &&
          h.push(
            B(
              $.map((N) => {
                var T;
                return (
                  ((T = l.effectiveStatusBuildup) == null ? void 0 : T[N]) ?? l.attackPower[N] ?? 0
                );
              }),
            ) / 0.5,
          ),
        z && A ? h.reduce((N, T) => N + T, 0) : B(h)
      );
    }
    const ot = Y(a);
    function v(l) {
      return Y(l) - ot;
    }
    function d(l, h) {
      return Math.max(0, Y(l) - Y(h));
    }
    const G = xt(s) + Math.max(0, P),
      O = Pt(i, o),
      q = W.some((l) => s[l] < O[l]),
      U = { stats: s, result: a, score: 0, depth: 0, rate: 0 },
      c = new Map(),
      f = new Map([[kt(s), a]]);
    function L(l) {
      const h = kt(l);
      let N = f.get(h);
      return N || ((N = S(l)), f.set(h, N)), N;
    }
    const p = new Map(),
      _ = new Map();
    let F,
      R,
      J = 0;
    const X = (l, h) =>
      !h || l.rate > h.rate + at || (Math.abs(l.rate - h.rate) <= at && l.score > h.score + at);
    function gt(l) {
      if (l.score <= at || l.result.ineffectiveAttributes.length) return;
      X(l, R) && (R = l), (J = Math.max(J, l.rate));
      const h = W.filter((x) => l.stats[x] > s[x]),
        N = new Map(),
        T = new Map();
      for (const x of h) {
        const n = h.length === 1 ? a : L({ ...l.stats, [x]: s[x] }),
          u = h.length === 1 ? l.rate : (l.score - v(n)) / (l.stats[x] - s[x]),
          m = Math.max(0, Math.min(l.rate, u)),
          k = Math.min(
            d(l.result, a) / l.depth,
            d(l.result, n) / (h.length === 1 ? l.depth : l.stats[x] - s[x]),
          );
        N.set(x, m), T.set(x, k);
        const g = c.get(x);
        m > at &&
          (!g || m > g.rate + at || (Math.abs(m - g.rate) <= at && X(l, g.candidate))) &&
          c.set(x, { candidate: l, rate: m, absoluteRate: k });
      }
      for (const x of et) {
        const n = Math.max(
          0,
          ...h
            .filter((E) => {
              var D;
              return !!((D = e.attackElementCorrect[x]) != null && D[E]);
            })
            .map((E) => N.get(E) ?? 0),
        );
        if (n <= at) continue;
        const u = Math.max(
            0,
            ...h
              .filter((E) => {
                var D;
                return !!((D = e.attackElementCorrect[x]) != null && D[E]);
              })
              .map((E) => T.get(E) ?? 0),
          ),
          m = (E, D) => {
            const tt = E.get(x),
              nt = Math.min(u, D / l.depth);
            (!tt || n > tt.rate + at || (Math.abs(n - tt.rate) <= at && X(l, tt.candidate))) &&
              E.set(x, { candidate: l, rate: n, absoluteRate: nt });
          },
          k = (l.result.attackPower[x] ?? 0) - (a.attackPower[x] ?? 0),
          g = (l.result.spellScaling[x] ?? 0) - (a.spellScaling[x] ?? 0);
        k > at && m(p, k), C && g > at && m(_, g);
      }
      Et(l.result) > M + at && X(l, F) && (F = l);
    }
    let st = !1;
    function V() {
      if (st || ((st = !0), b || q || (!y && !C && !I))) return;
      const l = W.filter(
        (T) =>
          (e.requirements[T] ?? 0) > 0 ||
          et.some((x) => {
            var n;
            return (
              ((y && (a.baseAttackPower[x] ?? 0) > 0) || C) &&
              !!((n = e.attackElementCorrect[x]) != null && n[T]) &&
              !!e.attributeScaling[a.upgradeLevel][T]
            );
          }) ||
          (A &&
            ($.some((x) => {
              var n;
              return !!((n = e.attackElementCorrect[x]) != null && n[T]);
            }) ||
              (T === "arc" && !!e.statusAdditionalCalcCorrectGraph))),
      );
      let h = [U];
      const N = new Set([kt(s)]);
      for (let T = 1; T <= ue && h.length; T++) {
        const x = [],
          n = (u) => {
            const m = kt(u);
            if (N.has(m)) return;
            N.add(m);
            const k = L(u);
            if (k.ineffectiveAttributes.some((D) => !a.ineffectiveAttributes.includes(D))) return;
            const g = v(k);
            if (!Number.isFinite(g)) return;
            const E = { stats: u, result: k, score: g, depth: T, rate: g / T };
            gt(E), x.push(E);
          };
        for (const u of h)
          for (const m of l) {
            if (u.stats[m] < s[m] || u.stats[m] >= 99) continue;
            const k = { ...u.stats, [m]: u.stats[m] + 1 };
            xt(k) <= G && n(k);
            for (const g of W)
              g !== m && u.stats[g] <= s[g] && u.stats[g] > O[g] && n({ ...k, [g]: k[g] - 1 });
          }
        x.sort(
          (u, m) =>
            u.result.ineffectiveAttributes.length - m.result.ineffectiveAttributes.length ||
            m.score - u.score,
        ),
          (h = x.slice(0, fe));
      }
      f.clear();
    }
    const ct = A
        ? ce[w]
        : z && Q
        ? "Equal priority (average AR and casting gains)"
        : z
        ? "AR priority"
        : Q
        ? "Spell scaling priority"
        : "No applicable objective",
      Z = (l) => (l >= 0 ? "+" : "") + l.toFixed(2),
      H = (l) => {
        const h = W.filter((T) => l.stats[T] !== s[T])
            .map((T) => `${T.toUpperCase()} ${s[T]} → ${l.stats[T]}`)
            .join(", "),
          N = r
            .map(
              (T) =>
                `${T === j.MAGIC ? "Sorcery" : "Incantation"}: ${Z(
                  (l.result.spellScaling[T] ?? 0) - (a.spellScaling[T] ?? 0),
                )}`,
            )
            .join("; ");
        return `${h}
AR: ${Z(Et(l.result) - M)}${N ? " · " + N : ""}${$.map((T) => {
          var x, n, u;
          return (
            " · " +
            (((x = vt.find(([m]) => m === T)) == null ? void 0 : x[2]) ?? T) +
            ": " +
            Z(
              (((n = l.result.effectiveStatusBuildup) == null ? void 0 : n[T]) ??
                l.result.attackPower[T] ??
                0) -
                (((u = a.effectiveStatusBuildup) == null ? void 0 : u[T]) ?? a.attackPower[T] ?? 0),
            )
          );
        }).join("")}
Objective: ${Z(l.score)} units (${Z(l.rate)} per move); ${l.depth} move(s), ${
          xt(l.stats) - xt(s)
        } new point(s).`;
      },
      ft = new Map();
    return (l, h, N) => {
      if (
        (l === "spell" && (!C || h === void 0 || !et.includes(h))) ||
        (l === "ar" && h !== void 0 && (!et.includes(h) || !(a.baseAttackPower[h] ?? 0))) ||
        (l === "ar" && h === void 0 && N === void 0 && !y) ||
        (N &&
          !e.attributeScaling[a.upgradeLevel][N] &&
          !(A && N === "arc" && e.statusAdditionalCalcCorrectGraph)) ||
        (h !== void 0 && a.ineffectiveAttackPowerTypes.includes(h)) ||
        (l === "ar" &&
          !N &&
          h === void 0 &&
          a.ineffectiveAttackPowerTypes.some((E) => et.includes(E)))
      )
        return;
      V();
      const T = `${l}:${h}:${N}`,
        x = ft.get(T);
      if (x) return x;
      const n = N ? c.get(N) : h !== void 0 ? (l === "spell" ? _ : p).get(h) : void 0,
        u = N || h !== void 0 ? (n == null ? void 0 : n.candidate) : A ? R : F,
        m =
          (n == null ? void 0 : n.absoluteRate) ??
          (u ? (A ? d(u.result, a) : Math.min(d(u.result, a), Et(u.result) - M)) / u.depth : 0);
      let k;
      const g = {
        stage: Yt((n == null ? void 0 : n.rate) ?? (u == null ? void 0 : u.rate) ?? 0, J, m),
        get title() {
          return k !== void 0
            ? k
            : (k =
                `${ct} — joint investment guidance
${P} point(s) available. ${
                  q
                    ? o
                      ? "Entered stats below class/rune-adjusted minimum; correct them before searching."
                      : "Entered stats below rune-adjusted minimum; correct them before searching."
                    : b
                    ? "Current allocation exceeds budget; reduce invested stats first."
                    : "Both spending and transfers are checked together."
                }
` +
                (u
                  ? `Best found improving plan for this cell:
${H(u)}`
                  : "No improving plan for this cell found within the search. Grey is not necessarily a hard cap.") +
                (R
                  ? `

Best overall plan found:
${H(R)}`
                  : `
No improving legal allocation found within the search.`) +
                `

Colours use unrounded numerical gain per move: green ≥2, yellow ≥1 and below 2, orange above 0 and below 1. Grey means no improving plan found, not necessarily a hard cap. For status objectives, 0.5 effective buildup equals one guidance unit; combined guidance adds AR and buildup units (optimizer balances normalized progress separately). Equal retains its AR/casting average. Dual casting and multiple statuses are averaged within their channel. One move spends or transfers one point. The bounded five-move search is guidance, not a proof of global optimality.` +
                (n
                  ? `
Conditional ranking rate: ${Z(n.rate)} units per move (limited by its own contribution).`
                  : "") +
                `
Numerical return: ${m.toFixed(2)} unrounded unit(s) per move.`);
        },
      };
      return ft.set(T, g), g;
    };
  }
  const Ct = {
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
  function Dt({ twoHanding: t = !1, weapon: e, attributes: s }) {
    let i = t;
    return (
      e.paired && (i = !1),
      (e.weaponType === Ct.LIGHT_BOW ||
        e.weaponType === Ct.BOW ||
        e.weaponType === Ct.GREATBOW ||
        e.weaponType === Ct.BALLISTA) &&
        (i = !0),
      i ? { ...s, str: Math.floor(s.str * 1.5) } : s
    );
  }
  function yt({
    weapon: t,
    attributes: e,
    investedAttributes: s = e,
    remainingAttributePoints: i,
    investmentPriority: o,
    runeBonuses: a,
    startingMinimums: P,
    investmentOverBudget: b,
    twoHanding: S,
    upgradeLevel: y,
    disableTwoHandingAttackPowerBonus: C,
    includeArcaneBonus: I,
    ineffectiveAttributePenalty: w = 0.4,
    skipScalingEfficiency: z = !1,
    traceContributions: Q = !1,
  }) {
    var c;
    const A = Dt({ twoHanding: S, weapon: t, attributes: e }),
      $ = Object.entries(t.requirements)
        .filter(([f, L]) => A[f] < L)
        .map(([f]) => f),
      r = Q ? {} : void 0,
      M = [],
      B = {},
      Y = {},
      ot = {},
      v = {},
      d = {},
      G = {},
      O = {},
      q = t.stability ? t.stability[y] : 0;
    for (const f of [...et, ...Gt]) {
      const L = et.includes(f);
      O[f] = t.guardCutRate[y][f];
      const p = t.attack[y][f] ?? 0,
        _ = t.attackElementCorrect[f] ?? {},
        F = ((c = t.attackElementInfluence) == null ? void 0 : c[f]) ?? {},
        R = L && Object.keys(F).length > 0;
      let J = 0,
        X = 1;
      const gt = L && $.some((st) => _[st]);
      if ((gt && R && M.push(f), gt && !R)) (X = 1 - w), M.push(f);
      else {
        const st = !C && L ? A : e;
        for (const V of W) {
          const ct = X,
            Z = _[V];
          if (Z) {
            let H;
            if (
              (Z === !0
                ? (H = t.attributeScaling[y][V] ?? 0)
                : (H = (Z * (t.attributeScaling[y][V] ?? 0)) / (t.attributeScaling[0][V] ?? 0)),
              R)
            ) {
              const ft = F[V] ?? 1,
                l = H ? t.calcCorrectGraphs[f][st[V]] * H : 0,
                h = $.includes(V) ? (1 - w) * ft - 1 : ft - 1 + l * ft;
              (X += h), (J = Math.min(J, h));
            } else H && (X += t.calcCorrectGraphs[f][st[V]] * H);
          }
          if (r && L) {
            const H = r[f] ?? (r[f] = {});
            H[V] = (X - ct) * p;
          }
        }
      }
      if ((R && (X = Math.max(X, 1 + J)), p && ((B[f] = p), (Y[f] = p * X), !L))) {
        const st =
            I && t.statusAdditionalCalcCorrectGraph
              ? 100 * t.statusAdditionalCalcCorrectGraph[A.arc]
              : 1,
          V = Y[f];
        ot[f] = V;
        const ct = V * st;
        (v[f] = ct), (Y[f] = ct);
      }
      L && (t.sorceryTool || t.incantationTool) && (G[f] = 100 * X), (d[f] = (X - 1) * 100);
    }
    const U = {
      ...(i === void 0 ? {} : { remainingAttributePoints: i }),
      attributeARContributions: r,
      evaluateWeaponScenario: void 0,
      getNextPointARGain: void 0,
      getScalingEfficiency: void 0,
      attributeBonusMultipliers: t.attributeBonuses
        ? {
            poise: t.attributeBonuses.poise[Math.max(1, Math.min(99, Math.trunc(s.str)))] ?? 1,
            critical:
              t.attributeBonuses.critical[Math.max(1, Math.min(99, Math.trunc(s.dex)))] ?? 1,
            staminaCost:
              t.attributeBonuses.staminaCost[Math.max(1, Math.min(99, Math.trunc(s.dex)))] ?? 1,
          }
        : void 0,
      upgradeLevel: y,
      baseAttackPower: B,
      scalingPercent: d,
      attackPower: Y,
      nativeStatusBuildup: ot,
      effectiveStatusBuildup: v,
      guardCutRate: O,
      stability: q,
      spellScaling: G,
      ineffectiveAttributes: $,
      ineffectiveAttackPowerTypes: M,
    };
    return z
      ? U
      : me(
          {
            weapon: t,
            attributes: e,
            investedAttributes: s,
            remainingAttributePoints: i,
            investmentPriority: o,
            runeBonuses: a,
            startingMinimums: P,
            investmentOverBudget: b,
            twoHanding: S,
            upgradeLevel: y,
            disableTwoHandingAttackPowerBonus: C,
            includeArcaneBonus: I,
            ineffectiveAttributePenalty: w,
          },
          U,
        );
  }
  function me(
    {
      weapon: t,
      attributes: e,
      remainingAttributePoints: s,
      investmentPriority: i = "equal",
      runeBonuses: o,
      startingMinimums: a,
      investmentOverBudget: P,
      twoHanding: b,
      upgradeLevel: S,
      disableTwoHandingAttackPowerBonus: y,
      includeArcaneBonus: C,
      ineffectiveAttributePenalty: I = 0.4,
    },
    w,
  ) {
    const { attackPower: z, ineffectiveAttributes: Q } = w;
    let A, $;
    const r = (c) => Dt({ weapon: t, twoHanding: b, attributes: { ...e, str: c } }).str,
      M = (c) => (y ? c : r(c)),
      B = (c) =>
        yt({
          weapon: t,
          attributes: c,
          twoHanding: b,
          upgradeLevel: S,
          disableTwoHandingAttackPowerBonus: y,
          includeArcaneBonus: C,
          ineffectiveAttributePenalty: I,
          skipScalingEfficiency: !0,
        }),
      Y = !!o && W.some((c) => o[c] > 0),
      ot = Pt(o, a),
      v = (c) =>
        (!Y && !a) || !c
          ? c
          : {
              stage: c.stage,
              get title() {
                return (
                  (a
                    ? `Starting class prediction floors — entered stats include any active runes; no bonus is added again.
`
                    : `Grafted Rune prediction floors — entered stats already include rune bonuses. No bonus is added again.
`) +
                  W.filter((f) => !!a || ((o == null ? void 0 : o[f]) ?? 0) > 0)
                    .map((f) => `${f.toUpperCase()} minimum ${ot[f]} (entered ${e[f]})`)
                    .join(" · ") +
                  `
Class minimums and rune points cannot be transferred.

` +
                  c.title
                );
              },
            };
    let d;
    const G = () =>
      d ??
      (d = de({
        weapon: t,
        invested: e,
        remaining: s ?? 0,
        priority: i,
        runeBonuses: o,
        startingMinimums: a,
        overBudget: P,
        current: w,
        evaluate: B,
      }));
    let O;
    const q = () =>
        O ??
        (O = Kt({
          weapon: t,
          attributes: e,
          upgradeLevel: S,
          ineffectiveAttackPowerTypes: w.ineffectiveAttackPowerTypes,
          requirementStrength: r,
          effectiveStrength: M,
          evaluate: (c) => B(c).attackPower,
        })),
      U = (c, f) => {
        if (!c) return;
        let L;
        return {
          stage: c.stage,
          get title() {
            if (L === void 0) {
              const p = f();
              L =
                c.title +
                (p
                  ? `

Unrestricted cap reference:
` + p.title
                  : "");
            }
            return L;
          },
        };
      };
    return {
      ...w,
      evaluateWeaponScenario: (c, f = S, L = !1) =>
        yt({
          weapon: t,
          attributes: { ...e, ...c },
          twoHanding: b,
          upgradeLevel: Math.max(0, Math.min(t.attack.length - 1, Math.trunc(f))),
          disableTwoHandingAttackPowerBonus: y,
          includeArcaneBonus: C,
          ineffectiveAttributePenalty: I,
          skipScalingEfficiency: !0,
          traceContributions: L,
        }),
      getNextPointARGain: (c) => {
        if ((A ?? (A = new Map()), A.has(c))) return A.get(c);
        const f = e[c];
        let L;
        if (Number.isInteger(f) && f >= 1 && f <= 99) {
          const p = et.reduce((_, F) => _ + (z[F] ?? 0), 0);
          if (Number.isFinite(p))
            if (f === 99)
              L = { gain: 0, displayedGain: 0, level: f, atLimit: !0, requirementMet: !1 };
            else {
              const _ = yt({
                  weapon: t,
                  attributes: { ...e, [c]: f + 1 },
                  twoHanding: b,
                  upgradeLevel: S,
                  disableTwoHandingAttackPowerBonus: y,
                  includeArcaneBonus: C,
                  ineffectiveAttributePenalty: I,
                  skipScalingEfficiency: !0,
                }),
                F = et.reduce((R, J) => R + (_.attackPower[J] ?? 0), 0);
              if (Number.isFinite(F)) {
                const R = F - p;
                L = {
                  gain: Math.abs(R) < 1e-8 ? 0 : R,
                  displayedGain: Math.floor(F + 1e-9) - Math.floor(p + 1e-9),
                  level: f,
                  atLimit: !1,
                  requirementMet: Q.includes(c) && !_.ineffectiveAttributes.includes(c),
                };
              }
            }
        }
        return A.set(c, L), L;
      },
      ...(t.sorceryTool || t.incantationTool
        ? {
            getSpellScalingEfficiency: (c) => (
              $ ??
                ($ = Kt({
                  weapon: t,
                  attributes: e,
                  upgradeLevel: S,
                  ineffectiveAttackPowerTypes: w.ineffectiveAttackPowerTypes,
                  requirementStrength: r,
                  effectiveStrength: M,
                  metric: "spell",
                  evaluate: (f) =>
                    yt({
                      weapon: t,
                      attributes: f,
                      twoHanding: b,
                      upgradeLevel: S,
                      disableTwoHandingAttackPowerBonus: y,
                      includeArcaneBonus: C,
                      ineffectiveAttributePenalty: I,
                      skipScalingEfficiency: !0,
                    }).spellScaling,
                })),
              v(s === void 0 ? $(c) : U(G()("spell", c), () => ($ == null ? void 0 : $(c))))
            ),
          }
        : {}),
      getScalingEfficiency: (c, f) =>
        v(s === void 0 ? q()(c, f) : U(G()("ar", c, f), () => q()(c, f))),
    };
  }
  const Bt = { ar: 1, spell: 1, status: 0.1 };
  function ge(t) {
    const e = t && typeof t == "object" ? t : {},
      s = (i, o) =>
        typeof i == "number" && Number.isFinite(i)
          ? Math.max(0.05, Math.min(10, Math.round(i * 20) / 20))
          : o;
    return { ar: s(e.ar, Bt.ar), spell: s(e.spell, Bt.spell), status: s(e.status, Bt.status) };
  }
  function Vt(t) {
    return t.useStatus && !t.useAR && !t.useSpell;
  }
  function pe(t, e, s) {
    const i = (a) => a.reduce((P, b) => P + b, 0) / Math.max(1, a.length),
      o = [];
    return (
      e.useAR && o.push(t.ar / s.ar),
      e.useSpell &&
        o.push(i([t.sorcery, t.incantation].filter((a) => a !== void 0).map((a) => a / s.spell))),
      e.useStatus &&
        o.push(
          i(
            vt
              .map(([, a]) => t[a])
              .filter((a) => a !== void 0)
              .map((a) => a / s.status),
          ),
        ),
      e.useAR && e.useStatus ? o.reduce((a, P) => a + P, 0) : i(o)
    );
  }
  function Xt(t, e, s) {
    const i = (b) => {
        const S = (s[b] ?? 0) - (e[b] ?? 0);
        return S > 1e-9 ? (100 * ((t[b] ?? 0) - (e[b] ?? 0))) / S : void 0;
      },
      o = i("ar"),
      a = vt.map(([, b]) => i(b)).filter((b) => b !== void 0),
      P = a.length ? a.reduce((b, S) => b + S, 0) / a.length : void 0;
    return o === void 0 ? P ?? 0 : P === void 0 ? o : Math.min(o, P) + (0.001 * (o + P)) / 2;
  }
  const he = [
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
  function be(t) {
    return he.find((e) => e.id === t);
  }
  function ve(t) {
    var e;
    return ((e = be(t)) == null ? void 0 : e.attributes) ?? Rt;
  }
  W.reduce((t, e) => t + 99 - Rt[e], 0);
  function Ft(t) {
    return Pt(
      t != null && t.graftedRunesEnabled ? t.graftedRunes : void 0,
      ve(t == null ? void 0 : t.startingClass),
    );
  }
  function Se(t, e) {
    const s = Ft(e);
    return W.reduce((i, o) => i + Math.max(0, t[o] - s[o]), 0);
  }
  function Ht(t, e) {
    const s = Ft(e);
    return (
      e.budget !== null &&
      W.every((i) => Number.isInteger(t[i]) && t[i] >= s[i] && t[i] <= 99) &&
      Se(t, e) <= e.budget
    );
  }
  function Ae(t, e) {
    const {
      attributes: s,
      investedAttributes: i,
      remainingAttributePoints: o,
      investmentPriority: a,
      runeBonuses: P,
      startingMinimums: b,
      investmentOverBudget: S,
      twoHanding: y,
      regularUpgradeLevel: C,
      specialUpgradeLevel: I,
      maxSpecialUpgradeLevel: w,
      disableTwoHandingAttackPowerBonus: z,
      includeArcaneBonus: Q,
      ineffectiveAttributePenalty: A,
    } = e;
    return {
      weapon: t,
      attributes: s,
      investedAttributes: i,
      remainingAttributePoints: o,
      investmentPriority: a,
      runeBonuses: P,
      startingMinimums: b,
      investmentOverBudget: S,
      twoHanding: y,
      disableTwoHandingAttackPowerBonus: z,
      includeArcaneBonus: Q,
      ineffectiveAttributePenalty: A,
      upgradeLevel: t.attack.length - 1 === w ? I : Math.min(C, t.attack.length - 1),
    };
  }
  const ht = 1e-9,
    Jt = 5,
    Wt = (t, e) => W.every((s) => t[s] === e[s]),
    rt = (t) => W.reduce((e, s) => e + t[s], 0),
    It = (t, e) => W.reduce((s, i) => s + Math.abs(t[i] - e[i]), 0);
  function mt(t, e, s = !0) {
    return {
      ...re(t, e, s),
      ar: et.reduce((i, o) => i + (e.attackPower[o] ?? 0), 0),
      ...(t.sorceryTool ? { sorcery: e.spellScaling[j.MAGIC] ?? 0 } : {}),
      ...(t.incantationTool ? { incantation: e.spellScaling[j.HOLY] ?? 0 } : {}),
    };
  }
  function Me(t, e, s, i) {
    const { ar: o, spell: a, status: P } = wt(t, e),
      { priority: b, useAR: S, useSpell: y, useStatus: C } = _t(s, o, a, !!P),
      I = mt(t, e),
      w = [];
    if (
      (t.sorceryTool && w.push("sorcery"),
      t.incantationTool && w.push("incantation"),
      !S && !y && !C)
    )
      throw Error("This weapon has no applicable objective.");
    const z = i ? mt(t, i) : I,
      Q = vt.map(([, r]) => r).filter((r) => I[r] !== void 0),
      A = (r, M) => (100 * ((M[r] ?? 0) - (I[r] ?? 0))) / Math.max(1, Math.abs(z[r] ?? 0));
    return {
      priority: b,
      useAR: S,
      useSpell: y,
      useStatus: C,
      current: I,
      score: (r) =>
        ((S ? A("ar", r) : 0) +
          (y ? w.reduce((M, B) => M + A(B, r), 0) / w.length : 0) +
          (C ? Q.reduce((M, B) => M + A(B, r), 0) / Q.length : 0)) /
        (Number(S) + Number(y) + Number(C)),
    };
  }
  class Ot extends Error {}
  function Ee(t, e = () => {}) {
    const s = Qt(t, e, !1);
    if (t.investment.strategy !== "efficient") return s;
    if (Vt(s))
      return { ...s, maximum: { stats: s.stats, paidPoints: s.paidPoints, metrics: s.optimal } };
    const i = Qt(
      { ...t, investment: { ...t.investment, strategy: "maximum" } },
      (o) => e(s.checked + o),
      !1,
    );
    return {
      ...s,
      checked: s.checked + i.checked,
      maximum: { stats: i.stats, paidPoints: i.paidPoints, metrics: i.optimal },
    };
  }
  function Qt(t, e, s) {
    const { weapon: i, scenario: o, investment: a, locked: P, minimumLocks: b = {} } = t,
      S = o.attributes,
      y = a.budget;
    if (y === null) throw Error("Enable the attribute point budget first.");
    if (!s && !Ht(S, a))
      throw Error("Correct the current class/rune minimums or over-budget allocation first.");
    const C = Ae(i, o),
      I = (n) => yt({ ...C, attributes: n, investedAttributes: n, skipScalingEfficiency: !0 }),
      w = I(S),
      z = wt(i, w),
      Q = _t(a.priority, z.ar, z.spell, !!z.status).useStatus,
      A = Me(i, w, a.priority, Q ? I({ str: 99, dex: 99, int: 99, fai: 99, arc: 99 }) : void 0),
      $ = Ft(a),
      r = { ...$ },
      M = { str: 99, dex: 99, int: 99, fai: 99, arc: 99 };
    for (const n of W) {
      const u = b[n];
      if (u !== void 0) {
        if (!Number.isInteger(u) || u < 0 || u > 99)
          throw Error(`Invalid minimum for ${n.toUpperCase()}.`);
        r[n] = Math.max(r[n], u);
      }
      if (P.includes(n)) {
        if (S[n] < r[n])
          throw new Ot(`${n.toUpperCase()} exact lock is below its requested minimum.`);
        r[n] = M[n] = S[n];
      }
      for (
        ;
        r[n] <= M[n] &&
        Dt({ weapon: i, attributes: r, twoHanding: C.twoHanding })[n] < (i.requirements[n] ?? 0);

      )
        r[n]++;
      if (r[n] > M[n])
        throw new Ot(
          `Cannot meet ${n.toUpperCase()} requirements with the selected locks or attribute limit.`,
        );
    }
    const B = y + rt($) - rt(r);
    if (B < 0) throw new Ot("Not enough paid points to meet this weapon's requirements and locks.");
    const Y =
        Ht(S, a) && !w.ineffectiveAttributes.length && W.every((n) => S[n] >= r[n] && S[n] <= M[n]),
      ot = I(r);
    if (ot.ineffectiveAttributes.length)
      throw new Ot("No legal requirement-satisfying minimum allocation.");
    const v = a.strategy === "efficient",
      d = v && A.useAR && A.useStatus,
      G = mt(i, ot),
      O = d ? mt(i, I({ str: 99, dex: 99, int: 99, fai: 99, arc: 99 })) : G,
      q = ge(a.returns),
      U = (n, u) => {
        const m = mt(i, n),
          k = d ? Xt(m, G, O) : v && !Vt(A) ? pe(m, A, q) - (rt(u) - rt($)) : A.score(m);
        if (!Number.isFinite(k)) throw Error("Invalid scaling data for this weapon.");
        return k;
      },
      c = U(ot, r),
      f = U(w, S),
      L = et.filter(
        (n) =>
          (A.useAR && (ot.baseAttackPower[n] ?? 0) > 0) ||
          (A.useSpell && ((n === j.MAGIC && i.sorceryTool) || (n === j.HOLY && i.incantationTool))),
      ),
      p = L.every((n) => {
        var u;
        return !Object.keys(((u = i.attackElementInfluence) == null ? void 0 : u[n]) ?? {}).length;
      }),
      _ = d && p,
      F = !d && p && (!A.useStatus || ae(i, C.upgradeLevel, o.includeArcaneBonus));
    let R,
      J = 0;
    const X = (n, u) =>
        !u ||
        n.score > u.score + ht ||
        (Math.abs(n.score - u.score) <= ht &&
          (rt(n.stats) < rt(u.stats) ||
            (rt(n.stats) === rt(u.stats) && It(n.stats, S) < It(u.stats, S)))),
      gt = (n, u) => {
        var k;
        if (n.some((g) => Wt(g.stats, u.stats)) || (n.length && u.score < n[0].score - ht))
          return n;
        const m = Math.max(u.score, ((k = n[0]) == null ? void 0 : k.score) ?? -1 / 0);
        return [...n, u]
          .filter((g) => g.score >= m - ht)
          .sort(
            (g, E) =>
              E.score - g.score || rt(g.stats) - rt(E.stats) || It(g.stats, S) - It(E.stats, S),
          )
          .slice(0, Jt);
      };
    let st = [];
    const V = (n) => {
        X(n, R) && (R = n), (st = gt(st, n));
      },
      ct = () => {
        J++, J % 32768 === 0 && e(J);
      };
    if ((Y && V({ stats: { ...S }, score: f }), F)) {
      let n = new Map([[0, [{ stats: { ...r }, score: c }]]]),
        u = c;
      for (const m of W) {
        const k = Array.from({ length: Math.min(B, M[m] - r[m]) + 1 }, (E, D) => {
          const tt = { ...r, [m]: r[m] + D };
          return U(I(tt), tt) - c;
        });
        Y && (u += k[S[m] - r[m]]);
        const g = new Map();
        for (const [E, D] of n)
          for (const tt of D)
            for (let nt = 0; nt < k.length && E + nt <= B; nt++) {
              const St = { stats: { ...tt.stats, [m]: r[m] + nt }, score: tt.score + k[nt] };
              ct(), g.set(E + nt, gt(g.get(E + nt) ?? [], St));
            }
        n = g;
      }
      if (Y && (!Number.isFinite(u) || Math.abs(u - f) > 1e-7))
        throw Error("Additive model verification failed at the current allocation.");
      for (const m of n.values()) for (const k of m) V(k);
    } else if (_) {
      const n = ["ar", ...vt.map(([, g]) => g).filter((g) => G[g] !== void 0)],
        u = (g) => {
          const E = mt(i, I(g));
          return n.map((D) => E[D] ?? 0);
        },
        m = (g) => {
          const E = { ar: g[0] };
          return (
            n.forEach((D, tt) => {
              E[D] = g[tt];
            }),
            Xt(E, G, O)
          );
        },
        k = Math.min(B, M.arc - r.arc);
      for (let g = 0; g <= k; g++) {
        const E = { ...r, arc: r.arc + g },
          D = B - g,
          tt = u(E),
          nt = W.filter((K) => K !== "arc" && M[K] > r[K])
            .map((K) => ({
              a: K,
              gains: Array.from({ length: Math.min(D, M[K] - r[K]) + 1 }, (bt, dt) =>
                u({ ...E, [K]: r[K] + dt }).map((Nt, pt) => Nt - tt[pt]),
              ),
            }))
            .filter(({ gains: K }) => K.some((bt) => bt.some((dt) => Math.abs(dt) > ht))),
          St = Array.from({ length: nt.length + 1 }, () => []);
        St[nt.length] = Array.from({ length: D + 1 }, () => n.map(() => 0));
        for (let K = nt.length - 1; K >= 0; K--)
          St[K] = Array.from({ length: D + 1 }, (bt, dt) =>
            n.map((Nt, pt) => {
              let At = -1 / 0;
              for (let lt = 0; lt < nt[K].gains.length && lt <= dt; lt++)
                At = Math.max(At, nt[K].gains[lt][pt] + St[K + 1][dt - lt][pt]);
              return At;
            }),
          );
        const Zt = (K, bt, dt) => {
          ct();
          const Nt = m(dt.map((lt, $t) => lt + St[K][bt][$t] + 1e-7));
          if (R && Nt < R.score - ht) return;
          if (K === nt.length) {
            (!R || m(dt) >= R.score - 1e-7) && V({ stats: { ...E }, score: U(I(E), E) });
            return;
          }
          const { a: pt, gains: At } = nt[K];
          for (let lt = Math.min(bt, At.length - 1); lt >= 0; lt--)
            (E[pt] = r[pt] + lt),
              Zt(
                K + 1,
                bt - lt,
                dt.map(($t, ye) => $t + At[lt][ye]),
              );
          E[pt] = r[pt];
        };
        Zt(0, D, tt);
      }
    } else {
      const n = { ...r },
        u = W.filter(
          (k) =>
            M[k] > r[k] &&
            (L.some((g) => {
              var E;
              return !!((E = i.attackElementCorrect[g]) != null && E[k]);
            }) ||
              (A.useStatus && oe(i, C.upgradeLevel, k, o.includeArcaneBonus))),
        ),
        m = (k, g) => {
          if (k === u.length) {
            const D = I(n);
            ct();
            const tt = U(D, n);
            !D.ineffectiveAttributes.length &&
              (!R || tt >= R.score - ht) &&
              V({ stats: { ...n }, score: tt });
            return;
          }
          const E = u[k];
          for (let D = 0; D <= Math.min(g, M[E] - r[E]); D++) (n[E] = r[E] + D), m(k + 1, g - D);
        };
      m(0, B);
    }
    if (!R) throw Error("No legal allocation found.");
    const Z = I(R.stats),
      H = mt(i, Z),
      ft = U(Z, R.stats),
      l = A.score(H),
      h = (n) => Ht(n, a) && W.every((u) => n[u] >= r[u] && n[u] <= M[u]);
    if (Z.ineffectiveAttributes.length || !h(R.stats) || Math.abs(ft - R.score) > 1e-7)
      throw Error("Optimizer verification failed; no allocation was applied.");
    if (Y && ft < f - ht) throw Error("Optimizer found a worse allocation.");
    const N = [],
      T = (n) => {
        if (
          N.length >= Jt - 1 ||
          !h(n) ||
          rt(n) !== rt(R.stats) ||
          Wt(n, R.stats) ||
          N.some((m) => Wt(m, n))
        )
          return;
        const u = I(n);
        !u.ineffectiveAttributes.length && Math.abs(U(u, n) - ft) <= 1e-7 && N.push({ ...n });
      };
    for (const n of st) T(n.stats);
    const x = R.stats;
    for (const n of W)
      for (const u of [-1, 1]) {
        T({ ...x, [n]: x[n] + u });
        for (const m of W) m !== n && T({ ...x, [n]: x[n] + u, [m]: x[m] - u });
      }
    return {
      stats: R.stats,
      alternatives: N,
      minimums: r,
      current: A.current,
      optimal: H,
      nativeCurrent: mt(i, w, !1),
      nativeOptimal: mt(i, Z, !1),
      priority: A.priority,
      useAR: A.useAR,
      useSpell: A.useSpell,
      useStatus: A.useStatus,
      objectiveGain: l,
      rankingScore: ft,
      efficiency: v || !Y ? void 0 : 100 / (1 + Math.max(0, l) / 100),
      paidPoints: rt(R.stats) - rt($),
      budget: y,
      method: F ? "dynamic programming" : _ ? "bounded balance search" : "exhaustive search",
      checked: J,
    };
  }
  const Lt = self;
  Lt.onmessage = ({ data: t }) => {
    try {
      const e = Ee(t, (s) => Lt.postMessage({ kind: "progress", checked: s }));
      Lt.postMessage({ kind: "result", result: e });
    } catch (e) {
      Lt.postMessage({ kind: "error", message: e instanceof Error ? e.message : String(e) });
    }
  };
})();
