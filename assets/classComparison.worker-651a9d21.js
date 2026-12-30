(function () {
  "use strict";
  const W = ["str", "dex", "int", "fai", "arc"],
    xt = { str: 8, dex: 10, int: 7, fai: 6, arc: 6 };
  function Dt(e, t = xt) {
    const n = { ...t };
    for (const i of W) n[i] += (e == null ? void 0 : e[i]) ?? 0;
    return n;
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
    _t = [j.POISON, j.SCARLET_ROT, j.BLEED, j.FROST, j.SLEEP, j.MADNESS, j.DEATH_BLIGHT];
  [...et, ..._t];
  const ut = 1e-8,
    rt = 99,
    Et = 5,
    se = 1,
    Yt = 1,
    Kt = 2;
  function Vt(e) {
    return e <= ut
      ? "capped"
      : e + ut >= Kt
      ? "efficient"
      : e + ut >= Yt
      ? "diminishing"
      : "severe";
  }
  const re = (e) => Math.floor(e + 1e-9),
    ie = {
      efficient: "Efficient scaling",
      diminishing: "Diminishing returns",
      severe: "Severe diminishing returns",
      capped: "Hard capped",
    };
  function ae(e, t) {
    const { values: n, displayed: i, min: o } = e;
    if (t < o || t > rt || !Number.isFinite(n[t])) return;
    let r = o;
    for (let a = o; a < rt; a++) n[a + 1] - n[a] > ut && (r = a + 1);
    let R = r;
    const g = Math.min(Et, rt - o);
    if (g > 0) {
      let a = o - 1;
      for (let y = o; y + g <= rt; y++) n[y + g] - n[y] + ut >= se * g && (a = y);
      a < rt - g && (R = Math.min(r, Math.max(o, a + 1)));
    }
    const d = [];
    for (let a = o; a < r; a++) {
      const y = Math.min(r, a + Et),
        _ = Math.max(0, (n[y] - n[a]) / (y - a));
      d[a] = _ + ut >= Kt ? 0 : _ + ut >= Yt ? 1 : 2;
    }
    const A = [],
      I = [],
      N = [];
    for (let a = o; a < r; a++) {
      let y = d[a];
      for (let Y = a + 1; Y < Math.min(r, a + Et); Y++) y = Math.min(y, d[Y]);
      A[a] = y;
      const _ = A[a - 1] ?? 0;
      y >= 1 && _ < 1 && I.push(a), y >= 2 && _ < 2 && N.push(a);
    }
    const G = Math.min(r, t + Et),
      z = G > t ? (n[G] - n[t]) / (G - t) : 0,
      Q = t >= r ? "capped" : z <= ut ? "severe" : Vt(z);
    let M = n[t],
      $ = i[t];
    for (let a = t + 1; a <= rt; a++) (M = Math.max(M, n[a])), ($ = Math.max($, i[a]));
    return {
      stage: Q,
      next: t === rt ? 0 : n[t + 1] - n[t],
      remaining: Math.max(0, M - n[t]),
      soft: I,
      severe: N,
      hard: r,
      practical: R,
      displayedNext: t === rt ? 0 : i[t + 1] - i[t],
      displayedRemaining: Math.max(0, $ - i[t]),
    };
  }
  function Xt(e, t, n) {
    const i = Math.min(rt, t + Math.max(0, Math.trunc(n)));
    let o = 0,
      r = 0;
    for (let R = t + 1; R <= i; R++) {
      const g = e[R] - e[t];
      Number.isFinite(g) && ((r = Math.max(r, g)), R - t <= Et && (o = Math.max(o, g / (R - t))));
    }
    return { rate: o, potential: r, end: i };
  }
  function Jt(e, t, n = e) {
    return e <= ut || t <= ut ? "capped" : Vt(n);
  }
  function Qt(e) {
    const {
        weapon: t,
        attributes: n,
        upgradeLevel: i,
        ineffectiveAttackPowerTypes: o,
        requirementStrength: r,
        effectiveStrength: R,
        evaluate: g,
        metric: d = "ar",
        remainingAttributePoints: A,
      } = e,
      I = d === "spell",
      N = I ? "spell scaling" : "AR",
      G = new Map(),
      z = new Map(),
      Q = new Map();
    function M(S, m) {
      const P = S + ":" + m;
      let L = Q.get(P);
      return L || ((L = g({ ...n, [S]: m })), Q.set(P, L)), L;
    }
    function $(S, m) {
      var ct, Z;
      const P = S + ":" + m;
      if (G.has(P)) return G.get(P);
      if ((G.set(P, void 0), o.includes(S))) return;
      const L = I ? 100 : t.attack[i][S] ?? 0,
        q = (ct = t.attackElementCorrect[S]) == null ? void 0 : ct[m],
        U = t.attributeScaling[i][m] ?? 0,
        c = t.attributeScaling[0][m] ?? 0,
        f = q === !0 ? U : q && c ? (q * U) / c : 0;
      if (!L || !f || !Number.isFinite(f)) return;
      const O = t.requirements[m] ?? 0;
      let b = Math.max(1, xt[m]);
      for (; b < rt && (m === "str" ? r(b) : b) < O; ) b++;
      const B = t.calcCorrectGraphs[S];
      if (!B) return;
      const F = [],
        T = Object.keys(((Z = t.attackElementInfluence) == null ? void 0 : Z[S]) ?? {}).length > 0;
      for (let H = b; H <= rt; H++)
        if (
          ((F[H] = T ? M(m, H)[S] ?? 0 : L * f * B[m === "str" ? R(H) : H]), !Number.isFinite(F[H]))
        )
          return;
      if (!T && B.every((H) => Math.abs(H - B[1]) <= ut)) return;
      const J = n[m];
      if (!Number.isFinite(F[J])) return;
      const X = M(m, J)[S];
      if (X === void 0 || !Number.isFinite(X)) return;
      const ht = X - (I ? 0 : L) - F[J],
        st = [];
      for (let H = b; H <= rt; H++) st[H] = re(F[H] + ht);
      const V = { values: F, displayed: st, min: b };
      return G.set(P, V), V;
    }
    const a = new Map();
    function y(S) {
      if (a.has(S)) return a.get(S);
      a.set(S, void 0);
      const m = et.map((c) => $(c, S)).filter((c) => c !== void 0);
      if (!m.length) return;
      const P = Math.max(...m.map((c) => c.min)),
        L = [];
      for (let c = P; c <= rt; c++) L[c] = m.reduce((f, O) => f + O.values[c], 0);
      const q = [];
      for (let c = P; c <= rt; c++) q[c] = m.reduce((f, O) => f + O.displayed[c], 0);
      const U = { values: L, displayed: q, min: P };
      return a.set(S, U), U;
    }
    function _(S, m) {
      const P = (q) => (q >= 0 ? "+" : "") + q.toFixed(2),
        L = ie[m.stage];
      return (
        S.toUpperCase() +
        " " +
        n[S] +
        ": " +
        L +
        `
Next point: ` +
        P(m.next) +
        " " +
        N +
        " (" +
        (m.displayedNext >= 0 ? "+" : "") +
        m.displayedNext +
        ` displayed)
Remaining potential: ` +
        m.remaining.toFixed(2) +
        " " +
        N +
        " (" +
        m.displayedRemaining +
        ` displayed)
Estimated soft caps: ` +
        (m.soft.join(", ") || "none") +
        `
Severe diminishing returns: ` +
        (m.severe.join(", ") || "none") +
        `
Practical threshold: ` +
        m.practical +
        (m.practical === m.hard ? " (no earlier practical threshold)" : "") +
        `
Mathematical hard cap: ` +
        m.hard +
        (m.hard === rt ? " (stat limit)" : "")
      );
    }
    const Y = new Map();
    function ot(S) {
      const m = I ? String(S) : "total AR",
        P = Y.get(m);
      if (P) return P;
      const L = new Map();
      let q = 0;
      if (A !== void 0 && A > 0)
        for (const c of W) {
          const f = I && S !== void 0 ? $(S, c) : y(c);
          if (!f) continue;
          const O = Xt(f.values, n[c], A).rate;
          L.set(c, O), (q = Math.max(q, O));
        }
      const U = { rates: L, bestRate: q };
      return Y.set(m, U), U;
    }
    return (S, m) => {
      const P = String(S) + ":" + String(m);
      if (z.has(P)) return z.get(P);
      if (
        (z.set(P, void 0),
        (I && (S === void 0 || !(t.sorceryTool || t.incantationTool))) ||
          (S !== void 0 && (!et.includes(S) || o.includes(S))) ||
          (S === void 0 && o.some((b) => et.includes(b))))
      )
        return;
      const L = [],
        { rates: q, bestRate: U } = ot(S);
      for (const b of m ? [m] : W) {
        const B = S === void 0 ? y(b) : $(S, b);
        if (!B) continue;
        const F = ae(B, n[b]);
        if (F)
          if (A === void 0) L.push({ attribute: b, analysis: F });
          else {
            const T = Xt(B.values, n[b], A),
              J = T.rate > ut ? q.get(b) ?? T.rate : 0;
            L.push({ attribute: b, analysis: F, budget: T, rankRate: J });
          }
      }
      if (!L.length) return;
      A !== void 0
        ? L.sort((b, B) => (B.rankRate ?? 0) - (b.rankRate ?? 0))
        : L.sort(
            (b, B) =>
              +(b.analysis.stage === "capped") - +(B.analysis.stage === "capped") ||
              B.analysis.next - b.analysis.next ||
              B.analysis.remaining - b.analysis.remaining,
          );
      const c = L[0];
      let f;
      const O = {
        stage: A === void 0 ? c.analysis.stage : Jt(c.rankRate ?? 0, U),
        get title() {
          return (
            f ??
            (f =
              (m && !I
                ? "Total weapon AR"
                : (I ? "This spell scaling type" : "This damage type") +
                  (L.length > 1
                    ? (A === void 0
                        ? " — colour follows best uncapped stat (if any): "
                        : " — best affordable contributing stat (if any): ") +
                      c.attribute.toUpperCase()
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
                  L.map((b) => {
                    var B, F, T;
                    return (
                      b.attribute.toUpperCase() +
                      ": affordable average " +
                      (((B = b.budget) == null ? void 0 : B.rate) ?? 0).toFixed(2) +
                      " " +
                      N +
                      "/point; ranking rate " +
                      (b.rankRate ?? 0).toFixed(2) +
                      " " +
                      (I ? "spell scaling" : "total AR") +
                      "/point; single-stat affordable gain up to +" +
                      (((F = b.budget) == null ? void 0 : F.potential) ?? 0).toFixed(2) +
                      " (through effective " +
                      ((T = b.budget) == null ? void 0 : T.end) +
                      ")."
                    );
                  }).join(`
`) +
                  `
Each estimate spends the same shared pool separately; do not add them together. Not a globally optimal allocation. Unrestricted cap reference below:`) +
              `

` +
              L.map((b) => _(b.attribute, b.analysis)).join(`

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
      return z.set(P, O), O;
    };
  }
  const St = [
    [j.POISON, "poison", "Poison"],
    [j.SCARLET_ROT, "rot", "Scarlet rot"],
    [j.BLEED, "bleed", "Blood loss"],
    [j.FROST, "frost", "Frost"],
    [j.SLEEP, "sleep", "Sleep"],
    [j.MADNESS, "madness", "Madness"],
    [j.DEATH_BLIGHT, "deathBlight", "Death blight"],
  ];
  function Ct(e, t) {
    return _t.filter((n) => {
      var i;
      return (((i = e.attack[t]) == null ? void 0 : i[n]) ?? 0) > 0;
    });
  }
  function oe(e, t) {
    return Ct(e, t).length > 0;
  }
  function ce(e, t, n = !0) {
    var o, r, R;
    const i = {};
    for (const [g, d] of St)
      (((o = e.attack[t.upgradeLevel]) == null ? void 0 : o[g]) ?? 0) > 0 &&
        (i[d] = n
          ? ((r = t.effectiveStatusBuildup) == null ? void 0 : r[g]) ?? t.attackPower[g] ?? 0
          : ((R = t.nativeStatusBuildup) == null ? void 0 : R[g]) ?? t.attackPower[g] ?? 0);
    return i;
  }
  function le(e, t, n) {
    return (
      !n ||
      !e.statusAdditionalCalcCorrectGraph ||
      Ct(e, t).every((i) =>
        Object.entries(e.attackElementCorrect[i] ?? {}).every(
          ([o, r]) => o === "arc" || !r || !e.attributeScaling[t][o],
        ),
      )
    );
  }
  function ue(e, t, n, i) {
    return Ct(e, t).some((o) => {
      var r;
      return (
        !!((r = e.attackElementCorrect[o]) != null && r[n]) ||
        (n === "arc" && i && !!e.statusAdditionalCalcCorrectGraph)
      );
    });
  }
  const fe = {
    equal: "Equal priority",
    ar: "AR priority",
    spell: "Spell scaling priority",
    status: "Status buildup",
    arStatus: "Status buildup",
  };
  function de(e) {
    return e === "status"
      ? "arStatus"
      : e === "ar" || e === "spell" || e === "arStatus"
      ? e
      : "equal";
  }
  function ge(e, t, n, i = !1) {
    return e === "arStatus"
      ? t && i
        ? e
        : i
        ? "status"
        : t
        ? "ar"
        : "equal"
      : (e === "status" && !i) || (e === "ar" && !t) || (e === "spell" && !n)
      ? "equal"
      : e;
  }
  function Ft(e, t) {
    const n = oe(e, t.upgradeLevel);
    return {
      ar: et.some((i) => (t.baseAttackPower[i] ?? 0) > 0),
      spell: !!(e.sorceryTool || e.incantationTool),
      ...(n ? { status: !0 } : {}),
    };
  }
  function Ht(e, t, n, i) {
    let o = ge(e, t, n, i);
    return (
      !t && !n && i && (o = "status"),
      {
        priority: o,
        useAR: t && (o === "arStatus" || o === "ar" || o === "equal"),
        useSpell: n && (o === "spell" || o === "equal"),
        useStatus: i && (o === "status" || o === "arStatus"),
      }
    );
  }
  const at = 1e-8,
    me = 5,
    he = 5,
    kt = (e) => W.reduce((t, n) => t + e[n], 0),
    Rt = (e) => et.reduce((t, n) => t + (e.attackPower[n] ?? 0), 0),
    It = (e) => W.map((t) => e[t]).join(":");
  function pe(e) {
    const {
        weapon: t,
        invested: n,
        runeBonuses: i,
        startingMinimums: o,
        current: r,
        remaining: R,
        overBudget: g,
        evaluate: d,
      } = e,
      { ar: A, spell: I, status: N } = Ft(t, r),
      { priority: G, useAR: z, useSpell: Q, useStatus: M } = Ht(e.priority, A, I, !!N),
      $ = M ? Ct(t, r.upgradeLevel) : [],
      a = [...(t.sorceryTool ? [j.MAGIC] : []), ...(t.incantationTool ? [j.HOLY] : [])],
      y = Rt(r),
      _ = (l) => l.reduce((v, w) => v + w, 0) / Math.max(1, l.length);
    function Y(l) {
      const v = [];
      return (
        z && v.push(Rt(l)),
        Q && v.push(_(a.map((w) => l.spellScaling[w] ?? 0))),
        M &&
          v.push(
            _(
              $.map((w) => {
                var x;
                return (
                  ((x = l.effectiveStatusBuildup) == null ? void 0 : x[w]) ?? l.attackPower[w] ?? 0
                );
              }),
            ) / 0.5,
          ),
        z && M ? v.reduce((w, x) => w + x, 0) : _(v)
      );
    }
    const ot = Y(r);
    function S(l) {
      return Y(l) - ot;
    }
    function m(l, v) {
      return Math.max(0, Y(l) - Y(v));
    }
    const P = kt(n) + Math.max(0, R),
      L = Dt(i, o),
      q = W.some((l) => n[l] < L[l]),
      U = { stats: n, result: r, score: 0, depth: 0, rate: 0 },
      c = new Map(),
      f = new Map([[It(n), r]]);
    function O(l) {
      const v = It(l);
      let w = f.get(v);
      return w || ((w = d(l)), f.set(v, w)), w;
    }
    const b = new Map(),
      B = new Map();
    let F,
      T,
      J = 0;
    const X = (l, v) =>
      !v || l.rate > v.rate + at || (Math.abs(l.rate - v.rate) <= at && l.score > v.score + at);
    function ht(l) {
      if (l.score <= at || l.result.ineffectiveAttributes.length) return;
      X(l, T) && (T = l), (J = Math.max(J, l.rate));
      const v = W.filter((C) => l.stats[C] > n[C]),
        w = new Map(),
        x = new Map();
      for (const C of v) {
        const s = v.length === 1 ? r : O({ ...l.stats, [C]: n[C] }),
          u = v.length === 1 ? l.rate : (l.score - S(s)) / (l.stats[C] - n[C]),
          h = Math.max(0, Math.min(l.rate, u)),
          k = Math.min(
            m(l.result, r) / l.depth,
            m(l.result, s) / (v.length === 1 ? l.depth : l.stats[C] - n[C]),
          );
        w.set(C, h), x.set(C, k);
        const p = c.get(C);
        h > at &&
          (!p || h > p.rate + at || (Math.abs(h - p.rate) <= at && X(l, p.candidate))) &&
          c.set(C, { candidate: l, rate: h, absoluteRate: k });
      }
      for (const C of et) {
        const s = Math.max(
          0,
          ...v
            .filter((E) => {
              var D;
              return !!((D = t.attackElementCorrect[C]) != null && D[E]);
            })
            .map((E) => w.get(E) ?? 0),
        );
        if (s <= at) continue;
        const u = Math.max(
            0,
            ...v
              .filter((E) => {
                var D;
                return !!((D = t.attackElementCorrect[C]) != null && D[E]);
              })
              .map((E) => x.get(E) ?? 0),
          ),
          h = (E, D) => {
            const tt = E.get(C),
              nt = Math.min(u, D / l.depth);
            (!tt || s > tt.rate + at || (Math.abs(s - tt.rate) <= at && X(l, tt.candidate))) &&
              E.set(C, { candidate: l, rate: s, absoluteRate: nt });
          },
          k = (l.result.attackPower[C] ?? 0) - (r.attackPower[C] ?? 0),
          p = (l.result.spellScaling[C] ?? 0) - (r.spellScaling[C] ?? 0);
        k > at && h(b, k), I && p > at && h(B, p);
      }
      Rt(l.result) > y + at && X(l, F) && (F = l);
    }
    let st = !1;
    function V() {
      if (st || ((st = !0), g || q || (!A && !I && !N))) return;
      const l = W.filter(
        (x) =>
          (t.requirements[x] ?? 0) > 0 ||
          et.some((C) => {
            var s;
            return (
              ((A && (r.baseAttackPower[C] ?? 0) > 0) || I) &&
              !!((s = t.attackElementCorrect[C]) != null && s[x]) &&
              !!t.attributeScaling[r.upgradeLevel][x]
            );
          }) ||
          (M &&
            ($.some((C) => {
              var s;
              return !!((s = t.attackElementCorrect[C]) != null && s[x]);
            }) ||
              (x === "arc" && !!t.statusAdditionalCalcCorrectGraph))),
      );
      let v = [U];
      const w = new Set([It(n)]);
      for (let x = 1; x <= me && v.length; x++) {
        const C = [],
          s = (u) => {
            const h = It(u);
            if (w.has(h)) return;
            w.add(h);
            const k = O(u);
            if (k.ineffectiveAttributes.some((D) => !r.ineffectiveAttributes.includes(D))) return;
            const p = S(k);
            if (!Number.isFinite(p)) return;
            const E = { stats: u, result: k, score: p, depth: x, rate: p / x };
            ht(E), C.push(E);
          };
        for (const u of v)
          for (const h of l) {
            if (u.stats[h] < n[h] || u.stats[h] >= 99) continue;
            const k = { ...u.stats, [h]: u.stats[h] + 1 };
            kt(k) <= P && s(k);
            for (const p of W)
              p !== h && u.stats[p] <= n[p] && u.stats[p] > L[p] && s({ ...k, [p]: k[p] - 1 });
          }
        C.sort(
          (u, h) =>
            u.result.ineffectiveAttributes.length - h.result.ineffectiveAttributes.length ||
            h.score - u.score,
        ),
          (v = C.slice(0, he));
      }
      f.clear();
    }
    const ct = M
        ? fe[G]
        : z && Q
        ? "Equal priority (average AR and casting gains)"
        : z
        ? "AR priority"
        : Q
        ? "Spell scaling priority"
        : "No applicable objective",
      Z = (l) => (l >= 0 ? "+" : "") + l.toFixed(2),
      H = (l) => {
        const v = W.filter((x) => l.stats[x] !== n[x])
            .map((x) => `${x.toUpperCase()} ${n[x]} → ${l.stats[x]}`)
            .join(", "),
          w = a
            .map(
              (x) =>
                `${x === j.MAGIC ? "Sorcery" : "Incantation"}: ${Z(
                  (l.result.spellScaling[x] ?? 0) - (r.spellScaling[x] ?? 0),
                )}`,
            )
            .join("; ");
        return `${v}
AR: ${Z(Rt(l.result) - y)}${w ? " · " + w : ""}${$.map((x) => {
          var C, s, u;
          return (
            " · " +
            (((C = St.find(([h]) => h === x)) == null ? void 0 : C[2]) ?? x) +
            ": " +
            Z(
              (((s = l.result.effectiveStatusBuildup) == null ? void 0 : s[x]) ??
                l.result.attackPower[x] ??
                0) -
                (((u = r.effectiveStatusBuildup) == null ? void 0 : u[x]) ?? r.attackPower[x] ?? 0),
            )
          );
        }).join("")}
Objective: ${Z(l.score)} units (${Z(l.rate)} per move); ${l.depth} move(s), ${
          kt(l.stats) - kt(n)
        } new point(s).`;
      },
      ft = new Map();
    return (l, v, w) => {
      if (
        (l === "spell" && (!I || v === void 0 || !et.includes(v))) ||
        (l === "ar" && v !== void 0 && (!et.includes(v) || !(r.baseAttackPower[v] ?? 0))) ||
        (l === "ar" && v === void 0 && w === void 0 && !A) ||
        (w &&
          !t.attributeScaling[r.upgradeLevel][w] &&
          !(M && w === "arc" && t.statusAdditionalCalcCorrectGraph)) ||
        (v !== void 0 && r.ineffectiveAttackPowerTypes.includes(v)) ||
        (l === "ar" &&
          !w &&
          v === void 0 &&
          r.ineffectiveAttackPowerTypes.some((E) => et.includes(E)))
      )
        return;
      V();
      const x = `${l}:${v}:${w}`,
        C = ft.get(x);
      if (C) return C;
      const s = w ? c.get(w) : v !== void 0 ? (l === "spell" ? B : b).get(v) : void 0,
        u = w || v !== void 0 ? (s == null ? void 0 : s.candidate) : M ? T : F,
        h =
          (s == null ? void 0 : s.absoluteRate) ??
          (u ? (M ? m(u.result, r) : Math.min(m(u.result, r), Rt(u.result) - y)) / u.depth : 0);
      let k;
      const p = {
        stage: Jt((s == null ? void 0 : s.rate) ?? (u == null ? void 0 : u.rate) ?? 0, J, h),
        get title() {
          return k !== void 0
            ? k
            : (k =
                `${ct} — joint investment guidance
${R} point(s) available. ${
                  q
                    ? o
                      ? "Entered stats below class/rune-adjusted minimum; correct them before searching."
                      : "Entered stats below rune-adjusted minimum; correct them before searching."
                    : g
                    ? "Current allocation exceeds budget; reduce invested stats first."
                    : "Both spending and transfers are checked together."
                }
` +
                (u
                  ? `Best found improving plan for this cell:
${H(u)}`
                  : "No improving plan for this cell found within the search. Grey is not necessarily a hard cap.") +
                (T
                  ? `

Best overall plan found:
${H(T)}`
                  : `
No improving legal allocation found within the search.`) +
                `

Colours use unrounded numerical gain per move: green ≥2, yellow ≥1 and below 2, orange above 0 and below 1. Grey means no improving plan found, not necessarily a hard cap. For status objectives, 0.5 effective buildup equals one guidance unit; combined guidance adds AR and buildup units (optimizer balances normalized progress separately). Equal retains its AR/casting average. Dual casting and multiple statuses are averaged within their channel. One move spends or transfers one point. The bounded five-move search is guidance, not a proof of global optimality.` +
                (s
                  ? `
Conditional ranking rate: ${Z(s.rate)} units per move (limited by its own contribution).`
                  : "") +
                `
Numerical return: ${h.toFixed(2)} unrounded unit(s) per move.`);
        },
      };
      return ft.set(x, p), p;
    };
  }
  const Nt = {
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
  function Wt({ twoHanding: e = !1, weapon: t, attributes: n }) {
    let i = e;
    return (
      t.paired && (i = !1),
      (t.weaponType === Nt.LIGHT_BOW ||
        t.weaponType === Nt.BOW ||
        t.weaponType === Nt.GREATBOW ||
        t.weaponType === Nt.BALLISTA) &&
        (i = !0),
      i ? { ...n, str: Math.floor(n.str * 1.5) } : n
    );
  }
  function Tt({
    weapon: e,
    attributes: t,
    investedAttributes: n = t,
    remainingAttributePoints: i,
    investmentPriority: o,
    runeBonuses: r,
    startingMinimums: R,
    investmentOverBudget: g,
    twoHanding: d,
    upgradeLevel: A,
    disableTwoHandingAttackPowerBonus: I,
    includeArcaneBonus: N,
    ineffectiveAttributePenalty: G = 0.4,
    skipScalingEfficiency: z = !1,
    traceContributions: Q = !1,
  }) {
    var c;
    const M = Wt({ twoHanding: d, weapon: e, attributes: t }),
      $ = Object.entries(e.requirements)
        .filter(([f, O]) => M[f] < O)
        .map(([f]) => f),
      a = Q ? {} : void 0,
      y = [],
      _ = {},
      Y = {},
      ot = {},
      S = {},
      m = {},
      P = {},
      L = {},
      q = e.stability ? e.stability[A] : 0;
    for (const f of [...et, ..._t]) {
      const O = et.includes(f);
      L[f] = e.guardCutRate[A][f];
      const b = e.attack[A][f] ?? 0,
        B = e.attackElementCorrect[f] ?? {},
        F = ((c = e.attackElementInfluence) == null ? void 0 : c[f]) ?? {},
        T = O && Object.keys(F).length > 0;
      let J = 0,
        X = 1;
      const ht = O && $.some((st) => B[st]);
      if ((ht && T && y.push(f), ht && !T)) (X = 1 - G), y.push(f);
      else {
        const st = !I && O ? M : t;
        for (const V of W) {
          const ct = X,
            Z = B[V];
          if (Z) {
            let H;
            if (
              (Z === !0
                ? (H = e.attributeScaling[A][V] ?? 0)
                : (H = (Z * (e.attributeScaling[A][V] ?? 0)) / (e.attributeScaling[0][V] ?? 0)),
              T)
            ) {
              const ft = F[V] ?? 1,
                l = H ? e.calcCorrectGraphs[f][st[V]] * H : 0,
                v = $.includes(V) ? (1 - G) * ft - 1 : ft - 1 + l * ft;
              (X += v), (J = Math.min(J, v));
            } else H && (X += e.calcCorrectGraphs[f][st[V]] * H);
          }
          if (a && O) {
            const H = a[f] ?? (a[f] = {});
            H[V] = (X - ct) * b;
          }
        }
      }
      if ((T && (X = Math.max(X, 1 + J)), b && ((_[f] = b), (Y[f] = b * X), !O))) {
        const st =
            N && e.statusAdditionalCalcCorrectGraph
              ? 100 * e.statusAdditionalCalcCorrectGraph[M.arc]
              : 1,
          V = Y[f];
        ot[f] = V;
        const ct = V * st;
        (S[f] = ct), (Y[f] = ct);
      }
      O && (e.sorceryTool || e.incantationTool) && (P[f] = 100 * X), (m[f] = (X - 1) * 100);
    }
    const U = {
      ...(i === void 0 ? {} : { remainingAttributePoints: i }),
      attributeARContributions: a,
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
      upgradeLevel: A,
      baseAttackPower: _,
      scalingPercent: m,
      attackPower: Y,
      nativeStatusBuildup: ot,
      effectiveStatusBuildup: S,
      guardCutRate: L,
      stability: q,
      spellScaling: P,
      ineffectiveAttributes: $,
      ineffectiveAttackPowerTypes: y,
    };
    return z
      ? U
      : be(
          {
            weapon: e,
            attributes: t,
            investedAttributes: n,
            remainingAttributePoints: i,
            investmentPriority: o,
            runeBonuses: r,
            startingMinimums: R,
            investmentOverBudget: g,
            twoHanding: d,
            upgradeLevel: A,
            disableTwoHandingAttackPowerBonus: I,
            includeArcaneBonus: N,
            ineffectiveAttributePenalty: G,
          },
          U,
        );
  }
  function be(
    {
      weapon: e,
      attributes: t,
      remainingAttributePoints: n,
      investmentPriority: i = "equal",
      runeBonuses: o,
      startingMinimums: r,
      investmentOverBudget: R,
      twoHanding: g,
      upgradeLevel: d,
      disableTwoHandingAttackPowerBonus: A,
      includeArcaneBonus: I,
      ineffectiveAttributePenalty: N = 0.4,
    },
    G,
  ) {
    const { attackPower: z, ineffectiveAttributes: Q } = G;
    let M, $;
    const a = (c) => Wt({ weapon: e, twoHanding: g, attributes: { ...t, str: c } }).str,
      y = (c) => (A ? c : a(c)),
      _ = (c) =>
        Tt({
          weapon: e,
          attributes: c,
          twoHanding: g,
          upgradeLevel: d,
          disableTwoHandingAttackPowerBonus: A,
          includeArcaneBonus: I,
          ineffectiveAttributePenalty: N,
          skipScalingEfficiency: !0,
        }),
      Y = !!o && W.some((c) => o[c] > 0),
      ot = Dt(o, r),
      S = (c) =>
        (!Y && !r) || !c
          ? c
          : {
              stage: c.stage,
              get title() {
                return (
                  (r
                    ? `Starting class prediction floors — entered stats include any active runes; no bonus is added again.
`
                    : `Grafted Rune prediction floors — entered stats already include rune bonuses. No bonus is added again.
`) +
                  W.filter((f) => !!r || ((o == null ? void 0 : o[f]) ?? 0) > 0)
                    .map((f) => `${f.toUpperCase()} minimum ${ot[f]} (entered ${t[f]})`)
                    .join(" · ") +
                  `
Class minimums and rune points cannot be transferred.

` +
                  c.title
                );
              },
            };
    let m;
    const P = () =>
      m ??
      (m = pe({
        weapon: e,
        invested: t,
        remaining: n ?? 0,
        priority: i,
        runeBonuses: o,
        startingMinimums: r,
        overBudget: R,
        current: G,
        evaluate: _,
      }));
    let L;
    const q = () =>
        L ??
        (L = Qt({
          weapon: e,
          attributes: t,
          upgradeLevel: d,
          ineffectiveAttackPowerTypes: G.ineffectiveAttackPowerTypes,
          requirementStrength: a,
          effectiveStrength: y,
          evaluate: (c) => _(c).attackPower,
        })),
      U = (c, f) => {
        if (!c) return;
        let O;
        return {
          stage: c.stage,
          get title() {
            if (O === void 0) {
              const b = f();
              O =
                c.title +
                (b
                  ? `

Unrestricted cap reference:
` + b.title
                  : "");
            }
            return O;
          },
        };
      };
    return {
      ...G,
      evaluateWeaponScenario: (c, f = d, O = !1) =>
        Tt({
          weapon: e,
          attributes: { ...t, ...c },
          twoHanding: g,
          upgradeLevel: Math.max(0, Math.min(e.attack.length - 1, Math.trunc(f))),
          disableTwoHandingAttackPowerBonus: A,
          includeArcaneBonus: I,
          ineffectiveAttributePenalty: N,
          skipScalingEfficiency: !0,
          traceContributions: O,
        }),
      getNextPointARGain: (c) => {
        if ((M ?? (M = new Map()), M.has(c))) return M.get(c);
        const f = t[c];
        let O;
        if (Number.isInteger(f) && f >= 1 && f <= 99) {
          const b = et.reduce((B, F) => B + (z[F] ?? 0), 0);
          if (Number.isFinite(b))
            if (f === 99)
              O = { gain: 0, displayedGain: 0, level: f, atLimit: !0, requirementMet: !1 };
            else {
              const B = Tt({
                  weapon: e,
                  attributes: { ...t, [c]: f + 1 },
                  twoHanding: g,
                  upgradeLevel: d,
                  disableTwoHandingAttackPowerBonus: A,
                  includeArcaneBonus: I,
                  ineffectiveAttributePenalty: N,
                  skipScalingEfficiency: !0,
                }),
                F = et.reduce((T, J) => T + (B.attackPower[J] ?? 0), 0);
              if (Number.isFinite(F)) {
                const T = F - b;
                O = {
                  gain: Math.abs(T) < 1e-8 ? 0 : T,
                  displayedGain: Math.floor(F + 1e-9) - Math.floor(b + 1e-9),
                  level: f,
                  atLimit: !1,
                  requirementMet: Q.includes(c) && !B.ineffectiveAttributes.includes(c),
                };
              }
            }
        }
        return M.set(c, O), O;
      },
      ...(e.sorceryTool || e.incantationTool
        ? {
            getSpellScalingEfficiency: (c) => (
              $ ??
                ($ = Qt({
                  weapon: e,
                  attributes: t,
                  upgradeLevel: d,
                  ineffectiveAttackPowerTypes: G.ineffectiveAttackPowerTypes,
                  requirementStrength: a,
                  effectiveStrength: y,
                  metric: "spell",
                  evaluate: (f) =>
                    Tt({
                      weapon: e,
                      attributes: f,
                      twoHanding: g,
                      upgradeLevel: d,
                      disableTwoHandingAttackPowerBonus: A,
                      includeArcaneBonus: I,
                      ineffectiveAttributePenalty: N,
                      skipScalingEfficiency: !0,
                    }).spellScaling,
                })),
              S(n === void 0 ? $(c) : U(P()("spell", c), () => ($ == null ? void 0 : $(c))))
            ),
          }
        : {}),
      getScalingEfficiency: (c, f) =>
        S(n === void 0 ? q()(c, f) : U(P()("ar", c, f), () => q()(c, f))),
    };
  }
  const $t = { ar: 1, spell: 1, status: 0.1 };
  function Zt(e) {
    const t = e && typeof e == "object" ? e : {},
      n = (i, o) =>
        typeof i == "number" && Number.isFinite(i)
          ? Math.max(0.05, Math.min(10, Math.round(i * 20) / 20))
          : o;
    return { ar: n(t.ar, $t.ar), spell: n(t.spell, $t.spell), status: n(t.status, $t.status) };
  }
  function ve(e) {
    return e.useStatus && !e.useAR && !e.useSpell;
  }
  function Se(e, t, n) {
    const i = (r) => r.reduce((R, g) => R + g, 0) / Math.max(1, r.length),
      o = [];
    return (
      t.useAR && o.push(e.ar / n.ar),
      t.useSpell &&
        o.push(i([e.sorcery, e.incantation].filter((r) => r !== void 0).map((r) => r / n.spell))),
      t.useStatus &&
        o.push(
          i(
            St.map(([, r]) => e[r])
              .filter((r) => r !== void 0)
              .map((r) => r / n.status),
          ),
        ),
      t.useAR && t.useStatus ? o.reduce((r, R) => r + R, 0) : i(o)
    );
  }
  function te(e, t, n) {
    const i = (g) => {
        const d = (n[g] ?? 0) - (t[g] ?? 0);
        return d > 1e-9 ? (100 * ((e[g] ?? 0) - (t[g] ?? 0))) / d : void 0;
      },
      o = i("ar"),
      r = St.map(([, g]) => i(g)).filter((g) => g !== void 0),
      R = r.length ? r.reduce((g, d) => g + d, 0) / r.length : void 0;
    return o === void 0 ? R ?? 0 : R === void 0 ? o : Math.min(o, R) + (0.001 * (o + R)) / 2;
  }
  const jt = [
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
  function Lt(e) {
    return jt.find((t) => t.id === e);
  }
  function Ae(e) {
    var t;
    return ((t = Lt(e)) == null ? void 0 : t.id) ?? "unrestricted";
  }
  function Me(e) {
    var t;
    return ((t = Lt(e)) == null ? void 0 : t.attributes) ?? xt;
  }
  const ye = 722,
    Ee = W.reduce((e, t) => e + 99 - xt[t], 0),
    Ut = (e) => (e !== null && typeof e == "object" && !Array.isArray(e) ? e : {}),
    dt = (e, t, n, i) =>
      typeof e == "number" && Number.isFinite(e) ? Math.max(t, Math.min(n, Math.trunc(e))) : i;
  function Re(e) {
    const t = Ut(e),
      n = Ut(t.graftedRunes),
      i = {
        startingClass: Ae(t.startingClass),
        budget:
          typeof t.budget == "number" && Number.isFinite(t.budget) ? dt(t.budget, 0, Ee, 0) : null,
        priority: de(t.priority),
        ...(t.strategy === "efficient" || t.strategy === "maximum" ? { strategy: t.strategy } : {}),
        ...(t.returns !== void 0 ? { returns: Zt(t.returns) } : {}),
        graftedRunesEnabled: t.graftedRunesEnabled === !0,
        graftedRunes: {
          str: dt(n.str, 0, 4, 0),
          dex: dt(n.dex, 0, 4, 0),
          int: dt(n.int, 0, 4, 0),
          fai: dt(n.fai, 0, 4, 0),
          arc: dt(n.arc, 0, 4, 0),
        },
      },
      o = Lt(i.startingClass);
    if (
      o &&
      t.levelBudget !== void 0 &&
      t.levelBudget !== null &&
      typeof t.levelBudget == "object" &&
      !Array.isArray(t.levelBudget)
    ) {
      const r = Ut(t.levelBudget);
      (i.levelBudget = {
        level: dt(r.level, o.level, ye, o.level),
        vigor: dt(r.vigor, 0, 99, o.vigor),
        mind: dt(r.mind, 0, 99, o.mind),
        endurance: dt(r.endurance, 0, 99, o.endurance),
      }),
        (i.budget = Te(i).budget);
    }
    return i;
  }
  function Te(e) {
    const t = Lt(e.startingClass),
      n = e.levelBudget;
    if (!t || !n) return { earned: 0, reserved: 0, raw: 0, capacity: 0, budget: null };
    const i = n.level - t.level,
      o =
        Math.max(0, n.vigor - t.vigor) +
        Math.max(0, n.mind - t.mind) +
        Math.max(0, n.endurance - t.endurance),
      r = i - o,
      R = Ot(e),
      g = W.reduce((d, A) => d + 99 - R[A], 0);
    return { earned: i, reserved: o, raw: r, capacity: g, budget: r < 0 ? null : Math.min(r, g) };
  }
  function Ot(e) {
    return Dt(
      e != null && e.graftedRunesEnabled ? e.graftedRunes : void 0,
      Me(e == null ? void 0 : e.startingClass),
    );
  }
  function xe(e, t) {
    const n = Ot(t);
    return W.reduce((i, o) => i + Math.max(0, e[o] - n[o]), 0);
  }
  function wt(e, t) {
    const n = Ot(t);
    return (
      t.budget !== null &&
      W.every((i) => Number.isInteger(e[i]) && e[i] >= n[i] && e[i] <= 99) &&
      xe(e, t) <= t.budget
    );
  }
  function Ce(e, t) {
    const {
      attributes: n,
      investedAttributes: i,
      remainingAttributePoints: o,
      investmentPriority: r,
      runeBonuses: R,
      startingMinimums: g,
      investmentOverBudget: d,
      twoHanding: A,
      regularUpgradeLevel: I,
      specialUpgradeLevel: N,
      maxSpecialUpgradeLevel: G,
      disableTwoHandingAttackPowerBonus: z,
      includeArcaneBonus: Q,
      ineffectiveAttributePenalty: M,
    } = t;
    return {
      weapon: e,
      attributes: n,
      investedAttributes: i,
      remainingAttributePoints: o,
      investmentPriority: r,
      runeBonuses: R,
      startingMinimums: g,
      investmentOverBudget: d,
      twoHanding: A,
      disableTwoHandingAttackPowerBonus: z,
      includeArcaneBonus: Q,
      ineffectiveAttributePenalty: M,
      upgradeLevel: e.attack.length - 1 === G ? N : Math.min(I, e.attack.length - 1),
    };
  }
  const bt = 1e-9,
    ee = 5,
    qt = (e, t) => W.every((n) => e[n] === t[n]),
    it = (e) => W.reduce((t, n) => t + e[n], 0),
    Pt = (e, t) => W.reduce((n, i) => n + Math.abs(e[i] - t[i]), 0);
  function mt(e, t, n = !0) {
    return {
      ...ce(e, t, n),
      ar: et.reduce((i, o) => i + (t.attackPower[o] ?? 0), 0),
      ...(e.sorceryTool ? { sorcery: t.spellScaling[j.MAGIC] ?? 0 } : {}),
      ...(e.incantationTool ? { incantation: t.spellScaling[j.HOLY] ?? 0 } : {}),
    };
  }
  function ke(e, t, n, i) {
    const { ar: o, spell: r, status: R } = Ft(e, t),
      { priority: g, useAR: d, useSpell: A, useStatus: I } = Ht(n, o, r, !!R),
      N = mt(e, t),
      G = [];
    if (
      (e.sorceryTool && G.push("sorcery"),
      e.incantationTool && G.push("incantation"),
      !d && !A && !I)
    )
      throw Error("This weapon has no applicable objective.");
    const z = i ? mt(e, i) : N,
      Q = St.map(([, a]) => a).filter((a) => N[a] !== void 0),
      M = (a, y) => (100 * ((y[a] ?? 0) - (N[a] ?? 0))) / Math.max(1, Math.abs(z[a] ?? 0));
    return {
      priority: g,
      useAR: d,
      useSpell: A,
      useStatus: I,
      current: N,
      score: (a) =>
        ((d ? M("ar", a) : 0) +
          (A ? G.reduce((y, _) => y + M(_, a), 0) / G.length : 0) +
          (I ? Q.reduce((y, _) => y + M(_, a), 0) / Q.length : 0)) /
        (Number(d) + Number(A) + Number(I)),
    };
  }
  class At extends Error {}
  function Ie(e, t, n) {
    const { weapon: i, scenario: o, investment: r, locked: R, minimumLocks: g = {} } = e,
      d = o.attributes,
      A = r.budget;
    if (A === null) throw Error("Enable the attribute point budget first.");
    if (!n && !wt(d, r))
      throw Error("Correct the current class/rune minimums or over-budget allocation first.");
    const I = Ce(i, o),
      N = (s) => Tt({ ...I, attributes: s, investedAttributes: s, skipScalingEfficiency: !0 }),
      G = N(d),
      z = Ft(i, G),
      Q = Ht(r.priority, z.ar, z.spell, !!z.status).useStatus,
      M = ke(i, G, r.priority, Q ? N({ str: 99, dex: 99, int: 99, fai: 99, arc: 99 }) : void 0),
      $ = Ot(r),
      a = { ...$ },
      y = { str: 99, dex: 99, int: 99, fai: 99, arc: 99 };
    for (const s of W) {
      const u = g[s];
      if (u !== void 0) {
        if (!Number.isInteger(u) || u < 0 || u > 99)
          throw Error(`Invalid minimum for ${s.toUpperCase()}.`);
        a[s] = Math.max(a[s], u);
      }
      if (R.includes(s)) {
        if (d[s] < a[s])
          throw new At(`${s.toUpperCase()} exact lock is below its requested minimum.`);
        a[s] = y[s] = d[s];
      }
      for (
        ;
        a[s] <= y[s] &&
        Wt({ weapon: i, attributes: a, twoHanding: I.twoHanding })[s] < (i.requirements[s] ?? 0);

      )
        a[s]++;
      if (a[s] > y[s])
        throw new At(
          `Cannot meet ${s.toUpperCase()} requirements with the selected locks or attribute limit.`,
        );
    }
    const _ = A + it($) - it(a);
    if (_ < 0) throw new At("Not enough paid points to meet this weapon's requirements and locks.");
    const Y =
        wt(d, r) && !G.ineffectiveAttributes.length && W.every((s) => d[s] >= a[s] && d[s] <= y[s]),
      ot = N(a);
    if (ot.ineffectiveAttributes.length)
      throw new At("No legal requirement-satisfying minimum allocation.");
    const S = r.strategy === "efficient",
      m = S && M.useAR && M.useStatus,
      P = mt(i, ot),
      L = m ? mt(i, N({ str: 99, dex: 99, int: 99, fai: 99, arc: 99 })) : P,
      q = Zt(r.returns),
      U = (s, u) => {
        const h = mt(i, s),
          k = m ? te(h, P, L) : S && !ve(M) ? Se(h, M, q) - (it(u) - it($)) : M.score(h);
        if (!Number.isFinite(k)) throw Error("Invalid scaling data for this weapon.");
        return k;
      },
      c = U(ot, a),
      f = U(G, d),
      O = et.filter(
        (s) =>
          (M.useAR && (ot.baseAttackPower[s] ?? 0) > 0) ||
          (M.useSpell && ((s === j.MAGIC && i.sorceryTool) || (s === j.HOLY && i.incantationTool))),
      ),
      b = O.every((s) => {
        var u;
        return !Object.keys(((u = i.attackElementInfluence) == null ? void 0 : u[s]) ?? {}).length;
      }),
      B = m && b,
      F = !m && b && (!M.useStatus || le(i, I.upgradeLevel, o.includeArcaneBonus));
    let T,
      J = 0;
    const X = (s, u) =>
        !u ||
        s.score > u.score + bt ||
        (Math.abs(s.score - u.score) <= bt &&
          (it(s.stats) < it(u.stats) ||
            (it(s.stats) === it(u.stats) && Pt(s.stats, d) < Pt(u.stats, d)))),
      ht = (s, u) => {
        var k;
        if (s.some((p) => qt(p.stats, u.stats)) || (s.length && u.score < s[0].score - bt))
          return s;
        const h = Math.max(u.score, ((k = s[0]) == null ? void 0 : k.score) ?? -1 / 0);
        return [...s, u]
          .filter((p) => p.score >= h - bt)
          .sort(
            (p, E) =>
              E.score - p.score || it(p.stats) - it(E.stats) || Pt(p.stats, d) - Pt(E.stats, d),
          )
          .slice(0, ee);
      };
    let st = [];
    const V = (s) => {
        X(s, T) && (T = s), (st = ht(st, s));
      },
      ct = () => {
        J++, J % 32768 === 0 && t(J);
      };
    if ((Y && V({ stats: { ...d }, score: f }), F)) {
      let s = new Map([[0, [{ stats: { ...a }, score: c }]]]),
        u = c;
      for (const h of W) {
        const k = Array.from({ length: Math.min(_, y[h] - a[h]) + 1 }, (E, D) => {
          const tt = { ...a, [h]: a[h] + D };
          return U(N(tt), tt) - c;
        });
        Y && (u += k[d[h] - a[h]]);
        const p = new Map();
        for (const [E, D] of s)
          for (const tt of D)
            for (let nt = 0; nt < k.length && E + nt <= _; nt++) {
              const Mt = { stats: { ...tt.stats, [h]: a[h] + nt }, score: tt.score + k[nt] };
              ct(), p.set(E + nt, ht(p.get(E + nt) ?? [], Mt));
            }
        s = p;
      }
      if (Y && (!Number.isFinite(u) || Math.abs(u - f) > 1e-7))
        throw Error("Additive model verification failed at the current allocation.");
      for (const h of s.values()) for (const k of h) V(k);
    } else if (B) {
      const s = ["ar", ...St.map(([, p]) => p).filter((p) => P[p] !== void 0)],
        u = (p) => {
          const E = mt(i, N(p));
          return s.map((D) => E[D] ?? 0);
        },
        h = (p) => {
          const E = { ar: p[0] };
          return (
            s.forEach((D, tt) => {
              E[D] = p[tt];
            }),
            te(E, P, L)
          );
        },
        k = Math.min(_, y.arc - a.arc);
      for (let p = 0; p <= k; p++) {
        const E = { ...a, arc: a.arc + p },
          D = _ - p,
          tt = u(E),
          nt = W.filter((K) => K !== "arc" && y[K] > a[K])
            .map((K) => ({
              a: K,
              gains: Array.from({ length: Math.min(D, y[K] - a[K]) + 1 }, (vt, gt) =>
                u({ ...E, [K]: a[K] + gt }).map((Bt, pt) => Bt - tt[pt]),
              ),
            }))
            .filter(({ gains: K }) => K.some((vt) => vt.some((gt) => Math.abs(gt) > bt))),
          Mt = Array.from({ length: nt.length + 1 }, () => []);
        Mt[nt.length] = Array.from({ length: D + 1 }, () => s.map(() => 0));
        for (let K = nt.length - 1; K >= 0; K--)
          Mt[K] = Array.from({ length: D + 1 }, (vt, gt) =>
            s.map((Bt, pt) => {
              let yt = -1 / 0;
              for (let lt = 0; lt < nt[K].gains.length && lt <= gt; lt++)
                yt = Math.max(yt, nt[K].gains[lt][pt] + Mt[K + 1][gt - lt][pt]);
              return yt;
            }),
          );
        const ne = (K, vt, gt) => {
          ct();
          const Bt = h(gt.map((lt, zt) => lt + Mt[K][vt][zt] + 1e-7));
          if (T && Bt < T.score - bt) return;
          if (K === nt.length) {
            (!T || h(gt) >= T.score - 1e-7) && V({ stats: { ...E }, score: U(N(E), E) });
            return;
          }
          const { a: pt, gains: yt } = nt[K];
          for (let lt = Math.min(vt, yt.length - 1); lt >= 0; lt--)
            (E[pt] = a[pt] + lt),
              ne(
                K + 1,
                vt - lt,
                gt.map((zt, Le) => zt + yt[lt][Le]),
              );
          E[pt] = a[pt];
        };
        ne(0, D, tt);
      }
    } else {
      const s = { ...a },
        u = W.filter(
          (k) =>
            y[k] > a[k] &&
            (O.some((p) => {
              var E;
              return !!((E = i.attackElementCorrect[p]) != null && E[k]);
            }) ||
              (M.useStatus && ue(i, I.upgradeLevel, k, o.includeArcaneBonus))),
        ),
        h = (k, p) => {
          if (k === u.length) {
            const D = N(s);
            ct();
            const tt = U(D, s);
            !D.ineffectiveAttributes.length &&
              (!T || tt >= T.score - bt) &&
              V({ stats: { ...s }, score: tt });
            return;
          }
          const E = u[k];
          for (let D = 0; D <= Math.min(p, y[E] - a[E]); D++) (s[E] = a[E] + D), h(k + 1, p - D);
        };
      h(0, _);
    }
    if (!T) throw Error("No legal allocation found.");
    const Z = N(T.stats),
      H = mt(i, Z),
      ft = U(Z, T.stats),
      l = M.score(H),
      v = (s) => wt(s, r) && W.every((u) => s[u] >= a[u] && s[u] <= y[u]);
    if (Z.ineffectiveAttributes.length || !v(T.stats) || Math.abs(ft - T.score) > 1e-7)
      throw Error("Optimizer verification failed; no allocation was applied.");
    if (Y && ft < f - bt) throw Error("Optimizer found a worse allocation.");
    const w = [],
      x = (s) => {
        if (
          w.length >= ee - 1 ||
          !v(s) ||
          it(s) !== it(T.stats) ||
          qt(s, T.stats) ||
          w.some((h) => qt(h, s))
        )
          return;
        const u = N(s);
        !u.ineffectiveAttributes.length && Math.abs(U(u, s) - ft) <= 1e-7 && w.push({ ...s });
      };
    for (const s of st) x(s.stats);
    const C = T.stats;
    for (const s of W)
      for (const u of [-1, 1]) {
        x({ ...C, [s]: C[s] + u });
        for (const h of W) h !== s && x({ ...C, [s]: C[s] + u, [h]: C[h] - u });
      }
    return {
      stats: T.stats,
      alternatives: w,
      minimums: a,
      current: M.current,
      optimal: H,
      nativeCurrent: mt(i, G, !1),
      nativeOptimal: mt(i, Z, !1),
      priority: M.priority,
      useAR: M.useAR,
      useSpell: M.useSpell,
      useStatus: M.useStatus,
      objectiveGain: l,
      rankingScore: ft,
      efficiency: S || !Y ? void 0 : 100 / (1 + Math.max(0, l) / 100),
      paidPoints: it(T.stats) - it($),
      budget: A,
      method: F ? "dynamic programming" : B ? "bounded balance search" : "exhaustive search",
      checked: J,
    };
  }
  function Ne(e, t = () => {}) {
    if (!e.investment.levelBudget && !wt(e.scenario.attributes, e.investment))
      throw Error("Enable the budget and correct the current allocation first.");
    const n = [];
    let i = 0;
    for (const r of jt) {
      const R = { id: r.id, label: r.label, best: !1 },
        g = (d) => t({ completed: n.length, total: jt.length, label: r.label, checked: i + d });
      g(0);
      try {
        const d = Re({ ...e.investment, startingClass: r.id });
        if (d.budget === null)
          throw new At("Not enough earned levels for the non-offensive targets.");
        (R.result = Ie({ ...e, investment: d }, g, !0)), (i += R.result.checked);
      } catch (d) {
        if (!(d instanceof At)) throw d;
        R.reason = d.message;
      }
      n.push(R);
    }
    const o = Math.max(...n.flatMap((r) => (r.result ? [r.result.rankingScore] : [])));
    for (const r of n) r.best = !!r.result && Math.abs(r.result.rankingScore - o) <= 1e-7;
    return n.sort((r, R) => {
      var g, d;
      return (
        (((g = R.result) == null ? void 0 : g.rankingScore) ?? -1 / 0) -
          (((d = r.result) == null ? void 0 : d.rankingScore) ?? -1 / 0) ||
        r.label.localeCompare(R.label)
      );
    });
  }
  const Gt = self;
  Gt.onmessage = ({ data: e }) => {
    try {
      const t = Ne(e, (n) => Gt.postMessage({ kind: "progress", progress: n }));
      Gt.postMessage({ kind: "result", rows: t });
    } catch (t) {
      Gt.postMessage({ kind: "error", message: t instanceof Error ? t.message : String(t) });
    }
  };
})();
