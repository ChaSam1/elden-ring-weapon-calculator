# ELDEN RING Reforged Weapon Calculator

[**Open the calculator**](https://chasam1.github.io/elden-ring-weapon-calculator/)

A weapon comparison and optimization tool dedicated to ELDEN RING Reforged.
Supported regulation: **v2.3.10.1**. This fork focuses on weapon statistics and
analysis rather than full character build planning. Vanilla, The Convergence,
and Clever's regulations are not supported by this fork.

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

- Compare attack rating (AR), status buildup, scaling, requirements, guard
  negation, and other weapon statistics across upgrades and affinities.
- Reforged-specific scaling rules and separate effective poise, critical,
  and stamina-cost statistics based on invested attributes.
- Scaling efficiency indicators, estimated caps, and next-point AR gains.
- Weapon analysis graphs, pinned comparisons, favourites, advanced numeric
  filters, and CSV export.
- Customizable table columns, layouts, presets, sorting, frozen columns,
  and shareable settings.
- Optional virtualized rows and background calculations for large weapon
  lists, plus compact database encoding and cached calculations.

## Using the calculator

Enter your attributes and upgrade level, then filter by weapon type, weapon,
or affinity. Click column headers to sort the results. Use Customize Columns
to adjust the table and Weapon Tools for more detailed analysis.

The calculated values are not a complete combat damage simulation. Motion
values, conditional buffs, enemy defenses, and the separate Reforged two-handed
combat damage bonus are outside the scope of displayed weapon AR. See the
[development guide](DEVELOPMENT.md) for calculation conventions and limitations.

## Development and maintenance

Run locally from the project root:

```bash
yarn install
yarn start
```

Validate the application and preview the production build:

```bash
yarn test:regression
yarn tsc --noEmit && yarn build
yarn preview
```

To update regulation data, configure a local `buildData.env` with the
WitchyBND and Reforged data paths, update the registered version and output
filename as needed, then run:

```bash
yarn buildData:reforged
```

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
