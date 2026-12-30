# ERR weapon calculator - development guide

This fork supports only ELDEN RING Reforged. It is a weapon calculator, not a character build planner. Vanilla, Convergence and Clever’s databases are no longer distributed or selectable. Preserve the original calculator's license and attribution. The Reforged data version at the time of this guide is v2.3.11.5; check the regulation registry and package scripts when updating it. Older saved configurations for other regulations retain attributes and display settings but reset affinity and weapon selections to safe Reforged defaults.

## Local workflow (Windows / Git Bash)

```bash
cd "$HOME/ERR-Calculator-Publish"
yarn install
yarn start
```

Stop the server with Ctrl+C when needed. The local URL is printed by Vite. Use `yarn test:regression` for the permanent synthetic regression suite; then `yarn tsc --noEmit && yarn build` for type checking, linting and production compilation. `yarn preview` serves the production build locally. The test suite uses the existing TypeScript dependency and does not require regulation files or a network connection. It checks selected pre-refactor outputs, worker result hydration, packed data round-trips, sorting, filtering, graph caches, layout, validation and virtualization geometry; it does not substitute for in-game verification, full compilation or browser testing.

## Code map

| Module                                                                                | Responsibility                                                               |
| ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `src/calculator/calculator.ts`                                                        | Core attack calculations, requirement penalties, lazy analysis helpers       |
| `src/calculator/scalingEfficiency.ts`                                                 | Unrounded marginal scaling profiles, cap estimates and colours               |
| `src/calculator/weaponBatch.ts`                                                       | Shared attack scenario and serializable worker request/result types          |
| `src/regulationData.ts`, `src/regulationPacking.ts`                                   | Decode legacy/compact data; share identical upgrade tables; lossless packing |
| `src/buildData.ts`                                                                    | Extract and generate regulation databases                                    |
| `src/app/useWeapons.ts`, `regulationDecode.worker.ts`                                 | Regulation loading, cache, stale-response handling and decoding worker       |
| `src/app/weaponTable/useWeaponTableRows.tsx`, `useAttackRows.ts`                      | Weapon filtering, attack-result reuse, grouping and worker scheduling        |
| `src/app/weaponTable/weaponBatchClient.ts`, `weaponAttack.worker.ts`                  | Worker lifecycle, cancellation and fallback                                  |
| `src/search/sortWeapons.ts`                                                           | Primary and secondary sorting                                                |
| `src/app/weaponTable/WeaponTable.tsx`                                                 | Table coordinator, layout state, toolbar and scrolling                       |
| `src/app/weaponTable/tableTypes.ts`, `TableRows.tsx`                                  | Shared table types and memoized data/header rows                             |
| `src/app/weaponTable/resolveTableColumns.ts`, `columnVisibility.ts`                   | Pure column layout resolution and existing visibility migration/defaults     |
| `src/app/weaponTable/ColumnPicker.tsx`, `tablePreferences.ts`                         | Column dialog, ordering, freezing and layout preferences                     |
| `src/app/weaponTable/VirtualWeaponRows.tsx`, `virtualRowGeometry.ts`                  | Measured virtual row windows                                                 |
| `src/app/weaponTable/WeaponToolsLauncher.tsx`, `WeaponInsights.tsx`                   | Lazy-loaded weapon-tools dialog and navigation                               |
| `src/app/weaponTable/WeaponAnalysis.tsx`, `WeaponComparison.tsx`, `weaponInsights.ts` | Analysis graphs, comparisons, numeric metrics, filters and CSV               |
| `src/app/settingsValidation.ts`, `shareSettings.ts`                                   | Validation, storage fallback and explicit share allowlist                    |
| `tests/regression.cjs`, `tests/fixture.cjs`                                           | Permanent synthetic regression suite and fixture                             |

## Reforged calculation conventions

- Keep base and effective weapon statistics separate. STR contributes effective poise damage; DEX contributes effective critical rating and stamina cost. These multipliers are extracted from regulation data. Do not silently substitute vanilla assumptions.
- Reforged two-handing retains the requirement adjustment but disables the vanilla two-handed attack-power scaling bonus. The separate in-combat 8% damage bonus is intentionally not represented in this AR calculator.
- Damage-type/attribute influence multipliers are part of the underlying scaling calculation. Preserve damage components and unrounded values through analysis. The displayed AR and marginal gain can differ because of truncation.
- A practical hard cap is an analytical threshold, not a guarantee of zero mathematical gain. Do not turn grey cap colours into zero damage gains.
- Stamina-based efficiency columns are relative indices, not actual damage per stamina point. Attack motion values are outside the current scope.
- Do not change formula behavior during refactoring. Add new fixed regression cases when correcting a verified in-game discrepancy. Check status buildup, spell scaling, unmet requirements, hybrid affinities and two-handed behavior separately.

## Updating the regulation database

The extraction script uses `buildData.env` (local configuration, do not commit it). `WITCHY_PATH` points to the WitchyBND installation folder. `REFORGED_PATH` points to a local data directory containing the actual active mod's `regulation.bin` and the corresponding `msg/engus/item_dlc02.msgbnd.dcx` and `menu_dlc02.msgbnd.dcx` archives. Preserve the relative paths. Set `SKIP_UNPACK=0` for new data. Paths and archives may change with future mod versions.

1. Back up the current generated data and copy the new regulation and message archives from the active mod folder (not merely its launcher profile directory).
2. Update the Reforged output filename in `package.json` (`buildData:reforged`) and matching fetch URL/version notice in `src/app/regulationVersions.tsx`.
3. Run `yarn buildData:reforged`. The generator selects compact encoding only when raw and gzip sizes improve; the current decoder supports both formats.
4. Confirm weapon counts, new/renamed weapons, scaling, guard, attribute bonuses and representative in-game AR. Run `yarn test:regression`, `yarn tsc --noEmit && yarn build`, then test the local app. Older deployments cannot read compact files: deploy the compatible app and databases together.

## Release and profiling

In a development browser console run `errPerf.start()`, perform a defined workload, then `errPerf.stop()`. Use the same attributes, filters, columns, virtualization setting and actions for before/after comparisons. React Profiler is not a measure of browser layout/paint, and development-mode results are not production timings. Verify background calculation worker measurements with its checkbox enabled and a large enough list. Test the production build with `yarn preview`, including Reforged loading and shared links in a clean browser session.

Before publishing, review `git status --short` and `git --no-pager diff --stat`. Stage only intended files (source, package changes, tests, documentation and intentionally changed generated databases); never stage `buildData.env`, node_modules or installer backup directories. Review `git --no-pager diff --cached --stat`; commit; then `git push && yarn deploy`. Confirm the public GitHub Pages calculator in a fresh browser session. Keep a local Git checkpoint before each substantial change. The installer backups are recovery aids, not the permanent test suite.
