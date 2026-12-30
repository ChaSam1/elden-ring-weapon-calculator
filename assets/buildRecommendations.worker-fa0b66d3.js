(function () {
  "use strict";
  const K = ["str", "dex", "int", "fai", "arc"],
    xt = { str: 8, dex: 10, int: 7, fai: 6, arc: 6 };
  function Pt(t, e = xt) {
    const n = { ...e };
    for (const a of K) n[a] += (t == null ? void 0 : t[a]) ?? 0;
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
    et = [z.PHYSICAL, z.MAGIC, z.FIRE, z.LIGHTNING, z.HOLY],
    wt = [z.POISON, z.SCARLET_ROT, z.BLEED, z.FROST, z.SLEEP, z.MADNESS, z.DEATH_BLIGHT];
  [...et, ...wt];
  const dt = 1e-8,
    at = 99,
    Rt = 5,
    oe = 1,
    qt = 1,
    zt = 2;
  function Yt(t) {
    return t <= dt
      ? "capped"
      : t + dt >= zt
      ? "efficient"
      : t + dt >= qt
      ? "diminishing"
      : "severe";
  }
  const ce = (t) => Math.floor(t + 1e-9),
    le = {
      efficient: "Efficient scaling",
      diminishing: "Diminishing returns",
      severe: "Severe diminishing returns",
      capped: "Hard capped",
    };
  function ue(t, e) {
    const { values: n, displayed: a, min: u } = t;
    if (e < u || e > at || !Number.isFinite(n[e])) return;
    let l = u;
    for (let o = u; o < at; o++) n[o + 1] - n[o] > dt && (l = o + 1);
    let N = l;
    const v = Math.min(Rt, at - u);
    if (v > 0) {
      let o = u - 1;
      for (let T = u; T + v <= at; T++) n[T + v] - n[T] + dt >= oe * v && (o = T);
      o < at - v && (N = Math.min(l, Math.max(u, o + 1)));
    }
    const y = [];
    for (let o = u; o < l; o++) {
      const T = Math.min(l, o + Rt),
        H = Math.max(0, (n[T] - n[o]) / (T - o));
      y[o] = H + dt >= zt ? 0 : H + dt >= qt ? 1 : 2;
    }
    const A = [],
      x = [],
      L = [];
    for (let o = u; o < l; o++) {
      let T = y[o];
      for (let V = o + 1; V < Math.min(l, o + Rt); V++) T = Math.min(T, y[V]);
      A[o] = T;
      const H = A[o - 1] ?? 0;
      T >= 1 && H < 1 && x.push(o), T >= 2 && H < 2 && L.push(o);
    }
    const D = Math.min(l, e + Rt),
      Y = D > e ? (n[D] - n[e]) / (D - e) : 0,
      q = e >= l ? "capped" : Y <= dt ? "severe" : Yt(Y);
    let E = n[e],
      j = a[e];
    for (let o = e + 1; o <= at; o++) (E = Math.max(E, n[o])), (j = Math.max(j, a[o]));
    return {
      stage: q,
      next: e === at ? 0 : n[e + 1] - n[e],
      remaining: Math.max(0, E - n[e]),
      soft: x,
      severe: L,
      hard: l,
      practical: N,
      displayedNext: e === at ? 0 : a[e + 1] - a[e],
      displayedRemaining: Math.max(0, j - a[e]),
    };
  }
  function Kt(t, e, n) {
    const a = Math.min(at, e + Math.max(0, Math.trunc(n)));
    let u = 0,
      l = 0;
    for (let N = e + 1; N <= a; N++) {
      const v = t[N] - t[e];
      Number.isFinite(v) && ((l = Math.max(l, v)), N - e <= Rt && (u = Math.max(u, v / (N - e))));
    }
    return { rate: u, potential: l, end: a };
  }
  function Vt(t, e, n = t) {
    return t <= dt || e <= dt ? "capped" : Yt(n);
  }
  function Xt(t) {
    const {
        weapon: e,
        attributes: n,
        upgradeLevel: a,
        ineffectiveAttackPowerTypes: u,
        requirementStrength: l,
        effectiveStrength: N,
        evaluate: v,
        metric: y = "ar",
        remainingAttributePoints: A,
      } = t,
      x = y === "spell",
      L = x ? "spell scaling" : "AR",
      D = new Map(),
      Y = new Map(),
      q = new Map();
    function E(R, i) {
      const m = R + ":" + i;
      let p = q.get(m);
      return p || ((p = v({ ...n, [R]: i })), q.set(m, p)), p;
    }
    function j(R, i) {
      var ot, tt;
      const m = R + ":" + i;
      if (D.has(m)) return D.get(m);
      if ((D.set(m, void 0), u.includes(R))) return;
      const p = x ? 100 : e.attack[a][R] ?? 0,
        w = (ot = e.attackElementCorrect[R]) == null ? void 0 : ot[i],
        P = e.attributeScaling[a][i] ?? 0,
        f = e.attributeScaling[0][i] ?? 0,
        r = w === !0 ? P : w && f ? (w * P) / f : 0;
      if (!p || !r || !Number.isFinite(r)) return;
      const C = e.requirements[i] ?? 0;
      let b = Math.max(1, xt[i]);
      for (; b < at && (i === "str" ? l(b) : b) < C; ) b++;
      const B = e.calcCorrectGraphs[R];
      if (!B) return;
      const F = [],
        k =
          Object.keys(((tt = e.attackElementInfluence) == null ? void 0 : tt[R]) ?? {}).length > 0;
      for (let $ = b; $ <= at; $++)
        if (
          ((F[$] = k ? E(i, $)[R] ?? 0 : p * r * B[i === "str" ? N($) : $]), !Number.isFinite(F[$]))
        )
          return;
      if (!k && B.every(($) => Math.abs($ - B[1]) <= dt)) return;
      const J = n[i];
      if (!Number.isFinite(F[J])) return;
      const X = E(i, J)[R];
      if (X === void 0 || !Number.isFinite(X)) return;
      const mt = X - (x ? 0 : p) - F[J],
        nt = [];
      for (let $ = b; $ <= at; $++) nt[$] = ce(F[$] + mt);
      const Q = { values: F, displayed: nt, min: b };
      return D.set(m, Q), Q;
    }
    const o = new Map();
    function T(R) {
      if (o.has(R)) return o.get(R);
      o.set(R, void 0);
      const i = et.map((f) => j(f, R)).filter((f) => f !== void 0);
      if (!i.length) return;
      const m = Math.max(...i.map((f) => f.min)),
        p = [];
      for (let f = m; f <= at; f++) p[f] = i.reduce((r, C) => r + C.values[f], 0);
      const w = [];
      for (let f = m; f <= at; f++) w[f] = i.reduce((r, C) => r + C.displayed[f], 0);
      const P = { values: p, displayed: w, min: m };
      return o.set(R, P), P;
    }
    function H(R, i) {
      const m = (w) => (w >= 0 ? "+" : "") + w.toFixed(2),
        p = le[i.stage];
      return (
        R.toUpperCase() +
        " " +
        n[R] +
        ": " +
        p +
        `
Next point: ` +
        m(i.next) +
        " " +
        L +
        " (" +
        (i.displayedNext >= 0 ? "+" : "") +
        i.displayedNext +
        ` displayed)
Remaining potential: ` +
        i.remaining.toFixed(2) +
        " " +
        L +
        " (" +
        i.displayedRemaining +
        ` displayed)
Estimated soft caps: ` +
        (i.soft.join(", ") || "none") +
        `
Severe diminishing returns: ` +
        (i.severe.join(", ") || "none") +
        `
Practical threshold: ` +
        i.practical +
        (i.practical === i.hard ? " (no earlier practical threshold)" : "") +
        `
Mathematical hard cap: ` +
        i.hard +
        (i.hard === at ? " (stat limit)" : "")
      );
    }
    const V = new Map();
    function rt(R) {
      const i = x ? String(R) : "total AR",
        m = V.get(i);
      if (m) return m;
      const p = new Map();
      let w = 0;
      if (A !== void 0 && A > 0)
        for (const f of K) {
          const r = x && R !== void 0 ? j(R, f) : T(f);
          if (!r) continue;
          const C = Kt(r.values, n[f], A).rate;
          p.set(f, C), (w = Math.max(w, C));
        }
      const P = { rates: p, bestRate: w };
      return V.set(i, P), P;
    }
    return (R, i) => {
      const m = String(R) + ":" + String(i);
      if (Y.has(m)) return Y.get(m);
      if (
        (Y.set(m, void 0),
        (x && (R === void 0 || !(e.sorceryTool || e.incantationTool))) ||
          (R !== void 0 && (!et.includes(R) || u.includes(R))) ||
          (R === void 0 && u.some((b) => et.includes(b))))
      )
        return;
      const p = [],
        { rates: w, bestRate: P } = rt(R);
      for (const b of i ? [i] : K) {
        const B = R === void 0 ? T(b) : j(R, b);
        if (!B) continue;
        const F = ue(B, n[b]);
        if (F)
          if (A === void 0) p.push({ attribute: b, analysis: F });
          else {
            const k = Kt(B.values, n[b], A),
              J = k.rate > dt ? w.get(b) ?? k.rate : 0;
            p.push({ attribute: b, analysis: F, budget: k, rankRate: J });
          }
      }
      if (!p.length) return;
      A !== void 0
        ? p.sort((b, B) => (B.rankRate ?? 0) - (b.rankRate ?? 0))
        : p.sort(
            (b, B) =>
              +(b.analysis.stage === "capped") - +(B.analysis.stage === "capped") ||
              B.analysis.next - b.analysis.next ||
              B.analysis.remaining - b.analysis.remaining,
          );
      const f = p[0];
      let r;
      const C = {
        stage: A === void 0 ? f.analysis.stage : Vt(f.rankRate ?? 0, P),
        get title() {
          return (
            r ??
            (r =
              (i && !x
                ? "Total weapon AR"
                : (x ? "This spell scaling type" : "This damage type") +
                  (p.length > 1
                    ? (A === void 0
                        ? " — colour follows best uncapped stat (if any): "
                        : " — best affordable contributing stat (if any): ") +
                      f.attribute.toUpperCase()
                    : "")) +
              (A === void 0
                ? ""
                : `

Budget mode — ` +
                  A +
                  ` point(s) available.
` +
                  (A === 0
                    ? "No affordable investment. Grey is budget exhaustion, not necessarily a hard cap."
                    : "Colour uses numerical gain per point: green ≥2, yellow ≥1 and below 2, orange above 0 and below 1. Grey = no positive short-window gain.") +
                  `
` +
                  p.map((b) => {
                    var B, F, k;
                    return (
                      b.attribute.toUpperCase() +
                      ": affordable average " +
                      (((B = b.budget) == null ? void 0 : B.rate) ?? 0).toFixed(2) +
                      " " +
                      L +
                      "/point; ranking rate " +
                      (b.rankRate ?? 0).toFixed(2) +
                      " " +
                      (x ? "spell scaling" : "total AR") +
                      "/point; single-stat affordable gain up to +" +
                      (((F = b.budget) == null ? void 0 : F.potential) ?? 0).toFixed(2) +
                      " (through effective " +
                      ((k = b.budget) == null ? void 0 : k.end) +
                      ")."
                    );
                  }).join(`
`) +
                  `
Each estimate spends the same shared pool separately; do not add them together. Not a globally optimal allocation. Unrestricted cap reference below:`) +
              `

` +
              p.map((b) => H(b.attribute, b.analysis)).join(`

`) +
              `

Soft caps: sustained 5-point unrounded ` +
              L +
              ` gains below 2 or below 1 per point. Positive gains are not hard capped.
Practical threshold: no later full 5-point window averages at least 1 marginal ` +
              L +
              " per point (before rounding; displayed gains shown separately).")
          );
        },
      };
      return Y.set(m, C), C;
    };
  }
  const bt = [
    [z.POISON, "poison", "Poison"],
    [z.SCARLET_ROT, "rot", "Scarlet rot"],
    [z.BLEED, "bleed", "Blood loss"],
    [z.FROST, "frost", "Frost"],
    [z.SLEEP, "sleep", "Sleep"],
    [z.MADNESS, "madness", "Madness"],
    [z.DEATH_BLIGHT, "deathBlight", "Death blight"],
  ];
  function Ct(t, e) {
    return wt.filter((n) => {
      var a;
      return (((a = t.attack[e]) == null ? void 0 : a[n]) ?? 0) > 0;
    });
  }
  function fe(t, e) {
    return Ct(t, e).length > 0;
  }
  function de(t, e, n = !0) {
    var u, l, N;
    const a = {};
    for (const [v, y] of bt)
      (((u = t.attack[e.upgradeLevel]) == null ? void 0 : u[v]) ?? 0) > 0 &&
        (a[y] = n
          ? ((l = e.effectiveStatusBuildup) == null ? void 0 : l[v]) ?? e.attackPower[v] ?? 0
          : ((N = e.nativeStatusBuildup) == null ? void 0 : N[v]) ?? e.attackPower[v] ?? 0);
    return a;
  }
  function me(t, e, n) {
    return (
      !n ||
      !t.statusAdditionalCalcCorrectGraph ||
      Ct(t, e).every((a) =>
        Object.entries(t.attackElementCorrect[a] ?? {}).every(
          ([u, l]) => u === "arc" || !l || !t.attributeScaling[e][u],
        ),
      )
    );
  }
  function pe(t, e, n, a) {
    return Ct(t, e).some((u) => {
      var l;
      return (
        !!((l = t.attackElementCorrect[u]) != null && l[n]) ||
        (n === "arc" && a && !!t.statusAdditionalCalcCorrectGraph)
      );
    });
  }
  const ge = {
    equal: "Equal priority",
    ar: "AR priority",
    spell: "Spell scaling priority",
    status: "Status buildup",
    arStatus: "Status buildup",
  };
  function he(t, e, n, a = !1) {
    return t === "arStatus"
      ? e && a
        ? t
        : a
        ? "status"
        : e
        ? "ar"
        : "equal"
      : (t === "status" && !a) || (t === "ar" && !e) || (t === "spell" && !n)
      ? "equal"
      : t;
  }
  function _t(t, e) {
    const n = fe(t, e.upgradeLevel);
    return {
      ar: et.some((a) => (e.baseAttackPower[a] ?? 0) > 0),
      spell: !!(t.sorceryTool || t.incantationTool),
      ...(n ? { status: !0 } : {}),
    };
  }
  function Dt(t, e, n, a) {
    let u = he(t, e, n, a);
    return (
      !e && !n && a && (u = "status"),
      {
        priority: u,
        useAR: e && (u === "arStatus" || u === "ar" || u === "equal"),
        useSpell: n && (u === "spell" || u === "equal"),
        useStatus: a && (u === "status" || u === "arStatus"),
      }
    );
  }
  const lt = 1e-8,
    ve = 5,
    Ae = 5,
    kt = (t) => K.reduce((e, n) => e + t[n], 0),
    Tt = (t) => et.reduce((e, n) => e + (t.attackPower[n] ?? 0), 0),
    It = (t) => K.map((e) => t[e]).join(":");
  function be(t) {
    const {
        weapon: e,
        invested: n,
        runeBonuses: a,
        startingMinimums: u,
        current: l,
        remaining: N,
        overBudget: v,
        evaluate: y,
      } = t,
      { ar: A, spell: x, status: L } = _t(e, l),
      { priority: D, useAR: Y, useSpell: q, useStatus: E } = Dt(t.priority, A, x, !!L),
      j = E ? Ct(e, l.upgradeLevel) : [],
      o = [...(e.sorceryTool ? [z.MAGIC] : []), ...(e.incantationTool ? [z.HOLY] : [])],
      T = Tt(l),
      H = (c) => c.reduce((g, W) => g + W, 0) / Math.max(1, c.length);
    function V(c) {
      const g = [];
      return (
        Y && g.push(Tt(c)),
        q && g.push(H(o.map((W) => c.spellScaling[W] ?? 0))),
        E &&
          g.push(
            H(
              j.map((W) => {
                var I;
                return (
                  ((I = c.effectiveStatusBuildup) == null ? void 0 : I[W]) ?? c.attackPower[W] ?? 0
                );
              }),
            ) / 0.5,
          ),
        Y && E ? g.reduce((W, I) => W + I, 0) : H(g)
      );
    }
    const rt = V(l);
    function R(c) {
      return V(c) - rt;
    }
    function i(c, g) {
      return Math.max(0, V(c) - V(g));
    }
    const m = kt(n) + Math.max(0, N),
      p = Pt(a, u),
      w = K.some((c) => n[c] < p[c]),
      P = { stats: n, result: l, score: 0, depth: 0, rate: 0 },
      f = new Map(),
      r = new Map([[It(n), l]]);
    function C(c) {
      const g = It(c);
      let W = r.get(g);
      return W || ((W = y(c)), r.set(g, W)), W;
    }
    const b = new Map(),
      B = new Map();
    let F,
      k,
      J = 0;
    const X = (c, g) =>
      !g || c.rate > g.rate + lt || (Math.abs(c.rate - g.rate) <= lt && c.score > g.score + lt);
    function mt(c) {
      if (c.score <= lt || c.result.ineffectiveAttributes.length) return;
      X(c, k) && (k = c), (J = Math.max(J, c.rate));
      const g = K.filter((O) => c.stats[O] > n[O]),
        W = new Map(),
        I = new Map();
      for (const O of g) {
        const s = g.length === 1 ? l : C({ ...c.stats, [O]: n[O] }),
          d = g.length === 1 ? c.rate : (c.score - R(s)) / (c.stats[O] - n[O]),
          h = Math.max(0, Math.min(c.rate, d)),
          G = Math.min(
            i(c.result, l) / c.depth,
            i(c.result, s) / (g.length === 1 ? c.depth : c.stats[O] - n[O]),
          );
        W.set(O, h), I.set(O, G);
        const S = f.get(O);
        h > lt &&
          (!S || h > S.rate + lt || (Math.abs(h - S.rate) <= lt && X(c, S.candidate))) &&
          f.set(O, { candidate: c, rate: h, absoluteRate: G });
      }
      for (const O of et) {
        const s = Math.max(
          0,
          ...g
            .filter((M) => {
              var U;
              return !!((U = e.attackElementCorrect[O]) != null && U[M]);
            })
            .map((M) => W.get(M) ?? 0),
        );
        if (s <= lt) continue;
        const d = Math.max(
            0,
            ...g
              .filter((M) => {
                var U;
                return !!((U = e.attackElementCorrect[O]) != null && U[M]);
              })
              .map((M) => I.get(M) ?? 0),
          ),
          h = (M, U) => {
            const it = M.get(O),
              st = Math.min(d, U / c.depth);
            (!it || s > it.rate + lt || (Math.abs(s - it.rate) <= lt && X(c, it.candidate))) &&
              M.set(O, { candidate: c, rate: s, absoluteRate: st });
          },
          G = (c.result.attackPower[O] ?? 0) - (l.attackPower[O] ?? 0),
          S = (c.result.spellScaling[O] ?? 0) - (l.spellScaling[O] ?? 0);
        G > lt && h(b, G), x && S > lt && h(B, S);
      }
      Tt(c.result) > T + lt && X(c, F) && (F = c);
    }
    let nt = !1;
    function Q() {
      if (nt || ((nt = !0), v || w || (!A && !x && !L))) return;
      const c = K.filter(
        (I) =>
          (e.requirements[I] ?? 0) > 0 ||
          et.some((O) => {
            var s;
            return (
              ((A && (l.baseAttackPower[O] ?? 0) > 0) || x) &&
              !!((s = e.attackElementCorrect[O]) != null && s[I]) &&
              !!e.attributeScaling[l.upgradeLevel][I]
            );
          }) ||
          (E &&
            (j.some((O) => {
              var s;
              return !!((s = e.attackElementCorrect[O]) != null && s[I]);
            }) ||
              (I === "arc" && !!e.statusAdditionalCalcCorrectGraph))),
      );
      let g = [P];
      const W = new Set([It(n)]);
      for (let I = 1; I <= ve && g.length; I++) {
        const O = [],
          s = (d) => {
            const h = It(d);
            if (W.has(h)) return;
            W.add(h);
            const G = C(d);
            if (G.ineffectiveAttributes.some((U) => !l.ineffectiveAttributes.includes(U))) return;
            const S = R(G);
            if (!Number.isFinite(S)) return;
            const M = { stats: d, result: G, score: S, depth: I, rate: S / I };
            mt(M), O.push(M);
          };
        for (const d of g)
          for (const h of c) {
            if (d.stats[h] < n[h] || d.stats[h] >= 99) continue;
            const G = { ...d.stats, [h]: d.stats[h] + 1 };
            kt(G) <= m && s(G);
            for (const S of K)
              S !== h && d.stats[S] <= n[S] && d.stats[S] > p[S] && s({ ...G, [S]: G[S] - 1 });
          }
        O.sort(
          (d, h) =>
            d.result.ineffectiveAttributes.length - h.result.ineffectiveAttributes.length ||
            h.score - d.score,
        ),
          (g = O.slice(0, Ae));
      }
      r.clear();
    }
    const ot = E
        ? ge[D]
        : Y && q
        ? "Equal priority (average AR and casting gains)"
        : Y
        ? "AR priority"
        : q
        ? "Spell scaling priority"
        : "No applicable objective",
      tt = (c) => (c >= 0 ? "+" : "") + c.toFixed(2),
      $ = (c) => {
        const g = K.filter((I) => c.stats[I] !== n[I])
            .map((I) => `${I.toUpperCase()} ${n[I]} → ${c.stats[I]}`)
            .join(", "),
          W = o
            .map(
              (I) =>
                `${I === z.MAGIC ? "Sorcery" : "Incantation"}: ${tt(
                  (c.result.spellScaling[I] ?? 0) - (l.spellScaling[I] ?? 0),
                )}`,
            )
            .join("; ");
        return `${g}
AR: ${tt(Tt(c.result) - T)}${W ? " · " + W : ""}${j
          .map((I) => {
            var O, s, d;
            return (
              " · " +
              (((O = bt.find(([h]) => h === I)) == null ? void 0 : O[2]) ?? I) +
              ": " +
              tt(
                (((s = c.result.effectiveStatusBuildup) == null ? void 0 : s[I]) ??
                  c.result.attackPower[I] ??
                  0) -
                  (((d = l.effectiveStatusBuildup) == null ? void 0 : d[I]) ??
                    l.attackPower[I] ??
                    0),
              )
            );
          })
          .join("")}
Objective: ${tt(c.score)} units (${tt(c.rate)} per move); ${c.depth} move(s), ${
          kt(c.stats) - kt(n)
        } new point(s).`;
      },
      ut = new Map();
    return (c, g, W) => {
      if (
        (c === "spell" && (!x || g === void 0 || !et.includes(g))) ||
        (c === "ar" && g !== void 0 && (!et.includes(g) || !(l.baseAttackPower[g] ?? 0))) ||
        (c === "ar" && g === void 0 && W === void 0 && !A) ||
        (W &&
          !e.attributeScaling[l.upgradeLevel][W] &&
          !(E && W === "arc" && e.statusAdditionalCalcCorrectGraph)) ||
        (g !== void 0 && l.ineffectiveAttackPowerTypes.includes(g)) ||
        (c === "ar" &&
          !W &&
          g === void 0 &&
          l.ineffectiveAttackPowerTypes.some((M) => et.includes(M)))
      )
        return;
      Q();
      const I = `${c}:${g}:${W}`,
        O = ut.get(I);
      if (O) return O;
      const s = W ? f.get(W) : g !== void 0 ? (c === "spell" ? B : b).get(g) : void 0,
        d = W || g !== void 0 ? (s == null ? void 0 : s.candidate) : E ? k : F,
        h =
          (s == null ? void 0 : s.absoluteRate) ??
          (d ? (E ? i(d.result, l) : Math.min(i(d.result, l), Tt(d.result) - T)) / d.depth : 0);
      let G;
      const S = {
        stage: Vt((s == null ? void 0 : s.rate) ?? (d == null ? void 0 : d.rate) ?? 0, J, h),
        get title() {
          return G !== void 0
            ? G
            : (G =
                `${ot} — joint investment guidance
${N} point(s) available. ${
                  w
                    ? u
                      ? "Entered stats below class/rune-adjusted minimum; correct them before searching."
                      : "Entered stats below rune-adjusted minimum; correct them before searching."
                    : v
                    ? "Current allocation exceeds budget; reduce invested stats first."
                    : "Both spending and transfers are checked together."
                }
` +
                (d
                  ? `Best found improving plan for this cell:
${$(d)}`
                  : "No improving plan for this cell found within the search. Grey is not necessarily a hard cap.") +
                (k
                  ? `

Best overall plan found:
${$(k)}`
                  : `
No improving legal allocation found within the search.`) +
                `

Colours use unrounded numerical gain per move: green ≥2, yellow ≥1 and below 2, orange above 0 and below 1. Grey means no improving plan found, not necessarily a hard cap. For status objectives, 0.5 effective buildup equals one guidance unit; combined guidance adds AR and buildup units (optimizer balances normalized progress separately). Equal retains its AR/casting average. Dual casting and multiple statuses are averaged within their channel. One move spends or transfers one point. The bounded five-move search is guidance, not a proof of global optimality.` +
                (s
                  ? `
Conditional ranking rate: ${tt(s.rate)} units per move (limited by its own contribution).`
                  : "") +
                `
Numerical return: ${h.toFixed(2)} unrounded unit(s) per move.`);
        },
      };
      return ut.set(I, S), S;
    };
  }
  const _ = {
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
  function Wt({ twoHanding: t = !1, weapon: e, attributes: n }) {
    let a = t;
    return (
      e.paired && (a = !1),
      (e.weaponType === _.LIGHT_BOW ||
        e.weaponType === _.BOW ||
        e.weaponType === _.GREATBOW ||
        e.weaponType === _.BALLISTA) &&
        (a = !0),
      a ? { ...n, str: Math.floor(n.str * 1.5) } : n
    );
  }
  function St({
    weapon: t,
    attributes: e,
    investedAttributes: n = e,
    remainingAttributePoints: a,
    investmentPriority: u,
    runeBonuses: l,
    startingMinimums: N,
    investmentOverBudget: v,
    twoHanding: y,
    upgradeLevel: A,
    disableTwoHandingAttackPowerBonus: x,
    includeArcaneBonus: L,
    ineffectiveAttributePenalty: D = 0.4,
    skipScalingEfficiency: Y = !1,
    traceContributions: q = !1,
  }) {
    var f;
    const E = Wt({ twoHanding: y, weapon: t, attributes: e }),
      j = Object.entries(t.requirements)
        .filter(([r, C]) => E[r] < C)
        .map(([r]) => r),
      o = q ? {} : void 0,
      T = [],
      H = {},
      V = {},
      rt = {},
      R = {},
      i = {},
      m = {},
      p = {},
      w = t.stability ? t.stability[A] : 0;
    for (const r of [...et, ...wt]) {
      const C = et.includes(r);
      p[r] = t.guardCutRate[A][r];
      const b = t.attack[A][r] ?? 0,
        B = t.attackElementCorrect[r] ?? {},
        F = ((f = t.attackElementInfluence) == null ? void 0 : f[r]) ?? {},
        k = C && Object.keys(F).length > 0;
      let J = 0,
        X = 1;
      const mt = C && j.some((nt) => B[nt]);
      if ((mt && k && T.push(r), mt && !k)) (X = 1 - D), T.push(r);
      else {
        const nt = !x && C ? E : e;
        for (const Q of K) {
          const ot = X,
            tt = B[Q];
          if (tt) {
            let $;
            if (
              (tt === !0
                ? ($ = t.attributeScaling[A][Q] ?? 0)
                : ($ = (tt * (t.attributeScaling[A][Q] ?? 0)) / (t.attributeScaling[0][Q] ?? 0)),
              k)
            ) {
              const ut = F[Q] ?? 1,
                c = $ ? t.calcCorrectGraphs[r][nt[Q]] * $ : 0,
                g = j.includes(Q) ? (1 - D) * ut - 1 : ut - 1 + c * ut;
              (X += g), (J = Math.min(J, g));
            } else $ && (X += t.calcCorrectGraphs[r][nt[Q]] * $);
          }
          if (o && C) {
            const $ = o[r] ?? (o[r] = {});
            $[Q] = (X - ot) * b;
          }
        }
      }
      if ((k && (X = Math.max(X, 1 + J)), b && ((H[r] = b), (V[r] = b * X), !C))) {
        const nt =
            L && t.statusAdditionalCalcCorrectGraph
              ? 100 * t.statusAdditionalCalcCorrectGraph[E.arc]
              : 1,
          Q = V[r];
        rt[r] = Q;
        const ot = Q * nt;
        (R[r] = ot), (V[r] = ot);
      }
      C && (t.sorceryTool || t.incantationTool) && (m[r] = 100 * X), (i[r] = (X - 1) * 100);
    }
    const P = {
      ...(a === void 0 ? {} : { remainingAttributePoints: a }),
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
      upgradeLevel: A,
      baseAttackPower: H,
      scalingPercent: i,
      attackPower: V,
      nativeStatusBuildup: rt,
      effectiveStatusBuildup: R,
      guardCutRate: p,
      stability: w,
      spellScaling: m,
      ineffectiveAttributes: j,
      ineffectiveAttackPowerTypes: T,
    };
    return Y
      ? P
      : Se(
          {
            weapon: t,
            attributes: e,
            investedAttributes: n,
            remainingAttributePoints: a,
            investmentPriority: u,
            runeBonuses: l,
            startingMinimums: N,
            investmentOverBudget: v,
            twoHanding: y,
            upgradeLevel: A,
            disableTwoHandingAttackPowerBonus: x,
            includeArcaneBonus: L,
            ineffectiveAttributePenalty: D,
          },
          P,
        );
  }
  function Se(
    {
      weapon: t,
      attributes: e,
      remainingAttributePoints: n,
      investmentPriority: a = "equal",
      runeBonuses: u,
      startingMinimums: l,
      investmentOverBudget: N,
      twoHanding: v,
      upgradeLevel: y,
      disableTwoHandingAttackPowerBonus: A,
      includeArcaneBonus: x,
      ineffectiveAttributePenalty: L = 0.4,
    },
    D,
  ) {
    const { attackPower: Y, ineffectiveAttributes: q } = D;
    let E, j;
    const o = (f) => Wt({ weapon: t, twoHanding: v, attributes: { ...e, str: f } }).str,
      T = (f) => (A ? f : o(f)),
      H = (f) =>
        St({
          weapon: t,
          attributes: f,
          twoHanding: v,
          upgradeLevel: y,
          disableTwoHandingAttackPowerBonus: A,
          includeArcaneBonus: x,
          ineffectiveAttributePenalty: L,
          skipScalingEfficiency: !0,
        }),
      V = !!u && K.some((f) => u[f] > 0),
      rt = Pt(u, l),
      R = (f) =>
        (!V && !l) || !f
          ? f
          : {
              stage: f.stage,
              get title() {
                return (
                  (l
                    ? `Starting class prediction floors — entered stats include any active runes; no bonus is added again.
`
                    : `Grafted Rune prediction floors — entered stats already include rune bonuses. No bonus is added again.
`) +
                  K.filter((r) => !!l || ((u == null ? void 0 : u[r]) ?? 0) > 0)
                    .map((r) => `${r.toUpperCase()} minimum ${rt[r]} (entered ${e[r]})`)
                    .join(" · ") +
                  `
Class minimums and rune points cannot be transferred.

` +
                  f.title
                );
              },
            };
    let i;
    const m = () =>
      i ??
      (i = be({
        weapon: t,
        invested: e,
        remaining: n ?? 0,
        priority: a,
        runeBonuses: u,
        startingMinimums: l,
        overBudget: N,
        current: D,
        evaluate: H,
      }));
    let p;
    const w = () =>
        p ??
        (p = Xt({
          weapon: t,
          attributes: e,
          upgradeLevel: y,
          ineffectiveAttackPowerTypes: D.ineffectiveAttackPowerTypes,
          requirementStrength: o,
          effectiveStrength: T,
          evaluate: (f) => H(f).attackPower,
        })),
      P = (f, r) => {
        if (!f) return;
        let C;
        return {
          stage: f.stage,
          get title() {
            if (C === void 0) {
              const b = r();
              C =
                f.title +
                (b
                  ? `

Unrestricted cap reference:
` + b.title
                  : "");
            }
            return C;
          },
        };
      };
    return {
      ...D,
      evaluateWeaponScenario: (f, r = y, C = !1) =>
        St({
          weapon: t,
          attributes: { ...e, ...f },
          twoHanding: v,
          upgradeLevel: Math.max(0, Math.min(t.attack.length - 1, Math.trunc(r))),
          disableTwoHandingAttackPowerBonus: A,
          includeArcaneBonus: x,
          ineffectiveAttributePenalty: L,
          skipScalingEfficiency: !0,
          traceContributions: C,
        }),
      getNextPointARGain: (f) => {
        if ((E ?? (E = new Map()), E.has(f))) return E.get(f);
        const r = e[f];
        let C;
        if (Number.isInteger(r) && r >= 1 && r <= 99) {
          const b = et.reduce((B, F) => B + (Y[F] ?? 0), 0);
          if (Number.isFinite(b))
            if (r === 99)
              C = { gain: 0, displayedGain: 0, level: r, atLimit: !0, requirementMet: !1 };
            else {
              const B = St({
                  weapon: t,
                  attributes: { ...e, [f]: r + 1 },
                  twoHanding: v,
                  upgradeLevel: y,
                  disableTwoHandingAttackPowerBonus: A,
                  includeArcaneBonus: x,
                  ineffectiveAttributePenalty: L,
                  skipScalingEfficiency: !0,
                }),
                F = et.reduce((k, J) => k + (B.attackPower[J] ?? 0), 0);
              if (Number.isFinite(F)) {
                const k = F - b;
                C = {
                  gain: Math.abs(k) < 1e-8 ? 0 : k,
                  displayedGain: Math.floor(F + 1e-9) - Math.floor(b + 1e-9),
                  level: r,
                  atLimit: !1,
                  requirementMet: q.includes(f) && !B.ineffectiveAttributes.includes(f),
                };
              }
            }
        }
        return E.set(f, C), C;
      },
      ...(t.sorceryTool || t.incantationTool
        ? {
            getSpellScalingEfficiency: (f) => (
              j ??
                (j = Xt({
                  weapon: t,
                  attributes: e,
                  upgradeLevel: y,
                  ineffectiveAttackPowerTypes: D.ineffectiveAttackPowerTypes,
                  requirementStrength: o,
                  effectiveStrength: T,
                  metric: "spell",
                  evaluate: (r) =>
                    St({
                      weapon: t,
                      attributes: r,
                      twoHanding: v,
                      upgradeLevel: y,
                      disableTwoHandingAttackPowerBonus: A,
                      includeArcaneBonus: x,
                      ineffectiveAttributePenalty: L,
                      skipScalingEfficiency: !0,
                    }).spellScaling,
                })),
              R(n === void 0 ? j(f) : P(m()("spell", f), () => (j == null ? void 0 : j(f))))
            ),
          }
        : {}),
      getScalingEfficiency: (f, r) =>
        R(n === void 0 ? w()(f, r) : P(m()("ar", f, r), () => w()(f, r))),
    };
  }
  const Bt = { ar: 1, spell: 1, status: 0.1 };
  function ye(t) {
    const e = t && typeof t == "object" ? t : {},
      n = (a, u) =>
        typeof a == "number" && Number.isFinite(a)
          ? Math.max(0.05, Math.min(10, Math.round(a * 20) / 20))
          : u;
    return { ar: n(e.ar, Bt.ar), spell: n(e.spell, Bt.spell), status: n(e.status, Bt.status) };
  }
  function Jt(t) {
    return t.useStatus && !t.useAR && !t.useSpell;
  }
  function Ee(t, e, n) {
    const a = (l) => l.reduce((N, v) => N + v, 0) / Math.max(1, l.length),
      u = [];
    return (
      e.useAR && u.push(t.ar / n.ar),
      e.useSpell &&
        u.push(a([t.sorcery, t.incantation].filter((l) => l !== void 0).map((l) => l / n.spell))),
      e.useStatus &&
        u.push(
          a(
            bt
              .map(([, l]) => t[l])
              .filter((l) => l !== void 0)
              .map((l) => l / n.status),
          ),
        ),
      e.useAR && e.useStatus ? u.reduce((l, N) => l + N, 0) : a(u)
    );
  }
  function Qt(t, e, n) {
    const a = (v) => {
        const y = (n[v] ?? 0) - (e[v] ?? 0);
        return y > 1e-9 ? (100 * ((t[v] ?? 0) - (e[v] ?? 0))) / y : void 0;
      },
      u = a("ar"),
      l = bt.map(([, v]) => a(v)).filter((v) => v !== void 0),
      N = l.length ? l.reduce((v, y) => v + y, 0) / l.length : void 0;
    return u === void 0 ? N ?? 0 : N === void 0 ? u : Math.min(u, N) + (0.001 * (u + N)) / 2;
  }
  const Re = [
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
  function Te(t) {
    return Re.find((e) => e.id === t);
  }
  function Me(t) {
    var e;
    return ((e = Te(t)) == null ? void 0 : e.attributes) ?? xt;
  }
  K.reduce((t, e) => t + 99 - xt[e], 0);
  function Ht(t) {
    return Pt(
      t != null && t.graftedRunesEnabled ? t.graftedRunes : void 0,
      Me(t == null ? void 0 : t.startingClass),
    );
  }
  function xe(t, e) {
    const n = Ht(e);
    return K.reduce((a, u) => a + Math.max(0, t[u] - n[u]), 0);
  }
  function Ot(t, e) {
    const n = Ht(e);
    return (
      e.budget !== null &&
      K.every((a) => Number.isInteger(t[a]) && t[a] >= n[a] && t[a] <= 99) &&
      xe(t, e) <= e.budget
    );
  }
  function Zt(t, e) {
    const {
      attributes: n,
      investedAttributes: a,
      remainingAttributePoints: u,
      investmentPriority: l,
      runeBonuses: N,
      startingMinimums: v,
      investmentOverBudget: y,
      twoHanding: A,
      regularUpgradeLevel: x,
      specialUpgradeLevel: L,
      maxSpecialUpgradeLevel: D,
      disableTwoHandingAttackPowerBonus: Y,
      includeArcaneBonus: q,
      ineffectiveAttributePenalty: E,
    } = e;
    return {
      weapon: t,
      attributes: n,
      investedAttributes: a,
      remainingAttributePoints: u,
      investmentPriority: l,
      runeBonuses: N,
      startingMinimums: v,
      investmentOverBudget: y,
      twoHanding: A,
      disableTwoHandingAttackPowerBonus: Y,
      includeArcaneBonus: q,
      ineffectiveAttributePenalty: E,
      upgradeLevel: t.attack.length - 1 === D ? L : Math.min(x, t.attack.length - 1),
    };
  }
  const vt = 1e-9,
    te = 5,
    Ft = (t, e) => K.every((n) => t[n] === e[n]),
    ct = (t) => K.reduce((e, n) => e + t[n], 0),
    Lt = (t, e) => K.reduce((n, a) => n + Math.abs(t[a] - e[a]), 0);
  function pt(t, e, n = !0) {
    return {
      ...de(t, e, n),
      ar: et.reduce((a, u) => a + (e.attackPower[u] ?? 0), 0),
      ...(t.sorceryTool ? { sorcery: e.spellScaling[z.MAGIC] ?? 0 } : {}),
      ...(t.incantationTool ? { incantation: e.spellScaling[z.HOLY] ?? 0 } : {}),
    };
  }
  function ee(t, e, n, a) {
    const { ar: u, spell: l, status: N } = _t(t, e),
      { priority: v, useAR: y, useSpell: A, useStatus: x } = Dt(n, u, l, !!N),
      L = pt(t, e),
      D = [];
    if (
      (t.sorceryTool && D.push("sorcery"),
      t.incantationTool && D.push("incantation"),
      !y && !A && !x)
    )
      throw Error("This weapon has no applicable objective.");
    const Y = a ? pt(t, a) : L,
      q = bt.map(([, o]) => o).filter((o) => L[o] !== void 0),
      E = (o, T) => (100 * ((T[o] ?? 0) - (L[o] ?? 0))) / Math.max(1, Math.abs(Y[o] ?? 0));
    return {
      priority: v,
      useAR: y,
      useSpell: A,
      useStatus: x,
      current: L,
      score: (o) =>
        ((y ? E("ar", o) : 0) +
          (A ? D.reduce((T, H) => T + E(H, o), 0) / D.length : 0) +
          (x ? q.reduce((T, H) => T + E(H, o), 0) / q.length : 0)) /
        (Number(y) + Number(A) + Number(x)),
    };
  }
  class Nt extends Error {}
  function Ce(t, e = () => {}) {
    const n = ne(t, e, !1);
    if (t.investment.strategy !== "efficient") return n;
    if (Jt(n))
      return { ...n, maximum: { stats: n.stats, paidPoints: n.paidPoints, metrics: n.optimal } };
    const a = ne(
      { ...t, investment: { ...t.investment, strategy: "maximum" } },
      (u) => e(n.checked + u),
      !1,
    );
    return {
      ...n,
      checked: n.checked + a.checked,
      maximum: { stats: a.stats, paidPoints: a.paidPoints, metrics: a.optimal },
    };
  }
  function ne(t, e, n) {
    const { weapon: a, scenario: u, investment: l, locked: N, minimumLocks: v = {} } = t,
      y = u.attributes,
      A = l.budget;
    if (A === null) throw Error("Enable the attribute point budget first.");
    if (!n && !Ot(y, l))
      throw Error("Correct the current class/rune minimums or over-budget allocation first.");
    const x = Zt(a, u),
      L = (s) => St({ ...x, attributes: s, investedAttributes: s, skipScalingEfficiency: !0 }),
      D = L(y),
      Y = _t(a, D),
      q = Dt(l.priority, Y.ar, Y.spell, !!Y.status).useStatus,
      E = ee(a, D, l.priority, q ? L({ str: 99, dex: 99, int: 99, fai: 99, arc: 99 }) : void 0),
      j = Ht(l),
      o = { ...j },
      T = { str: 99, dex: 99, int: 99, fai: 99, arc: 99 };
    for (const s of K) {
      const d = v[s];
      if (d !== void 0) {
        if (!Number.isInteger(d) || d < 0 || d > 99)
          throw Error(`Invalid minimum for ${s.toUpperCase()}.`);
        o[s] = Math.max(o[s], d);
      }
      if (N.includes(s)) {
        if (y[s] < o[s])
          throw new Nt(`${s.toUpperCase()} exact lock is below its requested minimum.`);
        o[s] = T[s] = y[s];
      }
      for (
        ;
        o[s] <= T[s] &&
        Wt({ weapon: a, attributes: o, twoHanding: x.twoHanding })[s] < (a.requirements[s] ?? 0);

      )
        o[s]++;
      if (o[s] > T[s])
        throw new Nt(
          `Cannot meet ${s.toUpperCase()} requirements with the selected locks or attribute limit.`,
        );
    }
    const H = A + ct(j) - ct(o);
    if (H < 0) throw new Nt("Not enough paid points to meet this weapon's requirements and locks.");
    const V =
        Ot(y, l) && !D.ineffectiveAttributes.length && K.every((s) => y[s] >= o[s] && y[s] <= T[s]),
      rt = L(o);
    if (rt.ineffectiveAttributes.length)
      throw new Nt("No legal requirement-satisfying minimum allocation.");
    const R = l.strategy === "efficient",
      i = R && E.useAR && E.useStatus,
      m = pt(a, rt),
      p = i ? pt(a, L({ str: 99, dex: 99, int: 99, fai: 99, arc: 99 })) : m,
      w = ye(l.returns),
      P = (s, d) => {
        const h = pt(a, s),
          G = i ? Qt(h, m, p) : R && !Jt(E) ? Ee(h, E, w) - (ct(d) - ct(j)) : E.score(h);
        if (!Number.isFinite(G)) throw Error("Invalid scaling data for this weapon.");
        return G;
      },
      f = P(rt, o),
      r = P(D, y),
      C = et.filter(
        (s) =>
          (E.useAR && (rt.baseAttackPower[s] ?? 0) > 0) ||
          (E.useSpell && ((s === z.MAGIC && a.sorceryTool) || (s === z.HOLY && a.incantationTool))),
      ),
      b = C.every((s) => {
        var d;
        return !Object.keys(((d = a.attackElementInfluence) == null ? void 0 : d[s]) ?? {}).length;
      }),
      B = i && b,
      F = !i && b && (!E.useStatus || me(a, x.upgradeLevel, u.includeArcaneBonus));
    let k,
      J = 0;
    const X = (s, d) =>
        !d ||
        s.score > d.score + vt ||
        (Math.abs(s.score - d.score) <= vt &&
          (ct(s.stats) < ct(d.stats) ||
            (ct(s.stats) === ct(d.stats) && Lt(s.stats, y) < Lt(d.stats, y)))),
      mt = (s, d) => {
        var G;
        if (s.some((S) => Ft(S.stats, d.stats)) || (s.length && d.score < s[0].score - vt))
          return s;
        const h = Math.max(d.score, ((G = s[0]) == null ? void 0 : G.score) ?? -1 / 0);
        return [...s, d]
          .filter((S) => S.score >= h - vt)
          .sort(
            (S, M) =>
              M.score - S.score || ct(S.stats) - ct(M.stats) || Lt(S.stats, y) - Lt(M.stats, y),
          )
          .slice(0, te);
      };
    let nt = [];
    const Q = (s) => {
        X(s, k) && (k = s), (nt = mt(nt, s));
      },
      ot = () => {
        J++, J % 32768 === 0 && e(J);
      };
    if ((V && Q({ stats: { ...y }, score: r }), F)) {
      let s = new Map([[0, [{ stats: { ...o }, score: f }]]]),
        d = f;
      for (const h of K) {
        const G = Array.from({ length: Math.min(H, T[h] - o[h]) + 1 }, (M, U) => {
          const it = { ...o, [h]: o[h] + U };
          return P(L(it), it) - f;
        });
        V && (d += G[y[h] - o[h]]);
        const S = new Map();
        for (const [M, U] of s)
          for (const it of U)
            for (let st = 0; st < G.length && M + st <= H; st++) {
              const yt = { stats: { ...it.stats, [h]: o[h] + st }, score: it.score + G[st] };
              ot(), S.set(M + st, mt(S.get(M + st) ?? [], yt));
            }
        s = S;
      }
      if (V && (!Number.isFinite(d) || Math.abs(d - r) > 1e-7))
        throw Error("Additive model verification failed at the current allocation.");
      for (const h of s.values()) for (const G of h) Q(G);
    } else if (B) {
      const s = ["ar", ...bt.map(([, S]) => S).filter((S) => m[S] !== void 0)],
        d = (S) => {
          const M = pt(a, L(S));
          return s.map((U) => M[U] ?? 0);
        },
        h = (S) => {
          const M = { ar: S[0] };
          return (
            s.forEach((U, it) => {
              M[U] = S[it];
            }),
            Qt(M, m, p)
          );
        },
        G = Math.min(H, T.arc - o.arc);
      for (let S = 0; S <= G; S++) {
        const M = { ...o, arc: o.arc + S },
          U = H - S,
          it = d(M),
          st = K.filter((Z) => Z !== "arc" && T[Z] > o[Z])
            .map((Z) => ({
              a: Z,
              gains: Array.from({ length: Math.min(U, T[Z] - o[Z]) + 1 }, (At, gt) =>
                d({ ...M, [Z]: o[Z] + gt }).map((Gt, ht) => Gt - it[ht]),
              ),
            }))
            .filter(({ gains: Z }) => Z.some((At) => At.some((gt) => Math.abs(gt) > vt))),
          yt = Array.from({ length: st.length + 1 }, () => []);
        yt[st.length] = Array.from({ length: U + 1 }, () => s.map(() => 0));
        for (let Z = st.length - 1; Z >= 0; Z--)
          yt[Z] = Array.from({ length: U + 1 }, (At, gt) =>
            s.map((Gt, ht) => {
              let Et = -1 / 0;
              for (let ft = 0; ft < st[Z].gains.length && ft <= gt; ft++)
                Et = Math.max(Et, st[Z].gains[ft][ht] + yt[Z + 1][gt - ft][ht]);
              return Et;
            }),
          );
        const ae = (Z, At, gt) => {
          ot();
          const Gt = h(gt.map((ft, Ut) => ft + yt[Z][At][Ut] + 1e-7));
          if (k && Gt < k.score - vt) return;
          if (Z === st.length) {
            (!k || h(gt) >= k.score - 1e-7) && Q({ stats: { ...M }, score: P(L(M), M) });
            return;
          }
          const { a: ht, gains: Et } = st[Z];
          for (let ft = Math.min(At, Et.length - 1); ft >= 0; ft--)
            (M[ht] = o[ht] + ft),
              ae(
                Z + 1,
                At - ft,
                gt.map((Ut, _e) => Ut + Et[ft][_e]),
              );
          M[ht] = o[ht];
        };
        ae(0, U, it);
      }
    } else {
      const s = { ...o },
        d = K.filter(
          (G) =>
            T[G] > o[G] &&
            (C.some((S) => {
              var M;
              return !!((M = a.attackElementCorrect[S]) != null && M[G]);
            }) ||
              (E.useStatus && pe(a, x.upgradeLevel, G, u.includeArcaneBonus))),
        ),
        h = (G, S) => {
          if (G === d.length) {
            const U = L(s);
            ot();
            const it = P(U, s);
            !U.ineffectiveAttributes.length &&
              (!k || it >= k.score - vt) &&
              Q({ stats: { ...s }, score: it });
            return;
          }
          const M = d[G];
          for (let U = 0; U <= Math.min(S, T[M] - o[M]); U++) (s[M] = o[M] + U), h(G + 1, S - U);
        };
      h(0, H);
    }
    if (!k) throw Error("No legal allocation found.");
    const tt = L(k.stats),
      $ = pt(a, tt),
      ut = P(tt, k.stats),
      c = E.score($),
      g = (s) => Ot(s, l) && K.every((d) => s[d] >= o[d] && s[d] <= T[d]);
    if (tt.ineffectiveAttributes.length || !g(k.stats) || Math.abs(ut - k.score) > 1e-7)
      throw Error("Optimizer verification failed; no allocation was applied.");
    if (V && ut < r - vt) throw Error("Optimizer found a worse allocation.");
    const W = [],
      I = (s) => {
        if (
          W.length >= te - 1 ||
          !g(s) ||
          ct(s) !== ct(k.stats) ||
          Ft(s, k.stats) ||
          W.some((h) => Ft(h, s))
        )
          return;
        const d = L(s);
        !d.ineffectiveAttributes.length && Math.abs(P(d, s) - ut) <= 1e-7 && W.push({ ...s });
      };
    for (const s of nt) I(s.stats);
    const O = k.stats;
    for (const s of K)
      for (const d of [-1, 1]) {
        I({ ...O, [s]: O[s] + d });
        for (const h of K) h !== s && I({ ...O, [s]: O[s] + d, [h]: O[h] - d });
      }
    return {
      stats: k.stats,
      alternatives: W,
      minimums: o,
      current: E.current,
      optimal: $,
      nativeCurrent: pt(a, D, !1),
      nativeOptimal: pt(a, tt, !1),
      priority: E.priority,
      useAR: E.useAR,
      useSpell: E.useSpell,
      useStatus: E.useStatus,
      objectiveGain: c,
      rankingScore: ut,
      efficiency: R || !V ? void 0 : 100 / (1 + Math.max(0, c) / 100),
      paidPoints: ct(k.stats) - ct(j),
      budget: A,
      method: F ? "dynamic programming" : B ? "bounded balance search" : "exhaustive search",
      checked: J,
    };
  }
  const ke = ["melee", "weaponCatalyst", "staff", "seal", "dual"],
    Ie = [
      _.DAGGER,
      _.STRAIGHT_SWORD,
      _.GREATSWORD,
      _.COLOSSAL_SWORD,
      _.CURVED_SWORD,
      _.CURVED_GREATSWORD,
      _.KATANA,
      _.TWINBLADE,
      _.THRUSTING_SWORD,
      _.HEAVY_THRUSTING_SWORD,
      _.AXE,
      _.GREATAXE,
      _.HAMMER,
      _.GREAT_HAMMER,
      _.FLAIL,
      _.SPEAR,
      _.GREAT_SPEAR,
      _.HALBERD,
      _.REAPER,
      _.FIST,
      _.CLAW,
      _.WHIP,
      _.COLOSSAL_WEAPON,
      _.HAND_TO_HAND,
      _.PERFUME_BOTTLE,
      _.THROWING_BLADE,
      _.BACKHAND_BLADE,
      _.LIGHT_GREATSWORD,
      _.GREAT_KATANA,
      _.BEAST_CLAW,
      _.TORCH,
    ];
  function ie(t) {
    if (t.weaponType === _.DUAL_CATALYST) return "dual";
    if (t.weaponType === _.GLINTSTONE_STAFF) return "staff";
    if (t.weaponType === _.SACRED_SEAL) return "seal";
    if (Ie.includes(t.weaponType))
      return t.sorceryTool || t.incantationTool ? "weaponCatalyst" : "melee";
  }
  const Oe = {
      damage: [0.25, 0.75, 0, 0],
      poise: [0.25, 0.35, 0.4, 0],
      stance: [0.2, 0.1, 0.7, 0],
      critical: [0.25, 0.25, 0, 0.5],
    },
    Mt = (t) => t === "melee" || t === "weaponCatalyst";
  function Le(t, e) {
    var a;
    const n = ie(t);
    return !n || !e.groups.includes(n)
      ? !1
      : Mt(n)
      ? (!e.categories.length || e.categories.includes(t.weaponType)) &&
        (!e.physical.length ||
          e.physical.some((u) => {
            var l;
            return (l = t.physicalAttackTypes) == null ? void 0 : l.includes(u);
          })) &&
        (!((a = e.affinities) != null && a.length) || e.affinities.includes(t.affinityId))
      : !0;
  }
  const se = (t) => JSON.stringify([t.weaponName, t.affinityId, t.variant ?? ""]),
    $t = (t) => Math.max(0, Math.min(1, t)),
    Ne = { str: 99, dex: 99, int: 99, fai: 99, arc: 99 },
    re = (t) => (t.length ? t.reduce((e, n) => e + n, 0) / t.length : 0),
    Ge = 1e-8;
  function Pe(t, e, n, a, u, l, N, v) {
    if (t === "general" || !Mt(e))
      return v === void 0 ? 0.7 * n + 0.3 * a : 0.5 * n + 0.3 * a + 0.2 * v;
    const [y, A, x, L] = Oe[t],
      D = v === void 0 ? n : (5 * n + 2 * v) / 7;
    return y * D + A * u + x * l + L * N;
  }
  function we(t, e = () => {}) {
    var rt, R;
    const { catalog: n, scenario: a, investment: u, filters: l } = t,
      N = l.focus ?? "general";
    if (!Ot(a.attributes, u)) throw Error("The optimized attributes no longer satisfy the budget.");
    const v = new Set(t.excludedIds),
      y = new Set(t.selectedFamilies),
      A = [];
    let x = 0,
      L = 0,
      D = 0;
    for (const i of n) {
      if (v.has(se(i)) || y.has(i.weaponName) || !Le(i, l)) continue;
      const m = ie(i),
        p = Zt(i, a),
        w = (c) => St({ ...p, attributes: c, investedAttributes: c, skipScalingEfficiency: !0 }),
        P = w(a.attributes);
      if (P.ineffectiveAttributes.length) continue;
      const f = w(Ne),
        r = pt(i, P),
        C = pt(i, f),
        b = (m === "melee" || m === "weaponCatalyst") && r.ar > 0,
        B = [
          ...(b ? ["ar"] : []),
          ...(i.sorceryTool ? ["sorcery"] : []),
          ...(i.incantationTool ? ["incantation"] : []),
        ];
      if (!B.length) continue;
      const F = et.reduce((c, g) => c + (P.baseAttackPower[g] ?? 0), 0),
        J = B.map((c) => ({
          value: (r[c] ?? 0) - (c === "ar" ? F : 100),
          maximum: (C[c] ?? 0) - (c === "ar" ? F : 100),
        })).filter((c) => c.maximum > Ge);
      if (!J.length) continue;
      const X = 100 * re(J.map((c) => $t(c.value / c.maximum)));
      if (!Number.isFinite(X)) continue;
      const mt = m === "melee" ? "ar" : m === "weaponCatalyst" ? "equal" : "spell",
        nt = ee(i, P, mt),
        ot = et
          .filter(
            (c) =>
              (nt.useAR && (P.baseAttackPower[c] ?? 0) > 0) ||
              (nt.useSpell &&
                ((c === z.MAGIC && i.sorceryTool) || (c === z.HOLY && i.incantationTool))),
          )
          .every((c) => {
            var g;
            return !Object.keys(((g = i.attackElementInfluence) == null ? void 0 : g[c]) ?? {})
              .length;
          }),
        tt = {
          ar: b ? r.ar : 0,
          ...(r.sorcery !== void 0 ? { sorcery: r.sorcery } : {}),
          ...(r.incantation !== void 0 ? { incantation: r.incantation } : {}),
        },
        $ = i.poise * 10 * (((rt = P.attributeBonusMultipliers) == null ? void 0 : rt.poise) ?? 1),
        ut =
          (100 + i.crit) * (((R = P.attributeBonusMultipliers) == null ? void 0 : R.critical) ?? 1);
      A.push({
        id: se(i),
        name: i.name,
        family: i.weaponName,
        type: i.weaponType,
        group: m,
        affinityId: i.affinityId,
        physical: i.physicalAttackTypes,
        upgrade: p.upgradeLevel,
        metrics: tt,
        poise: $,
        critical: ut,
        utilization: X,
        score: 0,
        performance: 0,
        weapon: i,
        priority: mt,
        channels: B,
        additive: ot,
      }),
        x++,
        x % 256 === 0 && e(`Screened ${x.toLocaleString()} compatible variants…`);
    }
    const Y = new Map();
    for (const i of A)
      for (const m of i.channels) {
        const p = `${i.group}:${i.type}:${m}`;
        Y.set(p, Math.max(Y.get(p) ?? 0, i.metrics[m] ?? 0));
      }
    const q = { ar: 0, poise: 0, critical: 0 };
    for (const i of A)
      Mt(i.group) &&
        ((q.ar = Math.max(q.ar, i.metrics.ar)),
        (q.poise = Math.max(q.poise, i.poise)),
        (q.critical = Math.max(q.critical, i.critical)));
    const E = (i, m) => (m > 0 ? 100 * $t(i / m) : 0),
      j = (i) =>
        Pe(
          N,
          i.group,
          i.utilization,
          i.performance,
          E(i.metrics.ar, q.ar),
          E(i.poise, q.poise),
          E(i.critical, q.critical),
          i.efficiency,
        );
    for (const i of A)
      (i.performance =
        100 *
        re(
          i.channels.map((m) =>
            $t((i.metrics[m] ?? 0) / Math.max(1, Y.get(`${i.group}:${i.type}:${m}`) ?? 0)),
          ),
        )),
        (i.score = j(i));
    const o = new Map();
    for (const i of A)
      if (Mt(i.group)) {
        const m = JSON.stringify([i.group, i.family]),
          p = o.get(m) ?? [];
        p.push(i), o.set(m, p);
      }
    const T = (i) => {
        const p = (o.get(JSON.stringify([i.group, i.family])) ?? [])
          .filter((w) => w.affinityId !== i.affinityId && w.upgrade === i.upgrade)
          .sort((w, P) => P.metrics.ar - w.metrics.ar || w.id.localeCompare(P.id))[0];
        return p
          ? {
              name: p.name,
              affinityId: p.affinityId,
              ar: p.metrics.ar,
              poise: p.poise,
              critical: p.critical,
            }
          : void 0;
      },
      H = (i, m) =>
        m.score - i.score ||
        m.performance - i.performance ||
        i.name.localeCompare(m.name) ||
        i.id.localeCompare(m.id),
      V = [];
    for (const i of ke) {
      const m = A.filter((r) => r.group === i).sort(H),
        p = new Map(),
        w = [],
        P = N !== "general" && Mt(i) ? 2 : 1;
      for (const r of m) {
        const C = p.get(r.family) ?? 0;
        if (
          !(C >= P || (!C && p.size >= 6)) &&
          (p.set(r.family, C + 1), w.push(r), w.length === 6 * P)
        )
          break;
      }
      for (const r of w) {
        if (!r.additive) {
          D++;
          continue;
        }
        e(`Checking budget efficiency: ${r.name}…`);
        const C = Ce({
          weapon: r.weapon,
          scenario: a,
          investment: { ...u, priority: r.priority, strategy: "maximum" },
          locked: [],
        });
        (r.efficiency = C.efficiency), (r.score = j(r)), L++;
      }
      const f = new Set();
      for (const r of w.sort(H))
        if (
          !f.has(r.family) &&
          (f.add(r.family),
          V.push({
            id: r.id,
            name: r.name,
            family: r.family,
            type: r.type,
            group: r.group,
            affinityId: r.affinityId,
            physical: r.physical,
            upgrade: r.upgrade,
            metrics: r.metrics,
            poise: r.poise,
            critical: r.critical,
            utilization: r.utilization,
            efficiency: r.efficiency,
            score: r.score,
            alternative: N !== "general" ? T(r) : void 0,
          }),
          f.size === 2)
        )
          break;
    }
    return { items: V, screened: x, compared: L, nonlinearSkipped: D };
  }
  const jt = (t) => self.postMessage(t);
  self.onmessage = ({ data: t }) => {
    try {
      jt({ kind: "result", result: we(t, (e) => jt({ kind: "progress", message: e })) });
    } catch (e) {
      jt({ kind: "error", message: e instanceof Error ? e.message : String(e) });
    }
  };
})();
