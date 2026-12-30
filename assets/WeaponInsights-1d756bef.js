import {
  h as Be,
  i as Q,
  k as oe,
  s as Pe,
  l as Z,
  m as je,
  W as N,
  w as le,
  n as Ee,
  r as v,
  j as e,
  B as u,
  F as J,
  C as K,
  T as l,
  e as O,
  M as P,
  o as ye,
  A as I,
  c as B,
  p as Me,
  q as fe,
  v as ce,
  t as de,
  x as _,
  y as te,
  z as We,
  E as Fe,
  G as q,
  H as U,
  I as Oe,
  J as De,
  K as ue,
  L as xe,
  N as re,
  O as Ie,
  P as Ue,
  Q as Ge,
  R as _e,
  S as He,
  U as Ve,
  D as Ye,
  b as Xe,
  f as Je,
  V as Ke,
  X,
  Y as Ce,
  g as Qe,
} from "./index-6c6453ca.js";
import { L as ae } from "./LinearProgress-d64010f6.js";
function Ze(t, o, j = !0) {
  return {
    ...Pe(t, o, j),
    ar: Z.reduce((c, d) => c + (o.attackPower[d] ?? 0), 0),
    ...(t.sorceryTool ? { sorcery: o.spellScaling[je.MAGIC] ?? 0 } : {}),
    ...(t.incantationTool ? { incantation: o.spellScaling[je.HOLY] ?? 0 } : {}),
  };
}
const ze = (t, o) => (100 * (t - o)) / Math.max(1, Math.abs(o));
function pe(t, o, j) {
  var d, g, r;
  const c = Be({ ...Q(t, o), attributes: j, investedAttributes: j, skipScalingEfficiency: !0 });
  return {
    ...Ze(t, c),
    poise: t.poise * 10 * (((d = c.attributeBonusMultipliers) == null ? void 0 : d.poise) ?? 1),
    critical:
      (100 + t.crit) * (((g = c.attributeBonusMultipliers) == null ? void 0 : g.critical) ?? 1),
    stamina:
      t.stamCost *
      (((r = c.attributeBonusMultipliers) == null ? void 0 : r.staminaCost) ?? 1) *
      100,
    statuses: oe.map((k) => ({ type: k, value: c.attackPower[k] ?? 0 })),
  };
}
const qe = ["standard", "strike", "slash", "pierce"];
function Se(t) {
  return t === "standard" ? "True" : t.charAt(0).toUpperCase() + t.slice(1);
}
const ge = ["melee", "weaponCatalyst", "staff", "seal", "dual"],
  et = [
    N.DAGGER,
    N.STRAIGHT_SWORD,
    N.GREATSWORD,
    N.COLOSSAL_SWORD,
    N.CURVED_SWORD,
    N.CURVED_GREATSWORD,
    N.KATANA,
    N.TWINBLADE,
    N.THRUSTING_SWORD,
    N.HEAVY_THRUSTING_SWORD,
    N.AXE,
    N.GREATAXE,
    N.HAMMER,
    N.GREAT_HAMMER,
    N.FLAIL,
    N.SPEAR,
    N.GREAT_SPEAR,
    N.HALBERD,
    N.REAPER,
    N.FIST,
    N.CLAW,
    N.WHIP,
    N.COLOSSAL_WEAPON,
    N.HAND_TO_HAND,
    N.PERFUME_BOTTLE,
    N.THROWING_BLADE,
    N.BACKHAND_BLADE,
    N.LIGHT_GREATSWORD,
    N.GREAT_KATANA,
    N.BEAST_CLAW,
    N.TORCH,
  ],
  tt = ["general", "damage", "poise", "stance", "critical"],
  at = {
    damage: [0.25, 0.75, 0, 0],
    poise: [0.25, 0.35, 0.4, 0],
    stance: [0.2, 0.1, 0.7, 0],
    critical: [0.25, 0.25, 0, 0.5],
  },
  it = (t) => JSON.stringify([t.weaponName, t.affinityId, t.variant ?? ""]);
function st(t, o) {
  return o ? [...new Set(t.map(it))].sort() : [];
}
const ke = {
    melee: "Melee weapons",
    weaponCatalyst: "Weapon catalysts",
    staff: "Glintstone staves",
    seal: "Sacred seals",
    dual: "Dual catalysts",
  },
  nt = [...et].sort((t, o) => (le.get(t) ?? "").localeCompare(le.get(o) ?? "")),
  Ae = () => ({ groups: [...ge], physical: [], categories: [], affinities: [], focus: "general" }),
  we = {
    general: "General build synergy",
    damage: "Attack power focus",
    poise: "Damage + poise breaking",
    stance: "Maximum poise focus",
    critical: "Critical attack build",
  },
  rt = [...Ee.keys()],
  he = (t) => `${t >= 0 ? "+" : ""}${t.toFixed(2)}`;
function Le({ context: t, optimizerContext: o, stats: j, selectedFamilies: c }) {
  const [d, g] = v.useState(!1),
    [r, k] = v.useState(Ae),
    [M, T] = v.useState(),
    [W, h] = v.useState(""),
    [f, p] = v.useState(""),
    [z, L] = v.useState(!1),
    C = v.useRef(),
    S = () => {
      var s;
      (s = C.current) == null || s.terminate(), (C.current = void 0), L(!1);
    },
    w = () => {
      S(), T(void 0), p(""), h("");
    },
    [a, n] = v.useState(!1),
    b = v.useMemo(
      () =>
        d && a
          ? st(
              t.filteredRows.map(([s]) => s),
              !0,
            )
          : [],
      [d, a, t.filteredRows],
    ),
    $ = JSON.stringify(b);
  v.useEffect(() => {
    var s;
    return (
      (s = C.current) == null || s.terminate(),
      (C.current = void 0),
      T(void 0),
      L(!1),
      p(""),
      h(""),
      () => {
        var y;
        (y = C.current) == null || y.terminate(), (C.current = void 0);
      }
    );
  }, [t.catalog, $]);
  const F = (s) => {
      w(), k(s);
    },
    A = d && t.catalog.some((s) => s.physicalAttackTypes !== void 0),
    x = r.focus ?? "general",
    R = x === "general" ? void 0 : at[x],
    i = () => {
      if ((w(), typeof Worker > "u")) {
        p("Background workers are unavailable in this browser.");
        return;
      }
      try {
        const s = new Worker(
          new URL(
            "/elden-ring-weapon-calculator/assets/buildRecommendations.worker-fa0b66d3.js",
            self.location,
          ),
          { type: "module" },
        );
        (C.current = s),
          L(!0),
          h("Screening the weapon catalog…"),
          (s.onmessage = ({ data: y }) => {
            if (C.current === s) {
              if (y.kind === "progress") {
                h(y.message);
                return;
              }
              S(), y.kind === "result" ? T(y.result) : p(y.message);
            }
          }),
          (s.onerror = (y) => {
            C.current === s && (S(), p(y.message || "Recommendation worker failed."));
          }),
          (s.onmessageerror = () => {
            C.current === s && (S(), p("Could not decode recommendations."));
          }),
          s.postMessage({
            catalog: t.catalog,
            excludedIds: b,
            selectedFamilies: c,
            filters: { ...r, physical: A ? r.physical : [] },
            scenario: { ...o.scenario, attributes: j, investedAttributes: j },
            investment: o.investment,
          });
      } catch (s) {
        S(), p(s instanceof Error ? s.message : String(s));
      }
    };
  return e.jsxs(u, {
    sx: { display: "grid", gap: 1.5, borderTop: 1, borderColor: "divider", pt: 1.5 },
    children: [
      e.jsx(J, {
        control: e.jsx(K, {
          checked: d,
          onChange: (s, y) => {
            w(), g(y);
          },
        }),
        label: "Show Build Synergy Recommendations",
      }),
      d &&
        e.jsxs(e.Fragment, {
          children: [
            e.jsx(l, {
              variant: "body2",
              children:
                "Find up to two compatible items per equipment group using the recommended attributes. Selected weapon families are always excluded. Search the whole catalog by default, regardless of main table filters. Nothing is applied automatically.",
            }),
            e.jsx(J, {
              control: e.jsx(K, {
                size: "small",
                checked: a,
                onChange: (s, y) => {
                  w(), n(y);
                },
              }),
              label: "Exclude weapons already in main table results",
            }),
            e.jsx(l, {
              variant: "caption",
              children:
                "Off by default. Enable only if you want suggestions outside the current table results, including off-page rows. Clearing recommendation filters turns this option off again.",
            }),
            e.jsxs(u, {
              children: [
                e.jsx(l, { variant: "subtitle2", children: "Equipment groups" }),
                e.jsx(u, {
                  sx: { display: "flex", flexWrap: "wrap" },
                  children: ge.map((s) =>
                    e.jsx(
                      J,
                      {
                        control: e.jsx(K, {
                          size: "small",
                          checked: r.groups.includes(s),
                          onChange: (y, m) =>
                            F({
                              ...r,
                              groups: m ? [...r.groups, s] : r.groups.filter((D) => D !== s),
                            }),
                        }),
                        label: ke[s],
                      },
                      s,
                    ),
                  ),
                }),
              ],
            }),
            (r.groups.includes("melee") || r.groups.includes("weaponCatalyst")) &&
              e.jsxs(e.Fragment, {
                children: [
                  e.jsx(O, {
                    select: !0,
                    size: "small",
                    label: "Recommendation focus",
                    value: x,
                    onChange: (s) => F({ ...r, focus: s.target.value }),
                    children: tt.map((s) => e.jsx(P, { value: s, children: we[s] }, s)),
                  }),
                  e.jsxs(l, {
                    variant: "caption",
                    children: [
                      R
                        ? `Ranking weights: compatibility ${Math.round(
                            R[0] * 100,
                          )}% · AR ${Math.round(R[1] * 100)}% · effective poise ${Math.round(
                            R[2] * 100,
                          )}% · effective critical rating ${Math.round(
                            R[3] * 100,
                          )}%. Combat output is compared across eligible melee weapons and weapon catalysts.`
                        : "General synergy ranks by scaling utilization, category-relative output and budget efficiency.",
                      " ",
                      "Dedicated casting tools retain spell-focused rankings. Goals affect discovery only, not optimized attributes or class rankings.",
                    ],
                  }),
                  e.jsx(ye, {
                    multiple: !0,
                    size: "small",
                    options: rt,
                    value: r.affinities ?? [],
                    getOptionLabel: (s) => {
                      var y;
                      return ((y = Ee.get(s)) == null ? void 0 : y.text) ?? String(s);
                    },
                    onChange: (s, y) => F({ ...r, affinities: y }),
                    renderInput: (s) => {
                      var y;
                      return e.jsx(O, {
                        ...s,
                        label: "Focus affinities",
                        placeholder: (y = r.affinities) != null && y.length ? "" : "All affinities",
                      });
                    },
                  }),
                  e.jsx(l, {
                    variant: "caption",
                    children:
                      "Affinity selection applies to melee weapons and weapon catalysts only; no selection allows every affinity. Dedicated casting tools remain eligible.",
                  }),
                  e.jsxs(u, {
                    children: [
                      e.jsx(l, {
                        variant: "subtitle2",
                        children: "Physical attack types (any selected)",
                      }),
                      e.jsx(u, {
                        sx: { display: "flex", flexWrap: "wrap" },
                        children: qe.map((s) =>
                          e.jsx(
                            J,
                            {
                              control: e.jsx(K, {
                                size: "small",
                                disabled: !A,
                                checked: A && r.physical.includes(s),
                                onChange: (y, m) =>
                                  F({
                                    ...r,
                                    physical: m
                                      ? [...r.physical, s]
                                      : r.physical.filter((D) => D !== s),
                                  }),
                              }),
                              label: Se(s),
                            },
                            s,
                          ),
                        ),
                      }),
                    ],
                  }),
                  !A &&
                    e.jsx(I, {
                      severity: "info",
                      children:
                        "Physical attack-type metadata is not in the loaded database. Regenerate the Reforged data to enable this filter; unknown types are never guessed.",
                    }),
                  e.jsx(ye, {
                    multiple: !0,
                    size: "small",
                    options: nt,
                    value: r.categories,
                    getOptionLabel: (s) => le.get(s) ?? String(s),
                    onChange: (s, y) => F({ ...r, categories: y }),
                    renderInput: (s) =>
                      e.jsx(O, {
                        ...s,
                        label: "Focus weapon categories",
                        placeholder: r.categories.length ? "" : "All categories",
                      }),
                  }),
                  e.jsx(l, {
                    variant: "caption",
                    children:
                      "These filters only affect melee weapons and weapon catalysts. Match any selected attack type and any selected category. Attack types follow the equipment menu, not every animation. True is Reforged’s repurposed Standard slot; critical attacks are not inferred from these tags. Dedicated casting tools are unaffected.",
                  }),
                ],
              }),
            e.jsxs(u, {
              sx: { display: "flex", flexWrap: "wrap", gap: 1 },
              children: [
                e.jsx(B, {
                  variant: "outlined",
                  disabled: !r.groups.length || z,
                  onClick: i,
                  children: "Find equipment",
                }),
                e.jsx(B, {
                  onClick: () => {
                    n(!1), F(Ae());
                  },
                  children: "Reset filters",
                }),
                z && e.jsx(B, { onClick: S, children: "Cancel" }),
              ],
            }),
            z &&
              e.jsxs(u, {
                children: [e.jsx(ae, {}), e.jsx(l, { variant: "caption", children: W })],
              }),
            f && e.jsx(I, { severity: "error", children: f }),
            M &&
              e.jsxs(e.Fragment, {
                children: [
                  !M.items.length &&
                    e.jsx(I, {
                      severity: "info",
                      children: a
                        ? "No compatible equipment outside your current table results. Turn off the exclusion above to search the full catalog, or broaden the recommendation filters."
                        : "No compatible scaling equipment matched the selected recommendation filters and optimized attributes. Try more equipment groups or broader category/attack-type filters.",
                    }),
                  ge.map((s) => {
                    const y = M.items.filter((m) => m.group === s);
                    return (
                      y.length > 0 &&
                      e.jsxs(
                        u,
                        {
                          sx: { display: "grid", gap: 1 },
                          children: [
                            e.jsx(l, { variant: "subtitle2", children: ke[s] }),
                            y.map((m) => {
                              var D;
                              return e.jsxs(
                                u,
                                {
                                  sx: {
                                    border: 1,
                                    borderColor: "divider",
                                    borderRadius: 1,
                                    p: 1,
                                    display: "grid",
                                    gap: 0.5,
                                  },
                                  children: [
                                    e.jsxs(l, { children: [m.name, " +", m.upgrade] }),
                                    e.jsxs(l, {
                                      variant: "caption",
                                      children: [
                                        le.get(m.type),
                                        (D = m.physical) != null && D.length
                                          ? ` · ${m.physical.map(Se).join(" / ")}`
                                          : "",
                                      ],
                                    }),
                                    e.jsx(l, {
                                      variant: "body2",
                                      children: [
                                        ...(s === "melee" || s === "weaponCatalyst"
                                          ? [`AR ${m.metrics.ar.toFixed(2)}`]
                                          : []),
                                        ...(m.metrics.sorcery !== void 0
                                          ? [`Sorcery ${m.metrics.sorcery.toFixed(2)}`]
                                          : []),
                                        ...(m.metrics.incantation !== void 0
                                          ? [`Incantation ${m.metrics.incantation.toFixed(2)}`]
                                          : []),
                                      ].join(" · "),
                                    }),
                                    (s === "melee" || s === "weaponCatalyst") &&
                                      e.jsxs(e.Fragment, {
                                        children: [
                                          e.jsxs(l, {
                                            variant: "body2",
                                            children: [
                                              "Effective poise damage ",
                                              m.poise.toFixed(2),
                                              " · Effective critical rating ",
                                              m.critical.toFixed(2),
                                            ],
                                          }),
                                          x !== "general" &&
                                            e.jsxs(l, {
                                              variant: "caption",
                                              children: [
                                                we[x],
                                                " · Weighted match score ",
                                                m.score.toFixed(1),
                                                "/100",
                                              ],
                                            }),
                                          m.alternative &&
                                            e.jsxs(l, {
                                              variant: "caption",
                                              children: [
                                                "Compared with ",
                                                m.alternative.name,
                                                " (highest AR eligible different affinity at the same upgrade): AR",
                                                " ",
                                                he(m.metrics.ar - m.alternative.ar),
                                                " · Effective poise",
                                                " ",
                                                he(m.poise - m.alternative.poise),
                                                " · Effective critical",
                                                " ",
                                                he(m.critical - m.alternative.critical),
                                                ". Same optimized attributes.",
                                              ],
                                            }),
                                        ],
                                      }),
                                    e.jsxs(l, {
                                      variant: "caption",
                                      children: [
                                        "Scaling utilization ",
                                        m.utilization.toFixed(1),
                                        "%",
                                        m.efficiency !== void 0
                                          ? ` · Budget efficiency ${m.efficiency.toFixed(1)}%`
                                          : " · Screening estimate only",
                                      ],
                                    }),
                                    e.jsx(u, {
                                      children: e.jsx(B, {
                                        size: "small",
                                        onClick: () => t.onPin(m.id),
                                        children: t.pinnedKeys.includes(m.id)
                                          ? "Unpin"
                                          : "Pin for comparison",
                                      }),
                                    }),
                                  ],
                                },
                                m.id,
                              );
                            }),
                          ],
                        },
                        s,
                      )
                    );
                  }),
                  e.jsxs(l, {
                    variant: "caption",
                    children: [
                      "Heuristic recommendations: ",
                      M.screened.toLocaleString(),
                      " compatible scaling variants screened, ",
                      M.compared,
                      " shortlisted variants budget-optimized.",
                      " ",
                      M.nonlinearSkipped > 0
                        ? `${M.nonlinearSkipped} nonlinear shortlisted variants use a screening estimate only. `
                        : "",
                      "Budget efficiency compares against a separate optimum under the same full offensive budget, without locks; scaling utilization compares scaling contribution against all attributes at 99. General output is normalized within weapon category; specialized combat goals compare across eligible combat weapons. Effective poise and critical rating are equipment-stat estimates, not attack-specific stance damage or actual critical-hit damage. No motion values or enemy defenses are simulated. Not an exhaustive global recommendation.",
                    ],
                  }),
                ],
              }),
          ],
        }),
    ],
  });
}
function ie(t) {
  return (
    t.weaponType === N.GLINTSTONE_STAFF ||
    t.weaponType === N.SACRED_SEAL ||
    t.weaponType === N.DUAL_CATALYST
  );
}
function lt(t, o) {
  return {
    ar: !ie(t) && Z.some((j) => (t.attack[o][j] ?? 0) > 0),
    spell: !!(t.sorceryTool || t.incantationTool),
    ...(Me(t, o) ? { status: !0 } : {}),
  };
}
const ot = (t) => `${t >= 0 ? "+" : ""}${t.toFixed(4)}%`;
function ct({ request: t }) {
  var a;
  const o = v.useRef(),
    [j, c] = v.useState(!1),
    [d, g] = v.useState(),
    [r, k] = v.useState(),
    [M, T] = v.useState("");
  v.useEffect(
    () => () => {
      var n;
      (n = o.current) == null || n.terminate(), (o.current = void 0);
    },
    [],
  );
  const W = () => {
      var n;
      (n = o.current) == null || n.terminate(), (o.current = void 0), c(!1);
    },
    h = () => {
      if ((W(), k(void 0), g(void 0), T(""), typeof Worker > "u")) {
        T("Background workers are unavailable in this browser.");
        return;
      }
      try {
        const n = new Worker(
          new URL(
            "/elden-ring-weapon-calculator/assets/classComparison.worker-651a9d21.js",
            self.location,
          ),
          { type: "module" },
        );
        (o.current = n),
          c(!0),
          (n.onmessage = ({ data: b }) => {
            if (o.current === n) {
              if (b.kind === "progress") {
                g(b.progress);
                return;
              }
              W(), b.kind === "result" ? k(b.rows) : T(b.message);
            }
          }),
          (n.onerror = (b) => {
            o.current === n && (W(), T(b.message || "Class comparison worker failed."));
          }),
          (n.onmessageerror = () => {
            o.current === n && (W(), T("Class comparison response could not be decoded."));
          }),
          n.postMessage(t);
      } catch (n) {
        W(), T(n instanceof Error ? n.message : String(n));
      }
    },
    f = (r == null ? void 0 : r.filter((n) => n.best)) ?? [],
    p = r == null ? void 0 : r.find((n) => n.id === t.investment.startingClass),
    z = (a = f[0]) == null ? void 0 : a.result,
    L = !ie(t.weapon),
    C = !!t.weapon.sorceryTool,
    S = !!t.weapon.incantationTool,
    w = fe.filter(([, n]) =>
      r == null
        ? void 0
        : r.some((b) => {
            var $;
            return (($ = b.result) == null ? void 0 : $.optimal[n]) !== void 0;
          }),
    );
  return e.jsxs(u, {
    sx: { display: "grid", gap: 1.5, borderTop: 1, borderColor: "divider", pt: 2 },
    children: [
      e.jsx(l, { variant: "h6", children: "Best starting class" }),
      e.jsxs(l, {
        variant: "body2",
        children: [
          "Compare all 16 starting classes for this weapon and affinity, using the same rune bonuses, weapon requirements, hand setting, locks and scaling priority.",
          " ",
          t.investment.levelBudget
            ? `Same RL ${t.investment.levelBudget.level} and minimum VIG/MND/END targets before rune bonuses; each class receives its own offensive budget.`
            : "Same paid offensive-point budget, not fixed final Rune Level and VIG/MND/END targets.",
        ],
      }),
      e.jsxs(u, {
        sx: { display: "flex", flexWrap: "wrap", gap: 1 },
        children: [
          e.jsx(B, {
            variant: "outlined",
            disabled: j || (!t.investment.levelBudget && !ce(t.scenario.attributes, t.investment)),
            onClick: h,
            children: "Compare starting classes",
          }),
          j && e.jsx(B, { onClick: W, children: "Cancel" }),
        ],
      }),
      j &&
        e.jsxs(u, {
          children: [
            e.jsx(ae, {
              variant: d ? "determinate" : "indeterminate",
              value: d ? (100 * d.completed) / d.total : 0,
            }),
            e.jsxs(l, {
              variant: "caption",
              children: [
                d
                  ? `${d.completed}/${d.total} classes complete · ${
                      d.label
                    } · ${d.checked.toLocaleString()} transitions or allocations checked`
                  : "Starting comparison…",
                " ",
                "Nonlinear weapons can take longer.",
              ],
            }),
          ],
        }),
      M && e.jsx(I, { severity: "error", children: M }),
      r &&
        e.jsxs(e.Fragment, {
          children: [
            e.jsx(I, {
              severity: z ? "success" : "warning",
              children: z
                ? `Best ${f.length === 1 ? "class" : "classes"}: ${f
                    .map((n) => n.label)
                    .join(", ")}. ${
                    p != null && p.best
                      ? "Your selected class is already optimal."
                      : "Your current class has not been changed."
                  }`
                : "No class can satisfy the current budget and locks.",
            }),
            e.jsxs(l, {
              variant: "caption",
              children: [
                t.investment.strategy === "efficient"
                  ? "Classes ranked by the selected objective: balanced scaling progress for Status, net numerical return otherwise. Displayed buildup excludes the Arcane bonus. "
                  : z
                  ? `Priority: ${
                      de[z.priority]
                    }. Objective changes use the same current-allocation percentage reference for every class. ${
                      p != null && p.result
                        ? `Best versus selected class: ${(
                            z.objectiveGain - p.result.objectiveGain
                          ).toFixed(4)} percentage points.`
                        : ""
                    }`
                  : "",
                " ",
                "All tied best classes are highlighted. Scores are compared before display rounding; exact locks may make some classes infeasible.",
              ],
            }),
            e.jsx(u, {
              sx: { overflowX: "auto" },
              children: e.jsxs(u, {
                component: "table",
                sx: {
                  width: "100%",
                  textAlign: "right",
                  borderCollapse: "collapse",
                  "& td, & th": { p: 0.5, borderBottom: 1, borderColor: "divider" },
                  "& td:first-of-type, & th:first-of-type": { textAlign: "left" },
                },
                children: [
                  e.jsx("thead", {
                    children: e.jsxs("tr", {
                      children: [
                        e.jsx("th", { children: "Class" }),
                        e.jsx("th", { children: "Points" }),
                        L && e.jsx("th", { children: "AR" }),
                        C && e.jsx("th", { children: "Sorcery" }),
                        S && e.jsx("th", { children: "Incantation" }),
                        w.map(([, n, b]) => e.jsx("th", { children: b }, n)),
                        e.jsx("th", { children: "Objective score" }),
                        e.jsx("th", { children: "Optimal stats (STR / DEX / INT / FAI / ARC)" }),
                      ],
                    }),
                  }),
                  e.jsx("tbody", {
                    children: r.map((n) => {
                      var b, $;
                      return e.jsxs(
                        u,
                        {
                          component: "tr",
                          sx: {
                            color: n.best ? "success.main" : void 0,
                            fontWeight: n.best ? 700 : 400,
                          },
                          children: [
                            e.jsxs("td", {
                              children: [
                                n.label,
                                n.best ? " · Best" : "",
                                n.id === t.investment.startingClass ? " · Current" : "",
                              ],
                            }),
                            n.result
                              ? e.jsxs(e.Fragment, {
                                  children: [
                                    e.jsxs("td", {
                                      children: [n.result.paidPoints, "/", n.result.budget],
                                    }),
                                    L && e.jsx("td", { children: n.result.optimal.ar.toFixed(2) }),
                                    C &&
                                      e.jsx("td", {
                                        children:
                                          ((b = n.result.optimal.sorcery) == null
                                            ? void 0
                                            : b.toFixed(2)) ?? "—",
                                      }),
                                    S &&
                                      e.jsx("td", {
                                        children:
                                          (($ = n.result.optimal.incantation) == null
                                            ? void 0
                                            : $.toFixed(2)) ?? "—",
                                      }),
                                    w.map(([, F]) => {
                                      var A, x, R, i;
                                      return e.jsx(
                                        "td",
                                        {
                                          children:
                                            ((i =
                                              (R =
                                                ((A = n.result) == null
                                                  ? void 0
                                                  : A.nativeOptimal) ??
                                                ((x = n.result) == null ? void 0 : x.optimal)) ==
                                              null
                                                ? void 0
                                                : R[F]) == null
                                              ? void 0
                                              : i.toFixed(2)) ?? "—",
                                        },
                                        F,
                                      );
                                    }),
                                    e.jsx("td", {
                                      children:
                                        t.investment.strategy === "efficient"
                                          ? n.result.rankingScore.toFixed(2)
                                          : ot(n.result.objectiveGain),
                                    }),
                                    e.jsx("td", {
                                      children: _.map((F) => n.result.stats[F]).join(" / "),
                                    }),
                                  ],
                                })
                              : e.jsx("td", {
                                  colSpan: 3 + Number(L) + Number(C) + Number(S) + w.length,
                                  children: n.reason ?? "Infeasible",
                                }),
                          ],
                        },
                        n.id,
                      );
                    }),
                  }),
                ],
              }),
            }),
            e.jsx(l, {
              variant: "caption",
              children:
                "Recommendations only: no class, attributes or settings are changed. Select a class manually in the main calculator if you wish to explore it.",
            }),
          ],
        }),
    ],
  });
}
const dt = de,
  se = (t) => `${t >= 0 ? "+" : ""}${t.toFixed(2)}`;
function ut({ request: t, onApply: o, recommendations: j, onUndo: c, canUndo: d }) {
  const g = te(),
    r = v.useRef(),
    [k, M] = v.useState(!1),
    [T, W] = v.useState(0),
    [h, f] = v.useState(""),
    [p, z] = v.useState(),
    [L, C] = v.useState(0);
  v.useEffect(
    () => () => {
      var i;
      (i = r.current) == null || i.terminate(), (r.current = void 0);
    },
    [],
  );
  const S = () => {
      var i;
      (i = r.current) == null || i.terminate(), (r.current = void 0), M(!1);
    },
    w = () => {
      if ((S(), f(""), W(0), z(void 0), C(0), typeof Worker > "u")) {
        f("Background workers are unavailable in this browser. No main-thread search was started.");
        return;
      }
      try {
        const i = new Worker(
          new URL(
            "/elden-ring-weapon-calculator/assets/attributeOptimizer.worker-1d248aac.js",
            self.location,
          ),
          { type: "module" },
        );
        (r.current = i),
          M(!0),
          (i.onmessage = ({ data: s }) => {
            if (r.current === i) {
              if (s.kind === "progress") {
                W(s.checked);
                return;
              }
              S(), s.kind === "result" ? (z(s.result), W(s.result.checked)) : f(s.message);
            }
          }),
          (i.onerror = (s) => {
            r.current === i && (S(), f(s.message || "Optimizer worker failed."));
          }),
          (i.onmessageerror = () => {
            r.current === i && (S(), f("Optimizer response could not be decoded."));
          }),
          i.postMessage(t);
      } catch (i) {
        S(), f(i instanceof Error ? i.message : String(i));
      }
    },
    a = ce(t.scenario.attributes, t.investment),
    n = Fe(t.investment),
    b = p ? [p.stats, ...p.alternatives][L] ?? p.stats : void 0,
    $ = b ? pe(t.weapon, t.scenario, t.scenario.attributes) : void 0,
    F = b ? pe(t.weapon, t.scenario, b) : void 0,
    A = p != null && p.maximum ? pe(t.weapon, t.scenario, p.maximum.stats) : void 0,
    x = ie(t.weapon),
    R =
      $ && F
        ? [
            { label: "Total AR", before: $.ar, after: F.ar, full: A == null ? void 0 : A.ar },
            {
              label: "Sorcery scaling",
              before: $.sorcery,
              after: F.sorcery,
              full: A == null ? void 0 : A.sorcery,
              casting: !0,
            },
            {
              label: "Incantation scaling",
              before: $.incantation,
              after: F.incantation,
              full: A == null ? void 0 : A.incantation,
              casting: !0,
            },
            {
              label: "Effective poise damage",
              before: $.poise,
              after: F.poise,
              full: A == null ? void 0 : A.poise,
            },
            {
              label: "Effective critical rating",
              before: $.critical,
              after: F.critical,
              full: A == null ? void 0 : A.critical,
            },
            {
              label: "Effective stamina cost %",
              before: $.stamina,
              after: F.stamina,
              full: A == null ? void 0 : A.stamina,
              lower: !0,
            },
            ...$.statuses
              .map((i, s) => ({
                label: `${q.get(i.type) ?? i.type} buildup`,
                before: i.value,
                after: F.statuses[s].value,
                full: A == null ? void 0 : A.statuses[s].value,
              }))
              .filter((i) => i.before !== 0 || i.after !== 0),
          ].filter(
            (i) =>
              i.before !== void 0 &&
              i.after !== void 0 &&
              (!x || ("casting" in i && i.casting === !0)),
          )
        : [];
  return e.jsxs(u, {
    sx: { display: "grid", gap: 1.5 },
    children: [
      !a &&
        e.jsx(I, {
          severity: "warning",
          children:
            t.investment.budget === null
              ? "Enable the attribute point budget in the main calculator first."
              : "Correct the below-minimum or over-budget attribute values first.",
        }),
      e.jsxs(u, {
        sx: { display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" },
        children: [
          e.jsx(B, {
            variant: "contained",
            disabled: !a || k,
            onClick: w,
            title: g(
              "Search every legal allocation within the paid-point budget for this weapon and priority.",
            ),
            children: "Optimize",
          }),
          k && e.jsx(B, { variant: "outlined", onClick: S, children: "Cancel" }),
          d &&
            e.jsx(B, {
              onClick: c,
              "aria-label": "Undo last attribute optimization",
              children: "Undo",
            }),
        ],
      }),
      k &&
        e.jsxs(u, {
          children: [
            e.jsx(ae, {}),
            e.jsxs(l, {
              variant: "caption",
              children: [
                "Searching in a background worker · ",
                T.toLocaleString(),
                " transitions or allocations checked. Nonlinear scaling may take longer; you can cancel.",
              ],
            }),
          ],
        }),
      h && e.jsx(I, { severity: "error", children: h }),
      p &&
        b &&
        e.jsxs(e.Fragment, {
          children: [
            e.jsxs(I, {
              severity: "success",
              children: [
                "Best legal allocation found for ",
                dt[p.priority],
                ". ",
                p.method,
                ";",
                " ",
                p.checked.toLocaleString(),
                " search transitions or allocations.",
                " ",
                _.reduce((i, s) => i + b[s] - n[s], 0),
                " / ",
                p.budget,
                " paid points used;",
                " ",
                p.budget - _.reduce((i, s) => i + b[s] - n[s], 0),
                " unused.",
              ],
            }),
            p.maximum &&
              e.jsxs(l, {
                variant: "body2",
                children: [
                  p.budget - p.paidPoints,
                  " levels available for other attributes. Full-budget reference: ",
                  p.maximum.paidPoints,
                  " points.",
                ],
              }),
            p.alternatives.length > 0 &&
              e.jsxs(e.Fragment, {
                children: [
                  e.jsx(O, {
                    select: !0,
                    size: "small",
                    label: "Equally optimal allocation",
                    value: L,
                    onChange: (i) => C(Number(i.target.value)),
                    children: [p.stats, ...p.alternatives].map((i, s) =>
                      e.jsxs(
                        P,
                        {
                          value: s,
                          children: [
                            s === 0 ? "Recommended" : "Alternative " + s,
                            " ·",
                            " ",
                            _.map((y) => `${y.toUpperCase()} ${i[y]}`).join(" / "),
                          ],
                        },
                        s,
                      ),
                    ),
                  }),
                  e.jsx(l, {
                    variant: "caption",
                    children:
                      "Up to four verified alternatives with equal point cost are shown; more may exist. The chosen objective is equal within numerical tolerance, but other weapon properties may differ.",
                  }),
                ],
              }),
            e.jsxs(u, {
              component: "table",
              sx: {
                width: "100%",
                textAlign: "right",
                borderCollapse: "collapse",
                "& td, & th": { p: 0.5, borderBottom: 1, borderColor: "divider" },
                "& td:first-of-type, & th:first-of-type": { textAlign: "left" },
              },
              children: [
                e.jsx("thead", {
                  children: e.jsxs("tr", {
                    children: [
                      e.jsx("th", { children: "Stat" }),
                      e.jsx("th", { children: "Protected min." }),
                      e.jsx("th", { children: "Legal min." }),
                      e.jsx("th", { children: "Current" }),
                      e.jsx("th", { children: "Optimal" }),
                      e.jsx("th", { children: "Change" }),
                    ],
                  }),
                }),
                e.jsx("tbody", {
                  children: _.map((i) =>
                    e.jsxs(
                      "tr",
                      {
                        children: [
                          e.jsxs("td", {
                            children: [i.toUpperCase(), t.locked.includes(i) ? " (locked)" : ""],
                          }),
                          e.jsx("td", { children: n[i] }),
                          e.jsx("td", { children: p.minimums[i] }),
                          e.jsx("td", { children: t.scenario.attributes[i] }),
                          e.jsx("td", { children: b[i] }),
                          e.jsxs("td", {
                            children: [
                              b[i] - t.scenario.attributes[i] > 0 ? "+" : "",
                              b[i] - t.scenario.attributes[i],
                            ],
                          }),
                        ],
                      },
                      i,
                    ),
                  ),
                }),
              ],
            }),
            e.jsxs(u, {
              component: "table",
              sx: {
                width: "100%",
                textAlign: "right",
                borderCollapse: "collapse",
                "& td, & th": { p: 0.5, borderBottom: 1, borderColor: "divider" },
                "& td:first-of-type, & th:first-of-type": { textAlign: "left" },
              },
              children: [
                e.jsx("thead", {
                  children: e.jsxs("tr", {
                    children: [
                      e.jsx("th", { children: "Metric" }),
                      e.jsx("th", { children: "Current" }),
                      e.jsx("th", { children: "Optimal" }),
                      p.maximum &&
                        e.jsxs(e.Fragment, {
                          children: [
                            e.jsx("th", { children: "Full-budget reference" }),
                            e.jsx("th", { children: "Difference" }),
                          ],
                        }),
                      e.jsx("th", { children: "Change" }),
                    ],
                  }),
                }),
                e.jsx("tbody", {
                  children: R.map((i) => {
                    var H;
                    const s = i.before ?? 0,
                      y = i.after ?? 0,
                      m = y - s,
                      D = "lower" in i && i.lower ? m < 0 : m > 0,
                      ee = Math.abs(m) > 1e-9;
                    return e.jsxs(
                      "tr",
                      {
                        children: [
                          e.jsx("td", { children: i.label }),
                          e.jsx("td", { children: s.toFixed(2) }),
                          e.jsx("td", { children: y.toFixed(2) }),
                          p.maximum &&
                            e.jsxs(e.Fragment, {
                              children: [
                                e.jsx("td", {
                                  children: ((H = i.full) == null ? void 0 : H.toFixed(2)) ?? "—",
                                }),
                                e.jsx("td", { children: i.full === void 0 ? "—" : se(y - i.full) }),
                              ],
                            }),
                          e.jsx(u, {
                            component: "td",
                            sx: {
                              color: ee ? (D ? "success.main" : "error.main") : "text.secondary",
                            },
                            children: s === 0 && ee ? se(m) + " (absolute)" : se(ze(y, s)) + "%",
                          }),
                        ],
                      },
                      i.label,
                    );
                  }),
                }),
              ],
            }),
            x &&
              e.jsx(l, {
                variant: "caption",
                children:
                  "Dedicated casting tool: only applicable spell scaling is displayed. The selected optimization objective and internal AR calculation are unchanged.",
              }),
            e.jsxs(l, {
              children: [
                p.maximum
                  ? "Efficient allocation: performance can decrease in exchange for free levels."
                  : "Objective improvement: " + se(p.objectiveGain) + "%",
                !p.maximum && p.efficiency !== void 0
                  ? " · Current budget efficiency: " + p.efficiency.toFixed(2) + "%"
                  : "",
              ],
            }),
            e.jsx(l, {
              variant: "caption",
              children:
                "AR and casting use efficient investment; Status balances normalized AR and effective buildup progress. Unused levels can be invested elsewhere.",
            }),
            e.jsx(B, {
              variant: "outlined",
              disabled: !a,
              onClick: () => o(b),
              title: g(
                "Apply all five optimized attributes together. Your class, runes, budget and other settings are unchanged.",
              ),
              children: "Apply attributes",
            }),
            j &&
              e.jsx(
                Le,
                {
                  context: j,
                  optimizerContext: t,
                  stats: b,
                  selectedFamilies: [t.weapon.weaponName],
                },
                JSON.stringify(b),
              ),
          ],
        }),
    ],
  });
}
function pt({
  weapon: t,
  optimizerContext: o,
  onApplyOptimized: j,
  onOptimizerInvestment: c,
  onUndoOptimization: d,
  canUndoOptimization: g,
  recommendations: r,
}) {
  const k = te(),
    [M, T] = v.useState([]),
    [W, h] = v.useState({}),
    { scenario: f, investment: p } = o,
    z = Q(t, f),
    L = Z.some((b) => (t.attack[z.upgradeLevel][b] ?? 0) > 0),
    C = !!(t.sorceryTool || t.incantationTool),
    S = Me(t, z.upgradeLevel),
    w = We(p.priority, L, C, S),
    a = { weapon: t, scenario: f, investment: p, locked: M, minimumLocks: W },
    n = JSON.stringify({ scenario: f, investment: p, locked: M, minimumLocks: W });
  return e.jsxs(u, {
    sx: { display: "grid", gap: 2 },
    children: [
      e.jsxs(l, { variant: "h6", children: [t.name, " +", z.upgradeLevel] }),
      e.jsx(l, {
        variant: "body2",
        children:
          "Search the whole legal paid-point budget, respecting starting class, rune-protected minimums, requirements, hand setting and attribute locks. Entered totals already include rune bonuses.",
      }),
      e.jsxs(O, {
        select: !0,
        size: "small",
        label: "Scaling priority",
        value: w === "status" ? "arStatus" : w,
        onChange: (b) => c({ ...p, priority: b.target.value }),
        title: k("Equal balances AR and casting. Status balances AR and effective buildup."),
        children: [
          e.jsx(P, { value: "equal", children: "Equal priority" }),
          e.jsx(P, { value: "ar", disabled: !L, children: "AR priority" }),
          e.jsx(P, { value: "spell", disabled: !C, children: "Spell scaling priority" }),
          e.jsx(P, { value: "arStatus", disabled: !S, children: "Status buildup" }),
        ],
      }),
      e.jsx(l, {
        variant: "caption",
        children:
          "Equal balances AR and casting. Status balances AR and effective buildup scaling progress. Displayed buildup excludes the Arcane bonus. Only applicable modes are enabled.",
      }),
      e.jsxs(u, {
        children: [
          e.jsx(l, {
            variant: "subtitle2",
            children: "Lock attributes at current values (optional)",
          }),
          e.jsx(u, {
            sx: { display: "flex", flexWrap: "wrap" },
            children: _.map((b) =>
              e.jsx(
                J,
                {
                  control: e.jsx(K, {
                    size: "small",
                    checked: M.includes(b),
                    onChange: ($, F) => T((A) => (F ? [...A, b] : A.filter((x) => x !== b))),
                  }),
                  label: `${b.toUpperCase()} ${f.attributes[b]}`,
                },
                b,
              ),
            ),
          }),
        ],
      }),
      e.jsxs(u, {
        children: [
          e.jsx(l, { variant: "subtitle2", children: "Minimum attribute locks (optional)" }),
          e.jsx(l, {
            variant: "caption",
            children:
              "Leave blank for the normal class, rune and requirement minimum. A custom minimum can increase but cannot be reduced by optimization. Exact locks fix the current value.",
          }),
          e.jsx(u, {
            sx: {
              display: "grid",
              gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", sm: "repeat(5,minmax(0,1fr))" },
              gap: 1,
              mt: 1,
            },
            children: _.map((b) =>
              e.jsx(
                O,
                {
                  size: "small",
                  type: "number",
                  label: `${b.toUpperCase()} min`,
                  value: W[b] ?? "",
                  inputProps: { min: 0, max: 99, step: 1 },
                  onChange: ($) => {
                    const F = $.target.value;
                    h((A) => ({
                      ...A,
                      [b]:
                        F === "" ? void 0 : Math.max(0, Math.min(99, Math.trunc(Number(F) || 0))),
                    }));
                  },
                },
                b,
              ),
            ),
          }),
          e.jsx(B, { size: "small", onClick: () => h({}), children: "Clear minimum locks" }),
        ],
      }),
      g && !(L || C) && e.jsx(u, { children: e.jsx(B, { onClick: d, children: "Undo" }) }),
      L || C
        ? e.jsx(
            ut,
            { request: a, onApply: j, onUndo: d, canUndo: g, recommendations: r },
            "optimizer:" + n,
          )
        : e.jsx(I, {
            severity: "info",
            children: "This weapon has neither AR nor casting scaling to optimize.",
          }),
      (L || C) && e.jsx(ct, { request: a }, "class-comparison:" + n),
      e.jsx(l, {
        variant: "caption",
        color: "text.secondary",
        children:
          "Exact within the calculator model, not actual combat DPS. Additive scaling uses dynamic programming; nonlinear influence scaling checks all legal allocations. Changes to the scenario or locks invalidate results. Undo restores the last applied allocation in this session, until manual stat edits, reset, or investment settings changes. The table's colour guidance stays a separate fast, bounded search.",
      }),
    ],
  });
}
const me = 6;
function $e(t, o) {
  const j = t.map(({ weapon: g }) => lt(g, Q(g, o).upgradeLevel)),
    c = j.some((g) => g.ar),
    d = j.some((g) => g.spell);
  return { ar: c, spell: d, ...(j.some((g) => g.status) ? { status: !0 } : {}) };
}
function ht(t) {
  const { ar: o, spell: j, status: c } = $e(t.weapons, t.scenario);
  return We(t.investment.priority, o, j, !!c);
}
function mt(t, o) {
  return o.flatMap((j) => {
    const c = t.get(j.id);
    return c ? [{ ...j, weapon: c }] : [];
  });
}
function Ne(t, o, j) {
  const c = new Set(o.map((r) => r.id)),
    d = j.trim().toLowerCase(),
    g = [];
  for (const [r, k] of t)
    if (!c.has(r) && k.name.toLowerCase().includes(d) && (g.push([r, k]), g.length === 200)) break;
  return g;
}
function xt(t, o, j) {
  const c = Ne(t, [], j),
    d = t.get(o),
    g = [...c];
  return (
    d && !g.some(([r]) => r === o) && g.push([o, d]),
    { weapon: d, choices: g, matchCount: c.length }
  );
}
const gt = (t) => `${t >= 0 ? "+" : ""}${t.toFixed(4)}%`;
function ft({ request: t }) {
  var C, S, w;
  const o = v.useRef(),
    [j, c] = v.useState(!1),
    [d, g] = v.useState(),
    [r, k] = v.useState(),
    [M, T] = v.useState("");
  v.useEffect(
    () => () => {
      var a;
      (a = o.current) == null || a.terminate(), (o.current = void 0);
    },
    [],
  );
  const W = () => {
      var a;
      (a = o.current) == null || a.terminate(), (o.current = void 0), c(!1);
    },
    h = () => {
      if ((W(), k(void 0), g(void 0), T(""), typeof Worker > "u")) {
        T("Background workers are unavailable in this browser.");
        return;
      }
      try {
        const a = new Worker(
          new URL(
            "/elden-ring-weapon-calculator/assets/multiWeaponClassComparison.worker-ed5acb4e.js",
            self.location,
          ),
          { type: "module" },
        );
        (o.current = a),
          c(!0),
          (a.onmessage = ({ data: n }) => {
            if (o.current === a) {
              if (n.kind === "progress") {
                g(n.progress);
                return;
              }
              W(), n.kind === "result" ? k(n.rows) : T(n.message);
            }
          }),
          (a.onerror = (n) => {
            o.current === a && (W(), T(n.message || "Shared class comparison failed."));
          }),
          (a.onmessageerror = () => {
            o.current === a && (W(), T("Could not decode class comparison response."));
          }),
          a.postMessage(t);
      } catch (a) {
        W(), T(a instanceof Error ? a.message : String(a));
      }
    },
    f = (r == null ? void 0 : r.filter((a) => a.best)) ?? [],
    p = (C = f[0]) == null ? void 0 : C.result,
    z = new Set(t.weapons.filter((a) => ie(a.weapon)).map((a) => a.id)),
    L =
      ((w = (S = r == null ? void 0 : r.find((a) => a.result)) == null ? void 0 : S.result) == null
        ? void 0
        : w.tiers) ?? [];
  return e.jsxs(u, {
    sx: { display: "grid", gap: 1.5, borderTop: 1, borderColor: "divider", pt: 2 },
    children: [
      e.jsx(l, { variant: "h6", children: "Best starting class for shared build" }),
      e.jsxs(l, {
        variant: "body2",
        children: [
          "Compare all 16 classes with the same selected weapons, priority tiers, rune bonuses, requirements, locks and hand settings.",
          " ",
          t.investment.levelBudget
            ? `Same RL ${t.investment.levelBudget.level} and minimum VIG/MND/END targets; each class receives its own offensive budget.`
            : "Same paid offensive-point budget, not necessarily the same final Rune Level.",
        ],
      }),
      e.jsxs(u, {
        sx: { display: "flex", flexWrap: "wrap", gap: 1 },
        children: [
          e.jsx(B, {
            variant: "outlined",
            disabled: j || (!t.investment.levelBudget && !ce(t.scenario.attributes, t.investment)),
            onClick: h,
            children: "Compare starting classes",
          }),
          j && e.jsx(B, { onClick: W, children: "Cancel" }),
        ],
      }),
      j &&
        e.jsxs(u, {
          children: [
            e.jsx(ae, {
              variant: d ? "determinate" : "indeterminate",
              value: d ? (100 * d.completed) / d.total : 0,
            }),
            e.jsxs(l, {
              variant: "caption",
              children: [
                d
                  ? `${d.completed}/${d.total} classes complete · ${
                      d.label
                    } · ${d.checked.toLocaleString()} transitions or allocations checked`
                  : "Starting comparison…",
                " ",
                "Balanced and nonlinear multi-weapon searches can take substantially longer.",
              ],
            }),
          ],
        }),
      M && e.jsx(I, { severity: "error", children: M }),
      r &&
        e.jsxs(e.Fragment, {
          children: [
            e.jsx(I, {
              severity: p ? "success" : "warning",
              children: p
                ? `Best ${f.length === 1 ? "class" : "classes"}: ${f
                    .map((a) => a.label)
                    .join(", ")}. ${
                    f.some((a) => a.id === t.investment.startingClass)
                      ? "Your selected class is already optimal."
                      : "Your current class has not been changed."
                  }`
                : "No class can meet all requirements and locks within this budget.",
            }),
            e.jsx(l, {
              variant: "caption",
              children:
                "Every class uses the same fixed all-99 references and channel-group order. Higher weapon tiers come first; within a tier the requested channel group comes before the other group, or Equal balances both. Ranks weakest net return then mean; the columns show actual weapon performance. All tied classes are highlighted.",
            }),
            e.jsx(u, {
              sx: { overflowX: "auto" },
              children: e.jsxs(u, {
                component: "table",
                sx: {
                  width: "100%",
                  textAlign: "right",
                  borderCollapse: "collapse",
                  "& td, & th": { p: 0.5, borderBottom: 1, borderColor: "divider" },
                  "& td:first-of-type, & th:first-of-type": { textAlign: "left" },
                },
                children: [
                  e.jsx("thead", {
                    children: e.jsxs("tr", {
                      children: [
                        e.jsx("th", { children: "Class" }),
                        e.jsx("th", { children: "Points" }),
                        e.jsx("th", { children: "Unused" }),
                        L.map((a) =>
                          e.jsxs(
                            "th",
                            { children: ["Tier ", a.tier, " ", de[a.channel], " min / mean"] },
                            `${a.tier}:${a.channel}`,
                          ),
                        ),
                        e.jsx("th", { children: "STR / DEX / INT / FAI / ARC" }),
                      ],
                    }),
                  }),
                  e.jsx("tbody", {
                    children: r.map((a) =>
                      e.jsxs(
                        u,
                        {
                          component: "tr",
                          sx: {
                            color: a.best ? "success.main" : void 0,
                            fontWeight: a.best ? 700 : 400,
                          },
                          children: [
                            e.jsxs("td", {
                              children: [
                                a.label,
                                a.best ? " · Best" : "",
                                a.id === t.investment.startingClass ? " · Current" : "",
                              ],
                            }),
                            a.result
                              ? e.jsxs(e.Fragment, {
                                  children: [
                                    e.jsxs("td", {
                                      children: [a.result.paidPoints, "/", a.result.budget],
                                    }),
                                    e.jsx("td", {
                                      children: a.result.budget - a.result.paidPoints,
                                    }),
                                    a.result.tiers.map((n) =>
                                      e.jsxs(
                                        "td",
                                        {
                                          children: [
                                            n.score.toFixed(2),
                                            "% / ",
                                            n.balance.toFixed(2),
                                            "%",
                                          ],
                                        },
                                        `${n.tier}:${n.channel}`,
                                      ),
                                    ),
                                    e.jsx("td", {
                                      children: _.map((n) => a.result.stats[n]).join(" / "),
                                    }),
                                  ],
                                })
                              : e.jsx("td", {
                                  colSpan: 3 + L.length,
                                  children: a.reason ?? "Infeasible",
                                }),
                          ],
                        },
                        a.id,
                      ),
                    ),
                  }),
                ],
              }),
            }),
            p &&
              e.jsxs(e.Fragment, {
                children: [
                  e.jsxs(l, {
                    variant: "subtitle2",
                    children: ["Best class: individual weapon outcomes (", f[0].label, ")"],
                  }),
                  p.weapons.map((a) =>
                    e.jsxs(
                      l,
                      {
                        variant: "body2",
                        children: [
                          a.name,
                          " +",
                          a.upgrade,
                          " · T",
                          a.tier,
                          z.has(a.id) ? "" : ` · AR ${a.optimal.ar.toFixed(2)}`,
                          a.optimal.sorcery !== void 0
                            ? ` · Sorcery ${a.optimal.sorcery.toFixed(2)}`
                            : "",
                          a.optimal.incantation !== void 0
                            ? ` · Incantation ${a.optimal.incantation.toFixed(2)}`
                            : "",
                          fe.map(([, n, b]) => {
                            var $;
                            return a.optimal[n] === void 0
                              ? null
                              : ` · ${b} ${
                                  ($ = (a.nativeOptimal ?? a.optimal)[n]) == null
                                    ? void 0
                                    : $.toFixed(2)
                                }`;
                          }),
                          " ",
                          "· Potential ",
                          a.performance.toFixed(2),
                          "% · Change ",
                          gt(a.gain),
                        ],
                      },
                      a.id,
                    ),
                  ),
                ],
              }),
            e.jsx(l, {
              variant: "caption",
              children:
                "Recommendations only. Select a class manually in the main calculator, adjust any invalid current stats, and run the build again. No class or stats are changed automatically.",
            }),
          ],
        }),
    ],
  });
}
const ne = (t) => `${t >= 0 ? "+" : ""}${t.toFixed(2)}`,
  Re = (t) => de[t],
  Te = {
    width: "100%",
    textAlign: "right",
    borderCollapse: "collapse",
    "& td, & th": { p: 0.5, borderBottom: 1, borderColor: "divider" },
    "& td:first-of-type, & th:first-of-type": { textAlign: "left" },
  },
  bt = [
    ["ar", "AR"],
    ["sorcery", "Sorcery"],
    ["incantation", "Incantation"],
    ...fe.map(([, t, o]) => [t, o + " buildup"]),
  ];
function vt({ request: t, onApply: o, recommendations: j, onUndo: c, canUndo: d }) {
  const g = v.useRef(),
    [r, k] = v.useState(!1),
    [M, T] = v.useState(0),
    [W, h] = v.useState(""),
    [f, p] = v.useState();
  v.useEffect(
    () => () => {
      var a;
      (a = g.current) == null || a.terminate(), (g.current = void 0);
    },
    [],
  );
  const z = () => {
      var a;
      (a = g.current) == null || a.terminate(), (g.current = void 0), k(!1);
    },
    L = () => {
      if ((z(), h(""), T(0), p(void 0), typeof Worker > "u")) {
        h("Background workers are unavailable in this browser.");
        return;
      }
      try {
        const a = new Worker(
          new URL(
            "/elden-ring-weapon-calculator/assets/multiWeaponOptimizer.worker-ce971cd7.js",
            self.location,
          ),
          { type: "module" },
        );
        (g.current = a),
          k(!0),
          (a.onmessage = ({ data: n }) => {
            if (g.current === a) {
              if (n.kind === "progress") {
                T(n.checked);
                return;
              }
              z(), n.kind === "result" ? p(n.result) : h(n.message);
            }
          }),
          (a.onerror = (n) => {
            g.current === a && (z(), h(n.message || "Build worker failed."));
          }),
          (a.onmessageerror = () => {
            g.current === a && (z(), h("Could not decode build worker response."));
          }),
          a.postMessage(t);
      } catch (a) {
        z(), h(a instanceof Error ? a.message : String(a));
      }
    },
    C = ce(t.scenario.attributes, t.investment),
    S = Fe(t.investment),
    w = new Set(t.weapons.filter((a) => ie(a.weapon)).map((a) => a.id));
  return e.jsxs(u, {
    sx: { display: "grid", gap: 1.5 },
    children: [
      !C &&
        e.jsx(I, {
          severity: "warning",
          children:
            "Enable a valid attribute budget and correct below-minimum or over-budget stats first.",
        }),
      e.jsxs(u, {
        sx: { display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" },
        children: [
          e.jsx(B, {
            variant: "contained",
            disabled: !C || r,
            onClick: L,
            children: "Optimize build",
          }),
          r && e.jsx(B, { variant: "outlined", onClick: z, children: "Cancel" }),
          d &&
            e.jsx(B, {
              onClick: c,
              "aria-label": "Undo last attribute optimization",
              children: "Undo",
            }),
        ],
      }),
      r &&
        e.jsxs(u, {
          children: [
            e.jsx(ae, {}),
            e.jsxs(l, {
              variant: "caption",
              children: [
                M.toLocaleString(),
                " search transitions or allocations checked. Balanced or influence-clamped searches may take longer; cancel at any time.",
              ],
            }),
          ],
        }),
      W && e.jsx(I, { severity: "error", children: W }),
      f &&
        e.jsxs(e.Fragment, {
          children: [
            e.jsxs(I, {
              severity: "success",
              children: [
                "Shared allocation found · ",
                f.method,
                " · ",
                f.paidPoints,
                "/",
                f.budget,
                " paid points used · ",
                f.budget - f.paidPoints,
                " unused.",
              ],
            }),
            e.jsxs(u, {
              component: "table",
              sx: Te,
              children: [
                e.jsx("thead", {
                  children: e.jsxs("tr", {
                    children: [
                      e.jsx("th", { children: "Stat" }),
                      e.jsx("th", { children: "Protected min." }),
                      e.jsx("th", { children: "Legal min." }),
                      e.jsx("th", { children: "Current" }),
                      e.jsx("th", { children: "Optimal" }),
                      e.jsx("th", { children: "Change" }),
                    ],
                  }),
                }),
                e.jsx("tbody", {
                  children: _.map((a) =>
                    e.jsxs(
                      "tr",
                      {
                        children: [
                          e.jsx("td", { children: a.toUpperCase() }),
                          e.jsx("td", { children: S[a] }),
                          e.jsx("td", { children: f.minimums[a] }),
                          e.jsx("td", { children: t.scenario.attributes[a] }),
                          e.jsx("td", { children: f.stats[a] }),
                          e.jsx("td", { children: ne(f.stats[a] - t.scenario.attributes[a]) }),
                        ],
                      },
                      a,
                    ),
                  ),
                }),
              ],
            }),
            e.jsx(l, {
              variant: "subtitle2",
              children: "Priority-tier balance (percentage of fixed all-99 potential)",
            }),
            f.maximum &&
              e.jsxs(l, {
                variant: "body2",
                children: [
                  f.budget - f.paidPoints,
                  " levels available for other attributes. Full-budget reference: ",
                  f.maximum.paidPoints,
                  " points.",
                ],
              }),
            f.tiers.map((a) =>
              e.jsxs(
                l,
                {
                  variant: "body2",
                  children: [
                    "Tier ",
                    a.tier,
                    " · ",
                    Re(a.channel),
                    ": weakest ",
                    a.score.toFixed(2),
                    "% · geometric mean",
                    " ",
                    a.balance.toFixed(2),
                    "%",
                  ],
                },
                `${a.tier}:${a.channel}`,
              ),
            ),
            e.jsx(u, {
              sx: { overflowX: "auto" },
              children: e.jsxs(u, {
                component: "table",
                sx: Te,
                children: [
                  e.jsx("thead", {
                    children: e.jsxs("tr", {
                      children: [
                        e.jsx("th", { children: "Weapon / tier" }),
                        e.jsx("th", { children: "Metric" }),
                        e.jsx("th", { children: "Current" }),
                        e.jsx("th", { children: "Optimal" }),
                        f.maximum &&
                          e.jsxs(e.Fragment, {
                            children: [
                              e.jsx("th", { children: "Full-budget reference" }),
                              e.jsx("th", { children: "Difference" }),
                            ],
                          }),
                        e.jsx("th", { children: "Change" }),
                      ],
                    }),
                  }),
                  e.jsx("tbody", {
                    children: f.weapons.flatMap((a) =>
                      bt
                        .filter(([n]) => a.current[n] !== void 0 && (n !== "ar" || !w.has(a.id)))
                        .map(([n, b]) => {
                          var x, R, i, s, y;
                          const $ = (a.nativeCurrent ?? a.current)[n] ?? 0,
                            F = (a.nativeOptimal ?? a.optimal)[n] ?? 0,
                            A = F - $;
                          return e.jsxs(
                            "tr",
                            {
                              children: [
                                e.jsxs("td", {
                                  children: [
                                    a.name,
                                    " +",
                                    a.upgrade,
                                    " · T",
                                    a.tier,
                                    " (",
                                    Re(a.priority),
                                    ")",
                                  ],
                                }),
                                e.jsx("td", { children: b }),
                                e.jsx("td", { children: $.toFixed(2) }),
                                e.jsx("td", { children: F.toFixed(2) }),
                                f.maximum &&
                                  e.jsxs(e.Fragment, {
                                    children: [
                                      e.jsx("td", {
                                        children:
                                          ((i =
                                            (R =
                                              (x = f.maximum.weapons.find((m) => m.id === a.id)) ==
                                              null
                                                ? void 0
                                                : x.nativeOptimal) == null
                                              ? void 0
                                              : R[n]) == null
                                            ? void 0
                                            : i.toFixed(2)) ?? "—",
                                      }),
                                      e.jsx("td", {
                                        children: ne(
                                          F -
                                            (((y =
                                              (s = f.maximum.weapons.find((m) => m.id === a.id)) ==
                                              null
                                                ? void 0
                                                : s.nativeOptimal) == null
                                              ? void 0
                                              : y[n]) ?? F),
                                        ),
                                      }),
                                    ],
                                  }),
                                e.jsx(u, {
                                  component: "td",
                                  sx: {
                                    color:
                                      A > 1e-9
                                        ? "success.main"
                                        : A < -1e-9
                                        ? "error.main"
                                        : "text.secondary",
                                  },
                                  children:
                                    $ === 0 && A !== 0 ? ne(A) + " absolute" : ne(ze(F, $)) + "%",
                                }),
                              ],
                            },
                            `${a.id}:${n}`,
                          );
                        }),
                    ),
                  }),
                ],
              }),
            }),
            f.weapons.map((a) =>
              e.jsxs(
                l,
                {
                  variant: "caption",
                  children: [
                    a.name,
                    ": objective potential ",
                    a.currentPerformance.toFixed(2),
                    "% →",
                    " ",
                    a.performance.toFixed(2),
                    "%",
                  ],
                },
                a.id,
              ),
            ),
            w.size > 0 &&
              e.jsx(l, {
                variant: "caption",
                children:
                  "Dedicated casting tools use and display only their applicable spell scaling in shared builds; weapon catalysts retain AR and casting values.",
              }),
            e.jsx(l, {
              variant: "caption",
              children:
                "Weapon tiers come first. Status balances AR and effective buildup scaling progress. Displayed buildup excludes the Arcane bonus. Displayed potential is actual weapon performance.",
            }),
            e.jsx(B, {
              variant: "outlined",
              disabled: !C,
              onClick: () => o(f.stats),
              children: "Apply attributes",
            }),
            j &&
              e.jsx(
                Le,
                {
                  context: j,
                  optimizerContext: t,
                  stats: f.stats,
                  selectedFamilies: t.weapons.map((a) => a.weapon.weaponName),
                },
                JSON.stringify(f.stats),
              ),
          ],
        }),
    ],
  });
}
function jt({
  weaponCatalog: t,
  optimizerContext: o,
  onApplyOptimized: j,
  onOptimizerInvestment: c,
  onUndoOptimization: d,
  canUndoOptimization: g,
  draft: r,
  setDraft: k,
  recommendations: M,
}) {
  const { scenario: T, investment: W } = o,
    [h, f] = v.useState(""),
    [p, z] = v.useState(""),
    { entries: L, locked: C, minimumLocks: S } = r,
    w = v.useMemo(() => new Map(t.map((i) => [U(i), i])), [t]),
    a = v.useMemo(() => Ne(w, L, h), [w, L, h]),
    n = mt(w, L),
    b = { weapons: n, scenario: T, investment: W, locked: C, minimumLocks: S },
    $ = JSON.stringify({ entries: L, scenario: T, investment: W, locked: C, minimumLocks: S }),
    { ar: F, spell: A, status: x } = $e(n, T),
    R = ht(b);
  return e.jsxs(u, {
    sx: { display: "grid", gap: 2 },
    children: [
      e.jsx(l, { variant: "h6", children: "Multi-weapon build optimizer" }),
      e.jsx(l, {
        variant: "body2",
        children:
          "Choose two to six specific weapon and affinity variants. All use one attribute distribution and the main calculator's upgrade and hand settings. Search the complete Reforged weapon database here, independent of the main weapon table filters.",
      }),
      e.jsxs(u, {
        sx: { display: "flex", flexWrap: "wrap", gap: 1 },
        children: [
          e.jsx(O, {
            size: "small",
            label: "Search all weapons",
            value: h,
            onChange: (i) => {
              f(i.target.value), z("");
            },
          }),
          e.jsxs(O, {
            select: !0,
            size: "small",
            label: "Add weapon / affinity",
            value: a.some(([i]) => i === p) ? p : "",
            sx: { flex: 1, minWidth: 180 },
            onChange: (i) => z(i.target.value),
            children: [
              e.jsx(P, { value: "", children: "Select weapon" }),
              a.map(([i, s]) =>
                e.jsxs(P, { value: i, children: [s.name, " +", Q(s, T).upgradeLevel] }, i),
              ),
            ],
          }),
          e.jsx(B, {
            variant: "outlined",
            disabled: L.length >= me || !a.some(([i]) => i === p),
            onClick: () => {
              k((i) =>
                i.entries.length >= me || i.entries.some((s) => s.id === p)
                  ? i
                  : { ...i, entries: [...i.entries, { id: p, tier: 1 }] },
              ),
                z("");
            },
            children: "Add weapon",
          }),
        ],
      }),
      e.jsx(l, {
        variant: "caption",
        children:
          "Showing up to 200 available choices from the full database. Type a weapon or affinity name to narrow them. Main table filters do not affect this build. Your selected weapons, priority tiers and locks are retained when closing Weapon Tools or switching tabs, until the page is reloaded. Run the optimizer again after reopening.",
      }),
      e.jsx(u, {
        children: e.jsx(B, {
          size: "small",
          onClick: () => {
            k({ entries: [], locked: [], minimumLocks: {} }), z(""), f("");
          },
          disabled: !L.length && !C.length && !Object.values(S).some((i) => i !== void 0),
          children: "Clear build",
        }),
      }),
      L.map((i) => {
        const s = w.get(i.id);
        return e.jsxs(
          u,
          {
            sx: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 },
            children: [
              e.jsx(l, {
                sx: { flex: 1 },
                children: s
                  ? `${s.name} +${Q(s, T).upgradeLevel}`
                  : "Weapon missing from loaded database",
              }),
              e.jsx(O, {
                select: !0,
                size: "small",
                label: "Priority tier",
                value: i.tier,
                onChange: (y) =>
                  k((m) => ({
                    ...m,
                    entries: m.entries.map((D) =>
                      D.id === i.id ? { ...D, tier: Number(y.target.value) } : D,
                    ),
                  })),
                sx: { minWidth: 120 },
                children: Array.from({ length: me }, (y, m) =>
                  e.jsxs(P, { value: m + 1, children: [m + 1, m === 0 ? " (highest)" : ""] }, m),
                ),
              }),
              e.jsx(B, {
                onClick: () =>
                  k((y) => ({ ...y, entries: y.entries.filter((m) => m.id !== i.id) })),
                children: "Remove",
              }),
            ],
          },
          i.id,
        );
      }),
      e.jsx(l, {
        variant: "caption",
        children:
          "Higher weapon tiers always come first. Within a tier, scaling priority orders AR, casting and buildup groups; balanced modes compare all selected weapons. Balances net returns after paid-level costs. Every selected weapon must meet its requirements.",
      }),
      e.jsxs(O, {
        select: !0,
        size: "small",
        label: "Scaling priority",
        value: R === "status" ? "arStatus" : R,
        disabled: !F && !A && !x,
        onChange: (i) => c({ ...W, priority: i.target.value }),
        children: [
          e.jsx(P, { value: "ar", disabled: !F, children: "AR priority" }),
          e.jsx(P, { value: "spell", disabled: !A, children: "Spell scaling priority" }),
          e.jsx(P, { value: "arStatus", disabled: !x, children: "Status buildup" }),
          e.jsx(P, { value: "equal", children: "Equal priority" }),
        ],
      }),
      e.jsx(l, {
        variant: "caption",
        children:
          "AR and Spell prioritize their respective channel groups within each tier. Equal balances AR and casting; Status balances AR and buildup. Weapons without a selected channel retain an applicable metric.",
      }),
      e.jsxs(u, {
        children: [
          e.jsx(l, { variant: "subtitle2", children: "Exact attribute locks (optional)" }),
          e.jsx(u, {
            sx: { display: "flex", flexWrap: "wrap" },
            children: _.map((i) =>
              e.jsx(
                J,
                {
                  control: e.jsx(K, {
                    size: "small",
                    checked: C.includes(i),
                    onChange: (s, y) =>
                      k((m) => ({
                        ...m,
                        locked: y
                          ? [...m.locked.filter((D) => D !== i), i]
                          : m.locked.filter((D) => D !== i),
                      })),
                  }),
                  label: `${i.toUpperCase()} ${T.attributes[i]}`,
                },
                i,
              ),
            ),
          }),
        ],
      }),
      e.jsxs(u, {
        children: [
          e.jsx(l, { variant: "subtitle2", children: "Minimum attribute locks (optional)" }),
          e.jsx(u, {
            sx: {
              display: "grid",
              gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", sm: "repeat(5,minmax(0,1fr))" },
              gap: 1,
              mt: 1,
            },
            children: _.map((i) =>
              e.jsx(
                O,
                {
                  size: "small",
                  type: "number",
                  label: `${i.toUpperCase()} min`,
                  value: S[i] ?? "",
                  inputProps: { min: 0, max: 99, step: 1 },
                  onChange: (s) => {
                    const y = s.target.value;
                    k((m) => ({
                      ...m,
                      minimumLocks: {
                        ...m.minimumLocks,
                        [i]:
                          y === "" ? void 0 : Math.max(0, Math.min(99, Math.trunc(Number(y) || 0))),
                      },
                    }));
                  },
                },
                i,
              ),
            ),
          }),
          e.jsx(B, {
            size: "small",
            onClick: () => k((i) => ({ ...i, locked: [], minimumLocks: {} })),
            children: "Clear locks",
          }),
        ],
      }),
      g &&
        (L.length !== n.length || n.length < 2 || (!F && !A && !x)) &&
        e.jsx(u, { children: e.jsx(B, { onClick: d, children: "Undo" }) }),
      L.length !== n.length
        ? e.jsx(I, {
            severity: "warning",
            children:
              "A selected weapon is missing from the loaded regulation database. Remove it or reload the correct data before optimizing. Main table filters do not affect this build.",
          })
        : n.length < 2
        ? e.jsx(I, { severity: "info", children: "Add at least two weapons." })
        : !F && !A && !x
        ? e.jsx(I, { severity: "info", children: "No applicable objective in the selected build." })
        : e.jsxs(e.Fragment, {
            children: [
              e.jsx(
                vt,
                { request: b, onApply: j, onUndo: d, canUndo: g, recommendations: M },
                "shared-build:" + $,
              ),
              e.jsx(ft, { request: b }, "shared-class:" + $),
            ],
          }),
    ],
  });
}
const Y = (t) => (t === void 0 || !Number.isFinite(t) ? "—" : t.toFixed(2));
function yt({ points: t, current: o, label: j, markers: c = [] }) {
  if (!t.length) return e.jsx(l, { children: "No data available." });
  const d = t[0].level,
    g = t[t.length - 1].level,
    r = Math.min(...t.flatMap((h) => [h.ar, h.base])),
    k = Math.max(...t.flatMap((h) => [h.ar, h.base])),
    M = (h) => 55 + ((h - d) / Math.max(1, g - d)) * 605,
    T = (h) => 238 - ((h - r) / Math.max(1, k - r)) * 205,
    W = t.find((h) => h.level === o);
  return e.jsx(u, {
    sx: { width: "100%", overflow: "auto" },
    children: e.jsxs("svg", {
      viewBox: "0 0 690 280",
      role: "img",
      "aria-label": j,
      style: { width: "100%", minWidth: 300 },
      children: [
        [0, 0.25, 0.5, 0.75, 1].map((h) => {
          const f = r + (k - r) * h;
          return e.jsxs(
            "g",
            {
              children: [
                e.jsx("line", {
                  x1: "55",
                  x2: "660",
                  y1: T(f),
                  y2: T(f),
                  stroke: "currentColor",
                  opacity: ".15",
                }),
                e.jsx("text", {
                  x: "48",
                  y: T(f) + 4,
                  textAnchor: "end",
                  fill: "currentColor",
                  fontSize: "11",
                  children: f.toFixed(1),
                }),
              ],
            },
            h,
          );
        }),
        c
          .filter((h) => h.level >= d && h.level <= g)
          .map((h) =>
            e.jsxs(
              "g",
              {
                children: [
                  e.jsx("line", {
                    x1: M(h.level),
                    x2: M(h.level),
                    y1: "28",
                    y2: "238",
                    stroke: h.color,
                    strokeDasharray: "4 3",
                  }),
                  e.jsxs("title", { children: [h.label, ": ", h.level] }),
                ],
              },
              h.label + h.level,
            ),
          ),
        e.jsx("polyline", {
          points: t.map((h) => `${M(h.level)},${T(h.base)}`).join(" "),
          fill: "none",
          stroke: "#999",
          strokeDasharray: "5 4",
        }),
        e.jsx("polyline", {
          points: t.map((h) => `${M(h.level)},${T(h.ar)}`).join(" "),
          fill: "none",
          stroke: "#dda34c",
          strokeWidth: "2.5",
        }),
        W &&
          e.jsx("circle", {
            cx: M(o),
            cy: T(W.ar),
            r: "5",
            fill: "#dda34c",
            stroke: "currentColor",
            children: e.jsxs("title", { children: [o, ": ", Y(W.ar)] }),
          }),
        [
          ...new Set([
            d,
            Math.round(d + (g - d) / 4),
            Math.round((d + g) / 2),
            Math.round(d + (g - d) * 0.75),
            g,
          ]),
        ].map((h) =>
          e.jsx(
            "text",
            {
              x: M(h),
              y: "255",
              textAnchor: "middle",
              fill: "currentColor",
              fontSize: "11",
              children: h,
            },
            h,
          ),
        ),
        e.jsx("text", {
          x: "355",
          y: "274",
          textAnchor: "middle",
          fill: "currentColor",
          fontSize: "12",
          children: j,
        }),
      ],
    }),
  });
}
function Ct({ row: t }) {
  var $, F, A;
  const o = te(),
    [j, c] = t,
    [d, g] = v.useState("str"),
    [r, k] = v.useState("ar"),
    [M, T] = v.useState("total"),
    W = Oe[d],
    h = r === "upgrade",
    f = v.useMemo(
      () =>
        De("analysis graph", () =>
          h
            ? j.attack.map((x, R) => {
                var s;
                const i = (s = c.evaluateWeaponScenario) == null ? void 0 : s.call(c, {}, R);
                return { level: R, ar: i ? xe(i) : 0, base: i ? Ue(i) : 0 };
              })
            : Ge(c, d, W),
        ),
      [j, c, d, W, h],
    ),
    p =
      r === "marginal"
        ? f.slice(0, -1).map((x, R) => ({ level: x.level, ar: f[R + 1].ar - x.ar, base: 0 }))
        : f,
    z =
      r === "upgrade"
        ? c.upgradeLevel
        : ((F = ($ = c.getNextPointARGain) == null ? void 0 : $.call(c, d)) == null
            ? void 0
            : F.level) ?? W,
    L = r === "upgrade" || (A = c.getScalingEfficiency) == null ? void 0 : A.call(c, void 0, d),
    C = ((L == null ? void 0 : L.title) ?? "")
      .split(
        `
`,
      )
      .flatMap((x) => {
        const R = x.match(
          /^(Estimated soft caps|Severe diminishing returns|Practical hard cap|Mathematical hard cap):\s*([\d, ]+)/,
        );
        return R
          ? R[2]
              .split(",")
              .map((i) => ({
                level: Number(i.trim()),
                color: R[1].startsWith("Estimated")
                  ? "#cda322"
                  : R[1].startsWith("Severe")
                  ? "#ef8e3c"
                  : "#999",
                label: R[1],
              }))
          : [];
      }),
    S = v.useMemo(() => {
      var x;
      return (x = c.evaluateWeaponScenario) == null ? void 0 : x.call(c, {}, c.upgradeLevel, !0);
    }, [c]),
    w = M === "total" ? Z : [Number(M)],
    a = ue.map((x) =>
      w.reduce((R, i) => {
        var s, y;
        return (
          R +
          (((y = (s = S == null ? void 0 : S.attributeARContributions) == null ? void 0 : s[i]) ==
          null
            ? void 0
            : y[x]) ?? 0)
        );
      }, 0),
    ),
    n = w.reduce((x, R) => x + (c.attackPower[R] ?? 0) - (c.baseAttackPower[R] ?? 0), 0),
    b = n - a.reduce((x, R) => x + R, 0);
  return e.jsxs(u, {
    sx: { display: "grid", gap: 2 },
    children: [
      e.jsxs(l, { variant: "h6", children: [j.name, " +", c.upgradeLevel] }),
      c.remainingAttributePoints !== void 0 &&
        e.jsxs(l, {
          variant: "caption",
          color: "text.secondary",
          children: [
            "Budget: ",
            c.remainingAttributePoints,
            " points left. Graphs and all-stats-99 metrics are unrestricted theoretical references; joint budget and transfer guidance is shown in scaling tooltips.",
          ],
        }),
      e.jsxs(u, {
        sx: { display: "flex", flexWrap: "wrap", gap: 1 },
        children: [
          e.jsx(O, {
            select: !0,
            size: "small",
            label: "Graph",
            title: o("Choose total AR, marginal next-point AR or upgrade progression."),
            value: r,
            onChange: (x) => k(x.target.value),
            sx: { minWidth: 170 },
            children: [
              ["ar", "Total AR"],
              ["marginal", "Next-point AR"],
              ["upgrade", "Upgrade progression"],
            ].map(([x, R]) => e.jsx(P, { value: x, children: R }, x)),
          }),
          r !== "upgrade" &&
            e.jsx(O, {
              select: !0,
              size: "small",
              label: "Attribute",
              title: o("Vary this attribute while keeping other attributes fixed."),
              value: d,
              onChange: (x) => g(x.target.value),
              children: ue.map((x) => e.jsx(P, { value: x, children: x.toUpperCase() }, x)),
            }),
        ],
      }),
      e.jsx(yt, {
        points: p,
        current: z,
        label: r === "upgrade" ? "Weapon upgrade" : d.toUpperCase(),
        markers: C,
      }),
      e.jsxs(l, {
        variant: "caption",
        children: [
          "Gold: ",
          r === "marginal" ? "unrounded AR from the next point" : "total unrounded AR",
          ". Grey dashed: ",
          r === "marginal" ? "zero" : "base AR",
          ". Other attributes and hand setting are unchanged. Unmet requirements can produce jumps. Hover cap lines for labels.",
        ],
      }),
      L &&
        e.jsx(l, {
          component: "pre",
          variant: "caption",
          sx: { whiteSpace: "pre-wrap", fontFamily: "inherit", m: 0 },
          children: L.title,
        }),
      e.jsx(u, {
        sx: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 1 },
        children: [
          ["Current AR", xe(c)],
          ["AR at all stats 99", re(t, "maxWeaponAR")],
          ["AR remaining", re(t, "remainingWeaponAR")],
        ].map(([x, R]) =>
          e.jsxs(
            u,
            {
              children: [
                e.jsx(l, { variant: "caption", children: x }),
                e.jsx(l, { variant: "h6", children: Y(Number(R)) }),
              ],
            },
            String(x),
          ),
        ),
      }),
      e.jsx(l, { variant: "subtitle1", children: "Attribute damage contributions" }),
      e.jsxs(O, {
        select: !0,
        size: "small",
        label: "Damage type",
        title: o("Choose which damage type to use in the attribute contribution breakdown."),
        value: M,
        onChange: (x) => T(x.target.value),
        children: [
          e.jsx(P, { value: "total", children: "All damage types" }),
          Z.map((x) => e.jsx(P, { value: String(x), children: q.get(x) ?? String(x) }, x)),
        ],
      }),
      S != null && S.attributeARContributions
        ? e.jsxs(u, {
            sx: { display: "grid", gap: 0.5 },
            children: [
              ue.map((x, R) =>
                e.jsxs(
                  u,
                  {
                    sx: {
                      display: "grid",
                      gridTemplateColumns: "45px 1fr 75px",
                      gap: 1,
                      alignItems: "center",
                    },
                    children: [
                      e.jsx(l, { variant: "body2", children: x.toUpperCase() }),
                      e.jsx(u, {
                        sx: { height: 7, bgcolor: "action.hover" },
                        children: e.jsx(u, {
                          sx: {
                            height: 7,
                            width: `${(100 * Math.abs(a[R])) / Math.max(1, ...a.map(Math.abs))}%`,
                            bgcolor: a[R] < 0 ? "error.main" : "primary.main",
                          },
                        }),
                      }),
                      e.jsx(l, { variant: "body2", align: "right", children: Y(a[R]) }),
                    ],
                  },
                  x,
                ),
              ),
              e.jsxs(l, {
                variant: "body2",
                children: ["Requirement penalty / other scaling adjustment: ", Y(b)],
              }),
              e.jsxs(l, { variant: "body2", children: ["Total scaling AR: ", Y(n)] }),
            ],
          })
        : e.jsx(l, { children: "Breakdown unavailable." }),
      e.jsx(l, { variant: "subtitle1", children: "Efficiency metrics" }),
      Ie.map(([x, , R]) =>
        e.jsxs(
          u,
          {
            sx: { display: "flex", justifyContent: "space-between", gap: 2 },
            children: [
              e.jsx(l, { variant: "body2", children: R }),
              e.jsx(l, { variant: "body2", children: Y(re(t, x)) }),
            ],
          },
          x,
        ),
      ),
    ],
  });
}
const St = [
  { label: "Total AR", value: (t) => xe(t[1]) },
  { label: "Weight", value: (t) => t[0].weight, lower: !0 },
  { label: "Effective poise", value: _e },
  { label: "Effective critical rating", value: He },
  { label: "Effective stamina cost %", value: (t) => Ve(t) * 100, lower: !0 },
  { label: "AR / weight", value: (t) => re(t, "arPerWeight") },
  ...Z.map((t) => ({ label: q.get(t) ?? String(t), value: (o) => o[1].attackPower[t] ?? 0 })),
  ...oe.map((t) => ({ label: q.get(t) ?? String(t), value: (o) => o[1].attackPower[t] ?? 0 })),
];
function kt({ rows: t, onRemove: o }) {
  const j = te();
  return t.length
    ? e.jsx(u, {
        sx: { overflowX: "auto" },
        children: e.jsxs(u, {
          component: "table",
          sx: {
            width: "100%",
            borderCollapse: "collapse",
            "& td, & th": { p: 1, borderBottom: 1, borderColor: "divider", textAlign: "right" },
            "& td:first-of-type, & th:first-of-type": { textAlign: "left" },
          },
          children: [
            e.jsx("thead", {
              children: e.jsxs("tr", {
                children: [
                  e.jsx("th", { children: "Property" }),
                  t.map(([c, d]) =>
                    e.jsxs(
                      "th",
                      {
                        children: [
                          c.name,
                          " +",
                          d.upgradeLevel,
                          e.jsx("br", {}),
                          e.jsx(B, {
                            title: j(
                              "Remove this weapon from the pinned comparison and favourites.",
                            ),
                            size: "small",
                            onClick: () => o(U(c)),
                            children: "Unpin",
                          }),
                        ],
                      },
                      U(c),
                    ),
                  ),
                ],
              }),
            }),
            e.jsx("tbody", {
              children: St.map((c) => {
                const d = t.map(c.value);
                if (d.every((k) => !k) && oe.some((k) => q.get(k) === c.label)) return null;
                const g = d.filter((k) => k !== void 0 && Number.isFinite(k)),
                  r = (c.lower ? Math.min : Math.max)(...g);
                return e.jsxs(
                  "tr",
                  {
                    children: [
                      e.jsx("td", { children: c.label }),
                      d.map((k, M) =>
                        e.jsx(
                          u,
                          {
                            component: "td",
                            sx: {
                              color:
                                g.length > 1 && k === r && g.some((T) => T !== r)
                                  ? "success.main"
                                  : void 0,
                            },
                            children: Y(k),
                          },
                          M,
                        ),
                      ),
                    ],
                  },
                  c.label,
                );
              }),
            }),
          ],
        }),
      })
    : e.jsx(l, {
        variant: "body2",
        children:
          "Pin weapons using the selection below. Pinned weapons remain here even when filters change.",
      });
}
const Rt = v.memo(function ({
  weaponCatalog: o,
  rows: j,
  allFilteredRows: c,
  pinnedRows: d,
  pinnedKeys: g,
  onPin: r,
  filters: k,
  onFilters: M,
  optimizerContext: T,
  onApplyOptimized: W,
  onOptimizerInvestment: h,
  onUndoOptimization: f,
  canUndoOptimization: p,
  open: z,
  onClose: L,
}) {
  const C = te(),
    S = v.useId(),
    [w, a] = v.useState("analysis"),
    [n, b] = v.useState(""),
    [$, F] = v.useState(""),
    [A, x] = v.useState({ entries: [], locked: [], minimumLocks: {} }),
    R = v.useMemo(() => {
      if (!z || (w !== "analysis" && w !== "compare")) return [];
      const E = $.toLowerCase();
      return j.filter(([G]) => G.name.toLowerCase().includes(E));
    }, [z, w, j, $]),
    i =
      z && (w === "analysis" || w === "compare")
        ? j.find(([E]) => U(E) === n) ?? d.find(([E]) => U(E) === n) ?? R[0]
        : void 0,
    [s, y] = v.useState(""),
    [m, D] = v.useState(""),
    ee = v.useMemo(() => new Map(o.map((E) => [U(E), E])), [o]),
    H = v.useMemo(() => (z && w === "optimizer" ? xt(ee, m, s) : void 0), [z, w, ee, m, s]),
    V = H == null ? void 0 : H.weapon;
  return e.jsxs(Ye, {
    open: z,
    onClose: L,
    fullWidth: !0,
    maxWidth: "md",
    children: [
      e.jsx(Xe, { children: "Weapon Tools" }),
      z &&
        e.jsxs(Je, {
          dividers: !0,
          children: [
            e.jsxs(Ke, {
              value: w,
              onChange: (E, G) => a(G),
              variant: "scrollable",
              scrollButtons: "auto",
              allowScrollButtonsMobile: !0,
              "aria-label": "Weapon tools",
              sx: {
                mb: 2,
                minHeight: 38,
                borderBottom: 1,
                borderColor: "divider",
                "& .MuiTabs-indicator": { backgroundColor: "#ffb452" },
                "& .MuiTab-root": {
                  minHeight: 38,
                  minWidth: 0,
                  px: 1.5,
                  py: 1,
                  textTransform: "none",
                  color: "text.secondary",
                  "&.Mui-selected": { color: "#ffb452" },
                  "&.Mui-focusVisible": { outline: "2px solid #f1d29d", outlineOffset: -2 },
                },
              },
              children: [
                e.jsx(X, {
                  value: "analysis",
                  label: "Analysis",
                  id: S + "-analysis",
                  "aria-controls": S + "-panel-analysis",
                  title: C("Inspect AR curves, cap estimates and attribute contributions."),
                }),
                e.jsx(X, {
                  value: "optimizer",
                  label: "Optimizer",
                  id: S + "-optimizer",
                  "aria-controls": S + "-panel-optimizer",
                  title: C(
                    "Find a legal attribute distribution within the selected budget and locks.",
                  ),
                }),
                e.jsx(X, {
                  value: "multi",
                  label: "Shared build",
                  id: S + "-multi",
                  "aria-controls": S + "-panel-multi",
                  title: C("Optimize multiple weapon and affinity variants together."),
                }),
                e.jsx(X, {
                  value: "compare",
                  label: "Compare",
                  id: S + "-compare",
                  "aria-controls": S + "-panel-compare",
                  title: C("Compare pinned weapons and manage favourites."),
                }),
                e.jsx(X, {
                  value: "filters",
                  label: "Filters",
                  id: S + "-filters",
                  "aria-controls": S + "-panel-filters",
                  title: C("Filter matching weapons by numerical statistics."),
                }),
                e.jsx(X, {
                  value: "export",
                  label: "Export",
                  id: S + "-export",
                  "aria-controls": S + "-panel-export",
                  title: C("Download weapon statistics as a CSV file."),
                }),
              ],
            }),
            ["analysis", "optimizer", "multi", "compare", "filters", "export"]
              .filter((E) => E !== w)
              .map((E) =>
                e.jsx(
                  u,
                  {
                    role: "tabpanel",
                    id: S + "-panel-" + E,
                    "aria-labelledby": S + "-" + E,
                    hidden: !0,
                  },
                  E,
                ),
              ),
            e.jsxs(u, {
              role: "tabpanel",
              id: S + "-panel-" + w,
              "aria-labelledby": S + "-" + w,
              tabIndex: 0,
              children: [
                (w === "analysis" || w === "compare") &&
                  e.jsxs(u, {
                    sx: { display: "flex", gap: 1, flexWrap: "wrap", mb: 2 },
                    children: [
                      e.jsx(O, {
                        size: "small",
                        label: "Search displayed weapons",
                        title: C("Narrow the displayed weapon selector by name."),
                        value: $,
                        onChange: (E) => F(E.target.value),
                      }),
                      e.jsx(O, {
                        select: !0,
                        size: "small",
                        label: "Weapon",
                        title: C("Choose a weapon to analyze or pin for comparison."),
                        value: i ? U(i[0]) : "",
                        onChange: (E) => b(E.target.value),
                        sx: { flex: 1, minWidth: 180 },
                        children: [
                          ...new Map(
                            [...R, ...d, ...(i ? [i] : [])].map((E) => [U(E[0]), E]),
                          ).values(),
                        ].map(([E, G]) =>
                          e.jsxs(
                            P,
                            { value: U(E), children: [E.name, " +", G.upgradeLevel] },
                            U(E),
                          ),
                        ),
                      }),
                      i &&
                        e.jsx(B, {
                          variant: "outlined",
                          size: "small",
                          title: C(
                            "Pin or unpin this weapon for comparison; pins persist when filters change.",
                          ),
                          onClick: () => r(U(i[0])),
                          children: g.includes(U(i[0])) ? "Unpin" : "Pin",
                        }),
                    ],
                  }),
                w === "optimizer" &&
                  H &&
                  e.jsxs(u, {
                    sx: { display: "grid", gap: 1, mb: 2 },
                    children: [
                      e.jsxs(u, {
                        sx: { display: "flex", gap: 1, flexWrap: "wrap" },
                        children: [
                          e.jsx(O, {
                            size: "small",
                            label: "Search all weapons",
                            title: C(
                              "Search the full decoded weapon catalog, independent of main table filters.",
                            ),
                            value: s,
                            onChange: (E) => y(E.target.value),
                          }),
                          e.jsxs(O, {
                            select: !0,
                            size: "small",
                            label: "Weapon / affinity",
                            value: V ? m : "",
                            onChange: (E) => D(E.target.value),
                            sx: { flex: 1, minWidth: 180 },
                            children: [
                              e.jsx(P, { value: "", children: "Select weapon" }),
                              H.choices.map(([E, G]) =>
                                e.jsxs(
                                  P,
                                  {
                                    value: E,
                                    children: [G.name, " +", Q(G, T.scenario).upgradeLevel],
                                  },
                                  E,
                                ),
                              ),
                            ],
                          }),
                          V &&
                            e.jsx(B, {
                              variant: "outlined",
                              size: "small",
                              title: C(
                                "Pin or unpin this weapon for comparison; pins persist when filters change.",
                              ),
                              onClick: () => r(m),
                              children: g.includes(m) ? "Unpin" : "Pin",
                            }),
                        ],
                      }),
                      e.jsx(l, {
                        variant: "caption",
                        children:
                          "Search all weapon and affinity variants, regardless of main table filters. Showing up to 200 matches plus your current selection. Choose a weapon from the dropdown; searching does not change the selected weapon.",
                      }),
                      H.matchCount === 0 &&
                        e.jsxs(l, {
                          variant: "body2",
                          children: [
                            "No catalog matches for this search.",
                            " ",
                            V ? "Your selected weapon is unchanged." : "Try another weapon name.",
                          ],
                        }),
                      m &&
                        !V &&
                        e.jsx(l, {
                          color: "warning.main",
                          variant: "body2",
                          children:
                            "The previously selected weapon is missing from the loaded database. Choose another weapon.",
                        }),
                    ],
                  }),
                w === "analysis" &&
                  (i ? e.jsx(Ct, { row: i }) : e.jsx(l, { children: "No weapon available." })),
                w === "optimizer" &&
                  (V
                    ? e.jsx(
                        pt,
                        {
                          recommendations: { catalog: o, filteredRows: c, pinnedKeys: g, onPin: r },
                          weapon: V,
                          optimizerContext: T,
                          onApplyOptimized: W,
                          onOptimizerInvestment: h,
                          onUndoOptimization: f,
                          canUndoOptimization: p,
                        },
                        U(V),
                      )
                    : e.jsx(l, {
                        children: "Choose a weapon and affinity from the full catalog to optimize.",
                      })),
                w === "multi" &&
                  e.jsx(jt, {
                    recommendations: { catalog: o, filteredRows: c, pinnedKeys: g, onPin: r },
                    draft: A,
                    setDraft: x,
                    weaponCatalog: o,
                    optimizerContext: T,
                    onApplyOptimized: W,
                    onOptimizerInvestment: h,
                    onUndoOptimization: f,
                    canUndoOptimization: p,
                  }),
                w === "compare" && e.jsx(kt, { rows: d, onRemove: r }),
                w === "filters" &&
                  e.jsxs(u, {
                    sx: { display: "grid", gap: 2 },
                    children: [
                      e.jsx(l, {
                        variant: "body2",
                        children:
                          "Filters apply to all matching weapons before sorting and the display limit. Blank fields are disabled.",
                      }),
                      [
                        ["minAR", "Minimum AR"],
                        ["maxWeight", "Maximum weight"],
                        ["minPoise", "Minimum effective poise"],
                        ["minCrit", "Minimum effective critical rating"],
                        ["maxStamina", "Maximum effective stamina cost (%)"],
                        ["minStatus", "Minimum status buildup"],
                      ].map(([E, G]) =>
                        e.jsx(
                          O,
                          {
                            size: "small",
                            type: "number",
                            label: G,
                            title: C(
                              `${G}: enter a limit to filter all matching weapons; leave blank to disable.`,
                            ),
                            value: k[E] ?? "",
                            onChange: (be) => {
                              const ve = Number(be.target.value);
                              M({
                                ...k,
                                [E]: be.target.value === "" || !Number.isFinite(ve) ? void 0 : ve,
                              });
                            },
                          },
                          E,
                        ),
                      ),
                      e.jsxs(O, {
                        select: !0,
                        size: "small",
                        label: "Status type",
                        title: C(
                          "Select which buildup the minimum status filter applies to; Any uses the largest buildup.",
                        ),
                        value: k.statusType === void 0 ? "any" : String(k.statusType),
                        onChange: (E) =>
                          M({
                            ...k,
                            statusType: E.target.value === "any" ? void 0 : Number(E.target.value),
                          }),
                        children: [
                          e.jsx(P, { value: "any", children: "Any status" }),
                          oe.map((E) =>
                            e.jsx(P, { value: String(E), children: q.get(E) ?? String(E) }, E),
                          ),
                        ],
                      }),
                      e.jsx(B, {
                        title: C("Remove all numeric filters."),
                        onClick: () => M({}),
                        children: "Clear filters",
                      }),
                    ],
                  }),
                w === "export" &&
                  e.jsxs(u, {
                    sx: { display: "grid", gap: 2 },
                    children: [
                      e.jsx(l, {
                        children:
                          "CSV export includes base and effective weapon statistics, damage types, statuses and next-point gains. Exports unrounded values.",
                      }),
                      e.jsxs(B, {
                        variant: "outlined",
                        title: C("Download only the currently displayed rows as CSV."),
                        onClick: () => Ce(j),
                        disabled: !j.length,
                        children: ["Export displayed rows (", j.length, ")"],
                      }),
                      e.jsxs(B, {
                        variant: "outlined",
                        title: C(
                          "Download every matching filtered row, including rows beyond the display limit.",
                        ),
                        onClick: () => Ce(c),
                        disabled: !c.length,
                        children: ["Export all filtered rows (", c.length, ")"],
                      }),
                    ],
                  }),
              ],
            }),
          ],
        }),
      e.jsx(Qe, {
        children: e.jsx(B, {
          title: C("Close Weapon Tools and return to the table."),
          onClick: L,
          children: "Done",
        }),
      }),
    ],
  });
});
export { Rt as InsightsDialog };
