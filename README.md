# ELDEN RING Reforged Weapon Calculator

[**Open the calculator**](https://chasam1.github.io/elden-ring-weapon-calculator/)

A weapon comparison, attribute optimization and equipment discovery tool dedicated to ELDEN RING Reforged.
Supported regulation: **v2.3.11.5**. This fork focuses on weapon statistics,
shared offensive attribute allocation and equipment compatibility rather than
full character build planning. Vanilla, The Convergence and Clever's regulations
are not supported by this fork.

## Project history and credits

- **Tom Clark** — creator of the original Elden Ring Weapon Attack Calculator.
  [Original repository](https://github.com/ThomasJClark/elden-ring-weapon-calculator) · [Original calculator](https://eldenring.tclark.io/)
- **ManDude** — upstream fork of Tom Clark's project and the direct codebase
  from which this project was forked.
  [Upstream repository](https://github.com/ManDude/elden-ring-weapon-calculator) · [Upstream calculator](https://mandude.github.io/elden-ring-weapon-calculator/)
- **ChaSam1** — maintainer of this Reforged-exclusive fork, based on ManDude's
  work. [Current repository](https://github.com/ChaSam1/elden-ring-weapon-calculator)

The original authorship and copyright notices remain intact. The changes in
this fork are documented in [CHANGELOG.txt](CHANGELOG.txt), relative to
ManDude's calculator rather than the Reforged mod itself.

## Features

### Weapon comparison and analysis

- Compare attack rating (AR), spell scaling, status buildup, requirements,
  guard negation and other weapon statistics across upgrades and affinities.
- Reforged-specific scaling rules and separate effective poise, critical
  and stamina-cost statistics based on invested attributes.
- Scaling efficiency colours, estimated caps and marginal AR/spell-scaling
  gains, including guidance for transferring paid attribute points.
- Weapon analysis graphs, pinned comparisons, favourites, numeric filters
  and CSV export.
- Customizable columns, layouts, presets, sorting, frozen columns and
  shareable settings.
- Optional virtualized rows and background calculations, compact database
  encoding and cached calculations.

### Attribute optimization and starting classes

- Optimize a single weapon or a shared build of two to six exact weapon and
  affinity variants with one offensive attribute distribution.
- Assign weapon priority tiers: equal-tier weapons maximize the weakest
  percentage of fixed all-99 objective potential, then the geometric mean.
  Applying a result does not change those references. Higher tiers are
  optimized first; lower tiers break ties only.
- Choose AR, spell scaling or Equal priority according to available channels.
  In shared builds, AR and Spell prioritize the requested channel group
  within each weapon tier; other weapons are tie-breakers within that tier.
  Equal balances all weapons together. Dedicated casting tools use casting
  only; weapon catalysts use the requested channel or both in Equal.
  Status priority maximizes buildup without a minimum gain per level. Multiple
  statuses use their mean normalized buildup at a fixed all-99 reference. AR and
  casting retain one unit per paid level; AR + status counts 0.1 buildup as one
  return unit and combines it with AR against one level cost. Unused levels can
  be assigned elsewhere.
  Compare all 16 starting classes without automatically switching classes.
- Use a manual offensive budget or derive it from Rune Level and minimum
  Vigor, Mind and Endurance targets. Respect Grafted Rune bonuses, weapon
  requirements, exact/minimum locks and the attribute limit of 99.
- Maximize the chosen objective and prefer fewer paid points among equally
  optimal allocations, leaving points unused when they cannot improve it.
- Search the complete weapon catalog in both optimizer tabs regardless of
  main table filters, including weapons with unmet requirements. The single
  weapon selection and shared build selections, tiers and shared locks survive
  tab changes and dialog closure during the session; page reload clears them.
- Review per-weapon outcomes, apply the recommended allocation explicitly
  and undo an applied optimization. Dedicated casting tools display only
  spell scaling in optimizer results; weapon catalysts retain AR and casting.

### Build Synergy Recommendations

- Optional post-optimization equipment discovery, off by default, for both
  single-weapon and shared builds.
- Find up to two distinct weapon families per group: melee weapons, weapon
  catalysts, glintstone staves, sacred seals and dual catalysts.
- Filter melee weapons and weapon catalysts by weapon category and physical
  attack type (True, Strike, Slash or Pierce). These are equipment-menu
  classifications, not a breakdown of every attack animation.
- Screen compatible equipment using optimized stats without applying them.
  Exclude selected weapon families; optionally exclude variants in the main
  table results. Search the full catalog by default regardless of main table
  filters. Table exclusion is opt-in and resets to off when recommendation
  filters are cleared.
- Choose General build synergy (default), Attack power focus, Damage + poise
  breaking, Maximum poise focus or Critical attack build. Specialized goals
  consider AR, effective poise and critical rating across eligible combat
  equipment before shortlisting, rather than relying on AR alone.
- Optionally focus affinities, independent of main table filters. Combat
  goals and the affinity filter affect melee weapons and weapon catalysts;
  dedicated casting tools retain their spell-focused rankings.
- Rank general synergy by scaling utilization, category-relative performance
  and budget efficiency where evaluated. Specialized goals use weighted
  compatibility and combat metrics, and may compare two affinity variants
  per shortlisted family. Show effective poise/critical rating and, where
  applicable, trade-offs against the highest-AR eligible alternate affinity.
- Pin suggestions for comparison. Searches run on demand in a cancellable
  background worker. Rankings are heuristic and do not model attack-specific
  motion values, actual stance breaks, critical-hit damage or combat DPS.

### Help and tutorials

- Simple and searchable advanced tutorials explain inputs, calculations,
  optimization, class selection, recommendations and limitations.
- Optional control help and a Report a problem button are available in the app.

## Using the calculator

Enter your attributes and upgrade level, then filter by weapon type, weapon,
or affinity. Click column headers to sort the results. Use Customize Columns
to adjust the table and Weapon Tools for more detailed analysis.

For optimization, enable the offensive point budget and choose a starting
class. Enter in-game offensive totals including active Grafted Rune bonuses;
enter Vigor, Mind and Endurance targets without free rune bonuses when using
a Rune Level budget. In Weapon Tools, choose Optimize attributes or
Multi-weapon build, select weapons and priorities, and run the optimizer.
Review the results before applying attributes. Use the starting-class
comparison to evaluate other origins, and optionally enable Build Synergy
Recommendations after a successful optimization.

The calculated values are not a complete combat damage simulation. Motion
values, conditional buffs, enemy defenses, and the separate Reforged two-handed
combat damage bonus are outside the scope of displayed weapon AR. Equal-tier
optimization can trade one weapon's performance for another's; lower priority
tiers cannot reduce the optimum of a higher tier. Full-budget optimization
is exact within the calculator model; table guidance and equipment discovery
are bounded or heuristic searches. See the [development guide](DEVELOPMENT.md)
for calculation conventions and limitations.

## Development and maintenance

Run locally from the project root:

```bash
yarn install
yarn start
```

Validate the application and preview the production build:

```bash
node tests/tutorial.cjs
yarn test:regression
yarn tsc --noEmit && yarn build
node scripts/err-release-audit.cjs
yarn preview
```

To update regulation data, configure a local `buildData.env` with the
WitchyBND installation folder (not the executable) and Reforged data folder,
update the registered version and output filename as needed, then run:

```bash
yarn buildData:reforged
```

Back up the existing database before regeneration. The current database
includes physical attack-type metadata for recommendation filters; older
databases without this metadata do not enable those filters. For a metadata-only
regeneration of the same regulation version, verify that other data remains
unchanged with `node scripts/err-verify-physical-metadata.cjs <backup-file>`.
The read-only `node scripts/err-unused-point-examples.cjs` diagnostic checks
representative unused-point cases against local regulation data.

See [DEVELOPMENT.md](DEVELOPMENT.md) for extraction steps, the code map,
testing guidance and deployment instructions. Keep local configuration and
backup files out of Git. Report bugs with the regulation version, weapon,
affinity, upgrade level, attributes, and the expected versus actual result.

## Additional acknowledgments

- The ELDEN RING Reforged team, including ivi, for the mod and the data
  assistance credited by the original calculator.
- [WitchyBND](https://github.com/ividyon/WitchyBND) for regulation extraction.
- [SoulsPlanner](https://soulsplanner.com/) for the earlier Dark Souls weapon
  calculator that inspired Tom Clark's project.
- The Convergence team for data used in earlier upstream versions, although
  this fork no longer supports that regulation.

## License

The calculator code retains the original MIT license. See [COPYING](COPYING)
for the existing copyright notice and full license text. ELDEN RING is a
trademark of FromSoftware. This calculator is a community project, not an
official game or mod-team product.

The main table includes independent DLC and Tarnished Packed Edition filters (both enabled by default). Weapon Tools optimizers retain the full catalogue.
