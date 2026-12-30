import {
  u as E,
  a as z,
  r as w,
  j as e,
  D as q,
  b as I,
  B as o,
  T as r,
  c as d,
  d as D,
  e as x,
  M as k,
  f as L,
  A as C,
  g as W,
} from "./index-6c6453ca.js";
import { L as N } from "./LinearProgress-d64010f6.js";
const m = [
    {
      id: "setup",
      title: "Enter your character stats",
      intro:
        "Start with the five offensive attributes shown on your character status screen: Strength, Dexterity, Intelligence, Faith and Arcane.",
      details: [
        {
          label: "Weapon Level",
          text: "Choose the upgrade level you actually use. The paired regular/special levels represent the corresponding upgrade paths.",
        },
        {
          label: "Two handing",
          text: "Enable this if you use the weapon two-handed. Reforged adjusts the Strength requirement, but does not add the vanilla two-handed AR scaling bonus.",
        },
        {
          label: "Grafted Runes",
          text: "If you use the rune controls, enter your displayed offensive totals including active rune bonuses. The selected rune levels protect those free points; they are not added a second time.",
        },
      ],
      tip: "You can compare weapons without configuring a point budget. The advanced tools are optional.",
    },
    {
      id: "find",
      title: "Find a weapon or affinity",
      intro:
        "Use the menu on the left (or the menu button on a small screen) to narrow the weapon list.",
      details: [
        {
          label: "Weapon, affinity and type filters",
          text: "Select the weapon family, affinity or weapon type you want to compare. Clear filters to broaden the results.",
        },
        {
          label: "Effective only",
          text: "Show only weapons whose attribute requirements you meet. Red requirement values indicate that a weapon needs more of an attribute.",
        },
        {
          label: "Include DLC weapons / Include Tarnished Packed Edition weapons",
          text: "Include DLC equipment when appropriate. Click a weapon name to visit its linked wiki article.",
        },
      ],
      tip: "If your weapon is missing, check the affinity, weapon type, DLC, requirement and numeric filters before changing your build.",
    },
    {
      id: "read",
      title: "Read and sort the results",
      intro:
        "Click a sortable column heading to rank the matching weapons. Click again to reverse the order. For a caster, sort by the relevant spell scaling column rather than melee AR.",
      details: [
        {
          label: "Total AR",
          text: "Attack Rating is the sum of the weapon's damage channels before enemy defenses. Higher AR is not necessarily higher actual damage.",
        },
        {
          label: "Spell scaling",
          text: "The casting strength of a staff, seal or other catalyst, separate from its melee damage.",
        },
        {
          label: "Scaling efficiency colours",
          text: "Enable them to see where further investment may be useful. Green indicates efficient gains, yellow and orange indicate diminishing gains, and grey indicates capped or unhelpful investment in the current search. Fixed bands: 2 or more units per point is efficient, 1 to below 2 is diminishing, and positive gains below 1 are severe.",
        },
      ],
      example:
        "A weapon with 500 AR is not automatically better than one with 490 AR. Weight, moveset, damage types, status effects and other properties also matter.",
      tip: "Turn on Calculator help tooltips and Scaling efficiency tooltips for explanations and numerical details when hovering.",
    },
    {
      id: "budget",
      title: "Set a realistic attribute budget",
      intro:
        "Choose your starting class in Attribute investment so the calculator knows which points cannot be removed.",
      details: [
        {
          label: "Manual budget",
          text: "Enter the total paid offensive points you want to distribute, not merely the unspent points.",
        },
        {
          label: "Calculate budget from Rune Level",
          text: "Select a named class, enter your current or planned RL and your Vigor, Mind and Endurance targets without free rune bonuses. The calculator reserves those levels and derives the offensive budget.",
        },
        {
          label: "Grafted Rune bonuses",
          text: "Choose the free +0 to +4 bonuses that are already included in your offensive totals. Check the protected minimums and correct any invalid or over-budget stats.",
        },
      ],
      example:
        "At RL150 you have earned 140 levels since RL10. If 68 of them are reserved for Vigor, Mind and Endurance, 72 paid offensive points remain before stat caps.",
      tip: "Class selection and rune settings do not automatically rewrite your stats. Use Reset stats to minimum only if you deliberately want to reset them.",
    },
    {
      id: "optimize",
      title: "Optimize a selected weapon",
      intro:
        "Open Weapon Tools → Optimize attributes. Select the exact weapon and affinity, enable a valid budget, then choose an objective.",
      details: [
        {
          label: "AR / Spell / Equal priority",
          text: "AR maximizes attack rating, Spell maximizes casting, and Equal balances both. Status balances attack rating and effective buildup.",
        },
        {
          label: "Locks",
          text: "Exact locks keep a stat at its current value. Minimum locks let the stat rise but never fall below your chosen value.",
        },
        {
          label: "Optimize attribute distribution",
          text: "Run the search, review the suggested allocation and before/after values, and select an alternative if one is available. Apply optimized attributes only if you want to use the result. Undo restores the previous allocation while available.",
        },
      ],
      tip: "If you are planning a new character, Compare starting classes highlights the best class or tied classes without switching your selected class.",
    },
    {
      id: "personalize",
      title: "Compare, customize and share",
      intro:
        "Use Weapon Tools and Customize weapon columns to focus on the information you care about.",
      details: [
        {
          label: "Analysis and Compare / favourites",
          text: "Inspect scaling and upgrade graphs, pin weapon variants and compare their damage and effective statistics side by side.",
        },
        {
          label: "Columns and Layout",
          text: "Show or hide metrics, move or freeze columns, choose compact display and save a preset.",
        },
        {
          label: "Presets & sharing and Export",
          text: "Share supported calculator settings with a URL or export displayed or all filtered results as CSV for further analysis.",
        },
      ],
      tip: "Use the Advanced tutorial whenever you want to understand a particular option or calculation in detail.",
    },
  ],
  g = [
    {
      id: "scope",
      title: "Scope, data and accuracy",
      intro:
        "This calculator compares weapon statistics for the active ELDEN RING Reforged regulation version, shown above the weapon table.",
      details: [
        {
          label: "Data source",
          text: "Weapon parameters, scaling curves, reinforcement multipliers and attribute-dependent bonuses are extracted from regulation.bin; weapon names come from the matching English message archives. Affinity variants are separate entries, not necessarily unique weapon families.",
        },
        {
          label: "Supported game",
          text: "Reforged is the only supported regulation. Vanilla, Convergence and Clever's are not selectable. Some inherited weapon wiki links point to the vanilla wiki; mapped Reforged weapons use Reforged articles.",
        },
        {
          label: "What is not simulated",
          text: "The calculator is not a combat simulator or a complete build planner. Enemy defenses, motion values, movesets, conditional buffs, talismans, spell-specific multipliers, actual attack timing and DPS are not modeled by total AR.",
        },
      ],
      tip: "Use the regulation version notice to check that the calculator matches your installed mod. Verify unusual results in-game.",
    },
    {
      id: "inputs",
      title: "Attributes, weapon level and hand settings",
      intro: "The main inputs establish the same calculation scenario for every matching weapon.",
      details: [
        {
          label: "STR / DEX / INT / FAI / ARC",
          text: "Strength, Dexterity, Intelligence, Faith and Arcane affect damage, casting and status according to each weapon's actual scaling data. Enter the effective offensive totals you want to evaluate, including selected active Grafted Rune bonuses.",
        },
        {
          label: "Weapon Level",
          text: "Select the reinforcement level. Regular and special weapon upgrade paths are paired in the picker; each weapon uses the appropriate upgrade table. Upgrades can change base damage, coefficients and guarding stats.",
        },
        {
          label: "Two handing",
          text: "Reforged retains the two-handed Strength requirement adjustment (normally 1.5 times Strength), but disables the vanilla-style two-handed AR scaling boost. The separate 8% in-combat two-handing damage bonus is not included in displayed AR. Passive attribute multipliers do not use the two-handed Strength value.",
        },
        {
          label: "Arcane buildup bonus",
          text: "The regulation-defined Arcane buildup bonus is included automatically where applicable. It is not a general AR or damage bonus.",
        },
      ],
    },
    {
      id: "filters",
      title: "Weapon selection, affinities and requirements",
      intro:
        "Filters determine which rows are available for comparison. They do not alter the damage formula.",
      details: [
        {
          label: "Weapon / affinity / weapon type",
          text: "Narrow results to weapon families, individual affinities and categories. Affinities may change damage types, scaling coefficients, status buildup and other statistics. Select the exact affinity before optimizing.",
        },
        {
          label: "Include DLC weapons / Include Tarnished Packed Edition weapons",
          text: "Controls DLC and Tarnished Edition weapon families independently. Other active filters still apply.",
        },
        {
          label: "Effective only and red requirements",
          text: "Effective only hides weapons with unmet attribute requirements. If disabled, such rows can appear with red requirements and damage or scaling penalties. Requirement-aware optimization only proposes legal allocations.",
        },
        {
          label: "Group by type and sorting",
          text: "Group by type organizes weapons by category. Click sortable headers to select a metric and change its direction. Secondary sort breaks ties. Grouping, filters and result limits can affect which rows are visible.",
        },
        {
          label: "Weapon links",
          text: "Click the weapon name to open its linked wiki article. Reforged-only and renamed weapons use explicit mappings where available; wiki content is separate from the calculator data.",
        },
      ],
    },
    {
      id: "ar",
      title: "Attack rating, base damage and scaling",
      intro:
        "AR (Attack Rating) is a pre-defense weapon damage statistic, not a prediction of a hit against a particular enemy.",
      details: [
        {
          label: "Base + scaling",
          text: "At the selected upgrade, the calculator multiplies base damage by an attribute-dependent scaling multiplier for each damage type. The scaling addition is the resulting damage minus the upgraded base. Total AR sums physical, magic, fire, lightning and holy damage; status buildup and spell scaling are not added.",
        },
        {
          label: "Show damage split",
          text: "Separates the damage channels rather than treating all damage as one total. Split base and scaling damage shows their individual contributions side by side.",
        },
        {
          label: "Numeric scaling",
          text: "Shows the upgraded scaling coefficient derived from regulation data, multiplied by 100 for display. A coefficient of 1.365 is shown as 136.5. It is not 136.5 AR and does not mean that every level adds 136.5 damage.",
        },
        {
          label: "Damage-specific influence",
          text: "Each channel has its own correction flags, attribute curves and possible influence multipliers. A stat may contribute differently to physical and elemental damage. Non-neutral influences and requirement penalties follow the engine's special correction rules.",
        },
        {
          label: "Rounding",
          text: "The table displays rounded or truncated values according to the column. Analytical calculations use unrounded values. Displayed components may not add up exactly to the displayed total.",
        },
      ],
      example:
        "Hypothetical physical base 100 plus 50 scaling and fire base 80 plus 20 scaling yields 250 total AR. Two damage types are mitigated separately in combat, so 250 AR is not necessarily 250 HP damage.",
    },
    {
      id: "casting",
      title: "Spell scaling and hybrid catalysts",
      intro:
        "Spell scaling is separate from melee AR. A catalyst can have spell scaling even when it has no melee base attack damage.",
      details: [
        {
          label: "Spell / sorcery / incantation scaling",
          text: "The casting channels use their own relevant scaling multipliers. The combined Spell scaling view and separate casting columns show supported values; a missing channel is not a second damage source.",
        },
        {
          label: "Hybrid catalysts",
          text: "A weapon that can attack and cast may benefit from different offensive attributes for AR and casting. Compare the appropriate metrics and choose a priority rather than assuming the highest AR is the best catalyst.",
        },
        {
          label: "Spell efficiency",
          text: "Colour stages and next-point spell gains evaluate casting scaling rather than melee base damage. A catalyst with zero AR can still have valuable spell scaling.",
        },
        {
          label: "Limitations",
          text: "Casting scaling is an input to spell damage, not the final damage of every spell. Individual spell multipliers, buffs, healing rules and enemy resistance may differ.",
        },
      ],
    },
    {
      id: "statuses",
      title: "Status buildup and enemy-type modifiers",
      intro:
        "Status values describe buildup, not attack rating or damage per hit from a triggered status.",
      details: [
        {
          label: "Status columns",
          text: "Applicable weapons can show poison, bleed, frost, scarlet rot, sleep, madness and other supported Reforged buildup channels. Status values may have separate correction curves and Arcane-related modifiers.",
        },
        {
          label: "Interpreting a number",
          text: "Buildup contributes toward an enemy's status threshold. Resistance, decay, moveset multipliers and enemy immunity affect how often a status triggers; buildup alone cannot predict DPS.",
        },
        {
          label: "Enemy-type damage modifiers",
          text: "Reforged-specific enemy-type damage labels represent conditional modifiers against the named enemy category. They are separate from the unconditional total AR.",
        },
        {
          label: "Optimization",
          text: "Status balances progress through the attainable AR and effective buildup ranges. Multiple statuses use normalized values. Use locks to preserve other attributes.",
        },
      ],
    },
    {
      id: "properties",
      title: "Weapon properties, guarding and effective bonuses",
      intro:
        "Base weapon properties and effective properties are shown separately so you can compare trade-offs beyond AR.",
      details: [
        {
          label: "Critical and effective critical rating",
          text: "The base critical rating comes from the weapon. The effective column multiplies it by the regulation-defined Dexterity bonus (up to +50% at 99 DEX in the current model). It is not guaranteed critical-hit damage.",
        },
        {
          label: "Poise and effective poise",
          text: "Base poise damage is displayed using the weapon's poise value times ten, truncated in the base column. The effective column includes the Strength multiplier (up to +25% at 99 STR). Actual attacks can have different poise motion values.",
        },
        {
          label: "Stamina damage versus stamina cost",
          text: "Stamina damage concerns stamina damage dealt, not the stamina spent to attack. Stam.Cost is a relative cost multiplier, shown as a percentage. Effective stamina cost includes the Dexterity reduction (up to 10% at 99 DEX); lower is better for this metric.",
        },
        {
          label: "Weight, weight rate and range",
          text: "Weight is the weapon's listed weight. Weight rate and range are separate weapon parameters where supported; range is a modifier, not a guaranteed real-world distance or reach.",
        },
        {
          label: "Guard negation and stability",
          text: "Guard negation reports the listed reduction by damage type when blocking. Stability (guard boost) concerns guarding stamina expenditure; higher stability generally reduces that cost. Neither describes your full armor defenses.",
        },
        {
          label: "Passive attribute bonuses",
          text: "The calculator uses regulation-derived level-by-level multipliers and its invested-attribute convention. These passive bonuses do not increase displayed AR. Rune interactions retain the current calculator convention; verify unusual cases in-game.",
        },
      ],
    },
    {
      id: "caps",
      title: "Scaling colours, soft caps and next-point gains",
      intro:
        "The colour system estimates diminishing returns using unrounded marginal gains for the selected scenario.",
      details: [
        {
          label: "Green — efficient",
          text: "A gain of at least 2 return units per point. Budget guidance compares legal moves. AR and casting use their actual numerical units; for status objectives, 0.5 effective buildup is one guidance unit (1 buildup is efficient).",
        },
        {
          label: "Yellow — diminishing",
          text: "A gain of at least 1 but less than 2 unrounded units per point.",
        },
        {
          label: "Orange — severe diminishing returns",
          text: "A positive return below 1 unit per point (below 0.5 effective buildup for status buildup guidance). Orange is not a hard cap.",
        },
        {
          label: "Grey — capped or no useful plan found",
          text: "A practical cap (efficiency threshold) is where no later full five-point window averages at least one additional unrounded AR (or spell scaling) per point. Positive gains are weak, not hard capped. A mathematical cap means no further unrounded gain. Under a budget, grey may mean the bounded joint search found no improving plan, not that the stat is intrinsically capped.",
        },
        {
          label: "Next-point AR columns",
          text: "Five optional columns show the estimated change in total AR from adding one point to STR, DEX, INT, FAI or ARC, other stats unchanged. A requirement newly met can cause a jump; 99 is the input limit. A fractional gain may not change the displayed whole number.",
        },
        {
          label: "Tooltips",
          text: "Scaling efficiency tooltips expose numerical gains and cap estimates. Calculator help tooltips explain interface controls and columns. They can be toggled independently of each other and the colours.",
        },
      ],
      tip: "Soft and hard caps depend on the weapon, affinity, upgrade, other stats, metric and constraints. They are calculator estimates, not universal official stat breakpoints.",
    },
    {
      id: "investment",
      title: "Starting classes, paid points and Grafted Runes",
      intro:
        "Attribute investment makes scaling guidance respect the points you can actually redistribute.",
      details: [
        {
          label: "Starting class",
          text: "Select one of the 16 Reforged classes. Their starting stats become the legal minimums. Unrestricted uses the global offensive floors (STR 8, DEX 10, INT 7, FAI 6, ARC 6) instead of a named class.",
        },
        {
          label: "Manual attribute point budget",
          text: "The total paid offensive points available above the protected floors. Spent points are the sum of current stats minus their protected minimums; remaining points are budget minus spent. The budget is not just the number of levels still unspent.",
        },
        {
          label: "Grafted Runes",
          text: "Select free +0 to +4 rune levels for each offensive stat, then enter totals that already include those bonuses. Protected minimum = class base + selected rune bonus, capped at 99. Free points are excluded from paid spending and cannot be donated to another stat.",
        },
        {
          label: "Invalid values and reset",
          text: "A stat below its protected floor or a total over the budget is not a legal optimization starting point. Correct the totals or use Reset stats to minimum, which intentionally resets all five offensive stats. Switching class or rune settings does not silently apply a new allocation.",
        },
      ],
      example:
        "Hero base INT 7 with a +4 Intelligence rune means a protected INT of 11. Entering INT 15 spends four paid points; a transfer can lower it to 11, never to 7.",
    },
    {
      id: "level",
      title: "Automatic Rune Level budgeting",
      intro:
        "All 16 named classes in the current calculator start at RL10. Rune Level determines earned levels, but not how many of those were spent on offense.",
      details: [
        {
          label: "Enable automatic mode",
          text: "Select a named class, enable the point budget, then Calculate budget from Rune Level. Enter your current or planned RL and Vigor, Mind and Endurance targets before free rune bonuses.",
        },
        {
          label: "Formula",
          text: "Earned = RL − class starting RL. Reserved = max(0, target VIG − base VIG) + max(0, target MND − base MND) + max(0, target END − base END). Offensive budget = earned − reserved, limited by remaining capacity up to 99 in the five offensive stats.",
        },
        {
          label: "Minimum targets",
          text: "VIG/MND/END inputs are minimums; a class whose base exceeds a target pays nothing for it. For an existing character enter the real paid totals, otherwise the budget may overestimate available points.",
        },
        {
          label: "Changing class or targets",
          text: "Automatic mode recalculates the budget when these values change, without changing the entered offensive totals. Impossible reservations disable budget guidance and must be corrected. Unrestricted requires manual budgeting.",
        },
      ],
      example:
        "Hero at RL150, VIG 60 / MND 15 / END 30: 140 earned − (45 + 6 + 17) reserved = 72 paid offensive points before caps. Rune bonuses are free and do not consume earned levels.",
    },
    {
      id: "joint",
      title: "Joint scaling guidance and objective priorities",
      intro:
        "With a budget enabled, scaling guidance evaluates whole-weapon outcomes from spending and redistributing paid points rather than treating attributes independently.",
      details: [
        {
          label: "Transfers",
          text: "Even when no points remain, a legal plan can move paid points from one attribute to another. Class/rune floors, the budget, requirements and the level-99 cap constrain the search.",
        },
        {
          label: "AR priority",
          text: "Efficient AR investment subtracts one AR per paid level when ranking allocations. Unused levels are available elsewhere; casting, status or passive properties may decrease.",
        },
        {
          label: "Spell scaling priority",
          text: "Maximizes the applicable casting objective. For dual casting, the sorcery and incantation percentage changes are averaged. Melee AR may decrease.",
        },
        {
          label: "Equal priority (default)",
          text: "Efficient investment gives AR and casting equal weight in numerical units. A dual-casting weapon averages the two casting values first. For a single-purpose weapon, only the applicable metric is used.",
        },
        {
          label: "Percentage reference",
          text: "Each gain is 100 × (new − reference) / max(1, |reference|). The current allocation is a fixed reference for a run. Changing it and repeating Equal optimization can change the preferred trade-off. The denominator floor avoids division by zero; a zero reference is not a conventional percentage gain.",
        },
        {
          label: "Bounded search",
          text: "The automatic colours examine a limited frontier (up to five moves and five retained paths) and favor gains per move. This is useful quick guidance, but not proof of the global optimum. The dedicated optimizer searches the full legal budget.",
        },
      ],
      example:
        "Hypothetical AR 600 → 630 is +5%; spell scaling 300 → 330 is +10%. Equal objective gain is +7.5%, not a raw gain of 60 points.",
    },
    {
      id: "optimizer",
      title: "Full attribute optimizer, locks and undo",
      intro:
        "Weapon Tools → Optimize attributes finds the best legal distribution for the selected weapon, affinity, upgrade, hand setting, budget and objective.",
      details: [
        {
          label: "Run the optimizer",
          text: "Search all weapons independently of main table filters, then explicitly select a weapon and affinity from the dropdown and use a valid budget. The selection remains available across filter changes and dialog closure, even when its requirements are not yet met. Select AR, Spell scaling, Equal, or Status buildup; unavailable objectives are disabled for that weapon. Searching a different affinity requires selecting that variant and running again.",
        },
        {
          label: "Exact locks and minimum locks",
          text: "An exact lock fixes the current stat; a minimum lock only raises its lower bound. Weapon requirements can raise the legal minimum above the class/rune floor. Conflicting locks or insufficient points produce an error, not an illegal build.",
        },
        {
          label: "How it searches",
          text: "For additive objective channels the engine uses dynamic programming, keeping the best outcomes for each point count. Nonlinear influence rules can require exhaustive engine evaluation. The search runs in a separate cancellable worker. An equal objective score prefers fewer paid points, then proximity to the current stats. Extra points with no benefit are left unused; positive unrounded gains may still be worth pursuing for exact maximization.",
        },
        {
          label: "Results",
          text: "Review protected and legal minimums, optimal stats, paid points used, current and optimal unrounded AR/casting, percentage gains, and changes in effective poise, critical rating, stamina cost and status buildup. Lower stamina cost is beneficial. Poise, critical rating and stamina cost are informational. Status buildup is an objective in Status buildup priority. Dedicated seals, staves and dual catalysts display only applicable spell scaling in optimizer results; weapon catalysts retain AR and casting metrics. This is a display choice, not a change to optimization objectives.",
        },
        {
          label: "Budget efficiency",
          text: "For AR-only with a positive baseline, current AR divided by optimal budgeted AR is the efficiency percentage. The combined objective uses its normalized reference (100 / (1 + gain/100), expressed as a percentage). It is distinct from all-stats-99 saturation. An infeasible baseline is not comparable.",
        },
        {
          label: "Build Synergy Recommendations",
          text: "Optional and off by default. After a successful optimization, enable recommendations and search for up to two compatible items per equipment group. The search always excludes selected weapon families. Search the full catalog by default regardless of main table filters. Enable the optional exclusion checkbox to search outside current table results; clearing recommendation filters disables exclusion again. Focus weapon categories and True, Strike, Slash or Pierce are optional filters for melee weapons and weapon catalysts; dedicated casting tools are unaffected. Attack types describe equipment-menu tags, not every move. The physical filter needs a database containing the new metadata. Choose General build synergy (default), Attack power focus, Damage + poise breaking, Maximum poise focus or Critical attack build. Specialized goals rank across eligible combat weapons before shortlisting, using effective poise and critical rating where relevant. Focus affinities is independent of the main table and affects melee weapons and weapon catalysts only. Dedicated casting tools retain spell-focused rankings. Clearing filters restores general focus and all affinities. Ranking is heuristic, with a limited budget-efficiency shortlist; effective poise and critical rating are equipment-stat comparisons, not actual stance-break or critical-hit damage simulations. Recommendations never change attributes automatically.",
        },
        {
          label: "Ties, apply and undo",
          text: "Up to four additional verified tied allocations with the same paid cost may appear, not every possible tie. Choose one and Apply optimized attributes only if you want to change your five stats. Undo last attribute optimization restores the previous valid allocation in the current session. Manual edits, reset or investment changes clear undo. Changing constraints invalidates old results.",
        },
      ],
      tip: "An optimum is for the selected objective within this calculator model and floating-point tolerance, not a universal best build or guarantee of combat DPS. Lock stats you need for other weapons, spells or passive benefits.",
    },
    {
      id: "multi-weapon",
      title: "Multi-weapon builds and priority tiers",
      intro:
        "Use Multi-weapon build in Weapon Tools to find one shared allocation for two to six weapon and affinity variants.",
      details: [
        {
          label: "Select weapons",
          text: "Choose specific variants from the full loaded Reforged database, independent of all main weapon table filters. Search by weapon or affinity name, add each weapon, then choose a tier from 1 to 6. Changing filters never removes a selected weapon or prevents optimization. Only genuinely missing database entries must be removed or restored. The global upgrade and hand settings apply to all weapons. Your selected weapons, tiers and locks survive closing Weapon Tools and switching tabs in the current page session. Reopen and optimize again; Clear build removes the draft. Reloading the page clears it.",
        },
        {
          label: "Equal-tier weapons",
          text: "Within one tier, AR priority maximizes combat-weapon AR first, then casting-only weapons on ties. Spell priority maximizes casting first, then AR-only weapons on ties. Equal balances AR and casting; Status balances AR and buildup, with other weapons retaining applicable objectives. Weapon catalysts use the chosen channel or average AR and casting in Equal; dedicated casting tools always use casting only. Each group maximizes the weakest percentage of fixed all-99 potential, then the geometric mean. References never change with current stats. Unavailable channels are disabled. Raw AR and spell values are not added.",
        },
        {
          label: "Strict priority tiers",
          text: "Tier 1 is highest. Optimize its primary channel group and then its secondary group, or one balanced group in Equal. Each group maximizes weakest performance, then geometric mean. Only allocations tied on all of a tier's scores may compete on the next tier. Lower priority weapons can still constrain requirements, and a weapon may lose AR as the optimizer improves the combined objective. Review every weapon's individual gain or loss.",
        },
        {
          label: "Requirements and locks",
          text: "Every weapon must satisfy its requirements within the shared class/rune floors, budget and exact or minimum locks. The worker is cancellable. Additive channels use dynamic programming; nonlinear channels may require exhaustive search.",
        },
        {
          label: "Best starting class for shared build",
          text: "Compare all 16 classes using the same selected weapons, strict tiers, locks and rune bonuses. Automatic budgets use the same Rune Level and minimum VIG/MND/END targets, but each class has its own protected floors and budget. Manual mode uses the same paid offensive budget. Scores share one fixed reference; tied classes are highlighted and no class is changed automatically.",
        },
        {
          label: "Build Synergy Recommendations",
          text: "Use the optional recommendations after finding a shared allocation, before or instead of applying it. The same separate category and physical attack-type filters and two-per-group limit apply to the entire optimized build.",
        },
        {
          label: "Results and unused points",
          text: "Review the shared stats, each weapon's current and optimal metrics, fixed potential percentages, tier balance and unused points. Dedicated casting tools show only applicable spell scaling; weapon catalysts retain both AR and casting. The same display rule applies to starting-class results and does not change scoring. Equal-score allocations prefer fewer paid points. Apply only when you accept the trade-offs; Undo restores the previous allocation.",
        },
      ],
      example:
        "Put Nagakiba and Cross-Naginata in tier 1 for a balanced percentage objective. Put one in tier 2 to prioritize the other instead.",
    },
    {
      id: "classes",
      title: "Compare starting classes and plan a new character",
      intro:
        "Compare starting classes in Optimize attributes runs a separate on-demand search for every named class and highlights the best or tied best classes.",
      details: [
        {
          label: "Manual mode",
          text: "Each class receives the same paid offensive budget, so this is not necessarily an equal-Rune-Level comparison with fixed VIG/MND/END.",
        },
        {
          label: "Rune Level mode",
          text: "Each class receives a separately derived offensive budget at the same RL and minimum Vigor, Mind and Endurance targets. This accounts for differences in starting stats and avoids treating all classes as identical.",
        },
        {
          label: "Common reference",
          text: "Classes use the same numerical level cost, selected weapon, affinity, objective, runes, hand setting and locks. Infeasible classes are identified rather than ranked as valid results.",
        },
        {
          label: "Recommendations only",
          text: "The ranking shows each class's optimal stats and objective values. All ties within numerical tolerance are highlighted. Your class and attributes are never automatically changed. Select a different class manually if you want to explore it; correct or reset the totals afterward.",
        },
      ],
      tip: "For a new build, use Rune Level mode with realistic non-offensive targets. Exact locks can exclude otherwise good classes, so clear unnecessary locks before comparing.",
    },
    {
      id: "analysis",
      title: "Weapon analysis graphs and potential metrics",
      intro:
        "Weapon Tools → Analysis provides detailed curves and contribution breakdowns for a selected weapon. Enable optional columns to compare analytical metrics across rows.",
      details: [
        {
          label: "AR curve",
          text: "Plots the result while varying one selected attribute and holding others fixed. The marker indicates your current value; the base line separates base damage from scaling. Cap markers are estimates.",
        },
        {
          label: "Next-point graph",
          text: "Plots the marginal AR change for each additional attribute level. Peaks, diminishing returns and requirement-related jumps become easier to see.",
        },
        {
          label: "Upgrade progression",
          text: "Plots AR across the weapon's upgrade path with the other scenario inputs held constant.",
        },
        {
          label: "Attribute contributions",
          text: "Breaks down how individual attributes contribute to total or selected damage channels, including residual effects from requirement or influence rules where shown.",
        },
        {
          label: "AR at 99, remaining potential, scaling saturation",
          text: "The all-five-stats-99 reference is theoretical, not constrained by the paid budget. Remaining potential is the difference from that reference. Saturation compares current AR with the all-99 reference; budget efficiency instead compares against the best budgeted objective.",
        },
        {
          label: "Efficiency ratios",
          text: "AR/Weight, Effective Poise/Weight, Physical Guard Negation/Weight, AR/Stamina Cost and Effective Poise/Stamina Cost are comparison ratios. Stamina cost uses its relative multiplier, not actual stamina points or real DPS.",
        },
      ],
    },
    {
      id: "compare",
      title: "Compare / favourites, numeric filters and CSV export",
      intro:
        "Weapon Tools groups comparison, filtering and export functions so you can shortlist equipment without losing your other settings.",
      details: [
        {
          label: "Pin and unpin",
          text: "Select a weapon/affinity and pin it. Pinned rows remain available for comparison when regular filters change, and favourites are saved locally. Unpin to remove a variant from the comparison.",
        },
        {
          label: "Compare / favourites",
          text: "Compare AR, weight, effective weapon properties, damage channels and applicable statuses side by side. Highlights use the preferred direction of a metric; lower weight and cost can be better.",
        },
        {
          label: "Numeric filters",
          text: "Set minimum AR, maximum weight, minimum effective poise, minimum effective critical rating, maximum effective stamina cost, or minimum status buildup with a chosen type or any status. Blank fields disable a filter; Clear filters removes the numeric restrictions.",
        },
        {
          label: "Export",
          text: "Choose displayed rows or all matching filtered rows before the display limit. CSV includes weapon identifiers, upgrade, damage, status, base/effective properties and next-point gains using unrounded numeric values. Open it in a spreadsheet for further analysis.",
        },
      ],
      tip: "If you cannot find a weapon in a tool selector, broaden the main filters and search. Some selectors use displayed rows or limit the number of choices.",
    },
    {
      id: "layout",
      title: "Customize weapon columns, layout and sorting",
      intro:
        "The column customization dialog lets you choose a readable layout for your own comparison goals.",
      details: [
        {
          label: "Columns tab",
          text: "Search by column name, browse categories and toggle individual columns or categories. The weapon name is mandatory. Visibility counts help identify what is currently shown.",
        },
        {
          label: "Move and freeze",
          text: "Reorder columns within their categories or reorder entire categories. Freeze chosen columns on the left; keep the weapon name visible when freezing other columns. Sticky headers remain visible when scrolling.",
        },
        {
          label: "Compact display",
          text: "Reduces row and text spacing. It changes presentation only, not calculations or requirements.",
        },
        {
          label: "Hide empty damage columns",
          text: "Hides damage/status columns with no applicable values in the matching set. Essential weapon columns remain available.",
        },
        {
          label: "Highlight best affinity values",
          text: "Marks the better affinity values within a matching weapon family, including matching off-page variants. This is different from scaling-efficiency colours and does not mean the best weapon overall.",
        },
        {
          label: "Secondary sort",
          text: "Choose an independent tie-breaker and direction. Primary sorting still determines the main ordering.",
        },
        {
          label: "Presets & sharing",
          text: "Use built-in layouts or save, load and delete named custom presets. Reset layout restores the layout defaults. Share settings generates a URL with supported calculator settings; private favourites and saved presets are not included.",
        },
      ],
    },
    {
      id: "performance",
      title: "Performance, saved settings and troubleshooting",
      intro:
        "Automatic performance features reduce processing work without changing the intended weapon statistics.",
      details: [
        {
          label: "Virtual rows",
          text: "For large lists, the table automatically renders only visible rows and a small buffer where supported. Small lists use ordinary rendering.",
        },
        {
          label: "Background calculations",
          text: "The attack worker automatically processes large uncached batches away from the main thread and discards obsolete results. Standard calculation remains available. Optimization and class comparison use their own cancellable workers.",
        },
        {
          label: "Database and caches",
          text: "The regulation decoder uses a worker with fallback; lossless packing reduces data size without rounding weapon data. Calculation, sorting and graph caches reuse work when possible. Weapon Tools and these tutorials load on demand.",
        },
        {
          label: "Saved and shared settings",
          text: "Supported inputs and layout preferences are saved in the browser where storage is available. Invalid or outdated settings are normalized. Shared links carry supported settings, not private favourites or temporary undo history.",
        },
        {
          label: "Unexpected results",
          text: "Check regulation version, weapon/affinity, upgrade, hand setting, requirements, rune inclusion, class, paid budget, priorities and active filters. Compare against an unbuffed in-game status screen. A red requirement or rounded number may explain differences.",
        },
        {
          label: "Reporting issues",
          text: "Use the GitHub link in the header. Include the weapon and affinity, mod version, upgrade, attributes, class, runes, hand setting, relevant screenshots and expected versus observed values.",
        },
      ],
    },
  ];
function P(a) {
  const i = a.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return i.length
    ? g.filter((l) => {
        const f = [
          l.title,
          l.intro,
          l.example,
          l.tip,
          ...l.details.flatMap((p) => [p.label, p.text]),
        ]
          .join(" ")
          .toLowerCase();
        return i.every((p) => f.includes(p));
      })
    : g;
}
function T({ section: a }) {
  return e.jsxs(o, {
    sx: { display: "grid", gap: 2 },
    children: [
      e.jsx(r, { component: "h3", variant: "h6", children: a.title }),
      e.jsx(r, { variant: "body1", children: a.intro }),
      e.jsx(o, {
        component: "dl",
        sx: { m: 0, display: "grid", gap: 1.5 },
        children: a.details.map((i) =>
          e.jsxs(
            o,
            {
              component: "div",
              children: [
                e.jsx(r, {
                  component: "dt",
                  variant: "subtitle2",
                  color: "primary.main",
                  children: i.label,
                }),
                e.jsx(r, {
                  component: "dd",
                  variant: "body2",
                  sx: { m: 0, mt: 0.5, lineHeight: 1.65 },
                  children: i.text,
                }),
              ],
            },
            i.label,
          ),
        ),
      }),
      a.example &&
        e.jsxs(o, {
          sx: { border: 1, borderColor: "divider", borderRadius: 1, p: 1.5 },
          children: [
            e.jsx(r, { variant: "subtitle2", children: "Example" }),
            e.jsx(r, { variant: "body2", sx: { mt: 0.5 }, children: a.example }),
          ],
        }),
      a.tip && e.jsx(C, { severity: "info", children: a.tip }),
    ],
  });
}
function U({ mode: a, onClose: i, onModeChange: l }) {
  const f = E(),
    p = z(f.breakpoints.down("sm")),
    [u, b] = w.useState(0),
    [y, R] = w.useState(""),
    [j, v] = w.useState(g[0].id),
    c = P(y),
    n = c.find((t) => t.id === j) ?? c[0],
    h = n ? c.indexOf(n) : -1,
    s = a === "simple",
    A = u === m.length - 1;
  return e.jsxs(q, {
    open: !0,
    onClose: i,
    fullWidth: !0,
    maxWidth: "md",
    fullScreen: p,
    scroll: "paper",
    "aria-labelledby": "err-tutorial-title",
    children: [
      e.jsx(I, {
        id: "err-tutorial-title",
        sx: { pb: 1 },
        children: s ? "Simple tutorial" : "Advanced tutorial",
      }),
      e.jsxs(o, {
        sx: { px: 3, pb: 2 },
        children: [
          e.jsx(r, {
            variant: "body2",
            color: "text.secondary",
            sx: { mb: 1.5 },
            children: s
              ? "A quick walkthrough to compare and optimize your first weapon."
              : "Searchable reference for calculator controls, formulas, optimization and limitations.",
          }),
          e.jsxs(o, {
            sx: { display: "flex", flexWrap: "wrap", gap: 1 },
            children: [
              e.jsx(d, {
                size: "small",
                variant: s ? "contained" : "outlined",
                "aria-pressed": s,
                onClick: () => l("simple"),
                children: "Simple tutorial",
              }),
              e.jsx(d, {
                size: "small",
                variant: s ? "outlined" : "contained",
                "aria-pressed": !s,
                onClick: () => l("advanced"),
                children: "Advanced tutorial",
              }),
            ],
          }),
        ],
      }),
      e.jsx(D, {}),
      s
        ? e.jsxs(o, {
            sx: { px: 3, pt: 2, pb: 1 },
            children: [
              e.jsxs(r, {
                variant: "caption",
                "aria-live": "polite",
                children: ["Step ", u + 1, " of ", m.length],
              }),
              e.jsx(N, {
                variant: "determinate",
                value: (100 * (u + 1)) / m.length,
                "aria-label": "Tutorial progress",
                sx: { mt: 0.75, mb: 1.5 },
              }),
              e.jsx(x, {
                select: !0,
                fullWidth: !0,
                size: "small",
                label: "Step",
                value: u,
                onChange: (t) => b(Number(t.target.value)),
                children: m.map((t, S) =>
                  e.jsxs(k, { value: S, children: [S + 1, ". ", t.title] }, t.id),
                ),
              }),
            ],
          })
        : e.jsxs(o, {
            sx: { px: 3, pt: 2, pb: 1, display: "grid", gap: 1.5 },
            children: [
              e.jsxs(o, {
                sx: { display: "flex", alignItems: "center", gap: 1 },
                children: [
                  e.jsx(x, {
                    fullWidth: !0,
                    size: "small",
                    label: "Search tutorial",
                    placeholder: "e.g. rune budget, numeric scaling, locks",
                    value: y,
                    onChange: (t) => R(t.target.value),
                  }),
                  y && e.jsx(d, { onClick: () => R(""), children: "Clear" }),
                ],
              }),
              e.jsxs(r, {
                variant: "caption",
                "aria-live": "polite",
                children: [c.length, " of ", g.length, " topics", n ? ` · Topic ${h + 1}` : ""],
              }),
              n &&
                e.jsx(x, {
                  select: !0,
                  fullWidth: !0,
                  size: "small",
                  label: "Topic",
                  value: n.id,
                  onChange: (t) => v(t.target.value),
                  children: c.map((t) =>
                    e.jsx(
                      k,
                      { value: t.id, sx: { whiteSpace: "normal" }, children: t.title },
                      t.id,
                    ),
                  ),
                }),
            ],
          }),
      e.jsx(
        L,
        {
          sx: { pt: 2 },
          children: s
            ? e.jsx(T, { section: m[u] })
            : n
            ? e.jsx(T, { section: n })
            : e.jsx(C, {
                severity: "info",
                children: "No topics match your search. Try fewer words or clear the search.",
              }),
        },
        s ? m[u].id : (n == null ? void 0 : n.id) ?? "empty",
      ),
      e.jsxs(W, {
        sx: { flexWrap: "wrap", gap: 0.5, px: 2, pb: 2 },
        children: [
          s
            ? e.jsxs(e.Fragment, {
                children: [
                  e.jsx(d, { disabled: u === 0, onClick: () => b((t) => t - 1), children: "Back" }),
                  e.jsx(d, {
                    variant: "contained",
                    onClick: () => (A ? i() : b((t) => t + 1)),
                    children: A ? "Finish" : "Next",
                  }),
                ],
              })
            : e.jsxs(e.Fragment, {
                children: [
                  e.jsx(d, {
                    disabled: h <= 0,
                    onClick: () => v(c[h - 1].id),
                    children: "Previous topic",
                  }),
                  e.jsx(d, {
                    disabled: h < 0 || h >= c.length - 1,
                    onClick: () => v(c[h + 1].id),
                    children: "Next topic",
                  }),
                ],
              }),
          e.jsx(o, { sx: { flex: 1 } }),
          e.jsx(d, { onClick: i, children: "Close" }),
        ],
      }),
    ],
  });
}
export { U as default };
