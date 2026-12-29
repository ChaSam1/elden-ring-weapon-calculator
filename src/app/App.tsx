import type { OptimizerContext } from "../calculator/attributeOptimizer.ts";
import { maxSpecialUpgradeLevel, toSpecialUpgradeLevel } from "./uiUtils.ts";
import { objectiveAvailability } from "../calculator/jointInvestment.ts";
import { ControlHelpContext } from "./controlHelp.ts";
import {
  normalizeNumericFilters,
  normalizePins,
  readSetting,
  readJSON,
  writeSetting,
} from "./settingsValidation.ts";
import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  CssBaseline,
  Divider,
  Drawer,
  IconButton,
  ThemeProvider,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
  type Theme,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBackRounded";
import WeaponListSettings from "./WeaponListSettings.tsx";
import WeaponTable from "./weaponTable/WeaponTable.tsx";
import type { NumericFilters } from "./weaponTable/weaponInsights.ts";
import {
  loadSecondary,
  readStored,
  saveStored,
  type SecondarySort,
} from "./weaponTable/tablePreferences.ts";
import useWeaponTableRows from "./weaponTable/useWeaponTableRows.tsx";
import theme from "./theme.ts";
import regulationVersions from "./regulationVersions.tsx";
import useWeapons from "./useWeapons.ts";
import useAppState from "./useAppState.ts";
import AppBar from "./AppBar.tsx";
import TutorialButtons from "./tutorials/TutorialButtons.tsx";
import WeaponTypePicker from "./WeaponTypePicker.tsx";
import AffinityPicker from "./AffinityPicker.tsx";
import { BugReportContact } from "./BugReportContact.tsx";
import Footer from "./Footer.tsx";
import MiscFilterPicker from "./MiscFilterPicker.tsx";
import WeaponPicker, { makeWeaponOptionsFromWeapon } from "./WeaponPicker.tsx";
import type { Weapon } from "../calculator/weapon.ts";

const useMenuState = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery<Theme>(theme.breakpoints.down("md"));

  // Open the menu by default on large viewports. On mobile-sized viewports, the menu is an overlay
  // that partially covers the rest of the screen.
  const [menuOpenMobile, setMenuOpenMobile] = useState(false);
  const [menuOpen, setMenuOpen] = useState(true);

  /* eslint-disable no-restricted-globals */
  const onMenuOpenChanged = useCallback(
    (open: boolean) => {
      if (isMobile) {
        if (open) {
          history.replaceState(null, "");
          history.pushState(null, "");
          setMenuOpenMobile(true);
        } else {
          history.back();
          setMenuOpenMobile(false);
        }
      } else {
        setMenuOpen(open);
      }
    },
    [isMobile],
  );

  useEffect(() => {
    if (menuOpenMobile) {
      if (!isMobile) {
        history.back();
        setMenuOpenMobile(false);
      }

      const onPopState = (evt: PopStateEvent) => {
        setMenuOpenMobile(false);
        evt.stopPropagation();
      };

      window.addEventListener("popstate", onPopState, false);
      return () => window.removeEventListener("popstate", onPopState, false);
    }
  }, [isMobile, menuOpenMobile]);
  /* eslint-enable no-restricted-globals */

  return {
    isMobile,
    menuOpen,
    menuOpenMobile,
    onMenuOpenChanged,
  };
};

function RegulationVersionAlert({ children }: { children: ReactNode }) {
  const [dismissed, setDismissed] = useState(false);

  if (!children || dismissed) {
    return null;
  }

  return (
    <Alert icon={false} severity="info" onClose={() => setDismissed(true)}>
      {children}
    </Alert>
  );
}

export default function App() {
  const {
    regulationVersionName,
    affinityIds,
    weaponTypes,
    attributes,
    attributeInvestment,
    includeDLC,
    includeArcaneBonus,
    effectiveOnly,
    splitDamage,
    showBaseDamage,
    twoHanding,
    upgradeLevel,
    groupWeaponTypes,
    numericalScaling,
    showScalingAsPercent,
    sortBy,
    reverse,
    selectedWeapons,
    setAffinityIds,
    setWeaponTypes,
    setAttribute,
    applyOptimizedAttributes,
    undoOptimization,
    canUndoOptimization,
    setAttributeInvestment,
    resetOffensiveAttributes,
    setIncludeDLC,
    setIncludeArcaneBonus,
    setEffectiveOnly,
    setSplitDamage,
    setShowBaseDamage,
    setShowScalingAsPercent,
    setTwoHanding,
    setUpgradeLevel,
    setGroupWeaponTypes,
    setNumericalScaling,
    setSortBy,
    setReverse,
    setSelectedWeapons,
  } = useAppState();
  const [showScalingEfficiency, setShowScalingEfficiency] = useState(() => {
    try {
      return readSetting("err-scaling-efficiency-v1") !== "false";
    } catch {
      return true;
    }
  });
  useEffect(() => {
    try {
      writeSetting("err-scaling-efficiency-v1", String(showScalingEfficiency));
    } catch {
      /* optional storage */
    }
  }, [showScalingEfficiency]);
  const [showScalingTooltips, setShowScalingTooltips] = useState(() => {
    try {
      const stored = readSetting("err-scaling-efficiency-tooltips-v1");
      return (stored ?? readSetting("err-scaling-efficiency-v1")) !== "false";
    } catch {
      return true;
    }
  });
  useEffect(() => {
    try {
      writeSetting("err-scaling-efficiency-tooltips-v1", String(showScalingTooltips));
    } catch {
      /* optional storage */
    }
  }, [showScalingTooltips]);

  const { isMobile, menuOpen, menuOpenMobile, onMenuOpenChanged } = useMenuState();

  // TODO pagination if there are >200 results
  const offset = 0;
  const limit = 200;
  const { weapons, loading, error } = useWeapons(regulationVersionName);

  const regulationVersion = regulationVersions[regulationVersionName];

  const [showControlHelp, setShowControlHelp] = useState(
    () => readStored<boolean>("err-control-help-v1", false) === true,
  );
  useEffect(() => saveStored("err-control-help-v1", showControlHelp), [showControlHelp]);
  const [backgroundCalculations, setBackgroundCalculations] = useState(
    () => readStored<boolean>("err-background-calculations-v1", false) === true,
  );
  useEffect(
    () => saveStored("err-background-calculations-v1", backgroundCalculations),
    [backgroundCalculations],
  );
  const [numericFilters, setNumericFilters] = useState<NumericFilters>(() =>
    normalizeNumericFilters(readJSON("err-numeric-filters-v1")),
  );
  const [secondarySort, setSecondarySort] = useState<SecondarySort | undefined>(loadSecondary);
  useEffect(() => saveStored("err-secondary-sort-v1", secondarySort ?? null), [secondarySort]);
  useEffect(() => saveStored("err-numeric-filters-v1", numericFilters), [numericFilters]);
  const [savedPins, setSavedPins] = useState<Record<string, string[]>>(() => {
    return normalizePins(readJSON("err-pinned-weapons-v1"), Object.keys(regulationVersions));
  });
  useEffect(() => {
    try {
      writeSetting("err-pinned-weapons-v1", JSON.stringify(savedPins));
    } catch {
      /* optional */
    }
  }, [savedPins]);
  const pinnedKeys = useMemo(
    () => savedPins[regulationVersionName] ?? [],
    [savedPins, regulationVersionName],
  );
  const togglePin = useCallback(
    (id: string) => {
      setSavedPins((prev) => {
        const current = prev[regulationVersionName] ?? [];
        return {
          ...prev,
          [regulationVersionName]: current.includes(id)
            ? current.filter((x) => x !== id)
            : [...current, id],
        };
      });
    },
    [regulationVersionName],
  );
  const {
    rowGroups,
    attackPowerTypes,
    weakRateTypes,
    spellScaling,
    total,
    allFilteredRows,
    pinnedRows,
    calculating,
  } = useWeaponTableRows({
    numericFilters,
    pinnedKeys,
    secondarySort,
    backgroundCalculations,
    weapons,
    regulationVersion,
    offset,
    limit,
    sortBy,
    reverse,
    affinityIds,
    weaponTypes,
    attributes,
    attributeInvestment,
    includeDLC,
    includeArcaneBonus,
    effectiveOnly,
    twoHanding,
    upgradeLevel,
    groupWeaponTypes,
    disableWeaponTypeFilter: regulationVersion.disableWeaponTypeFilter,
    selectedWeapons,
  });

  const optimizerContext = useMemo<OptimizerContext>(
    () => ({
      // Player-facing optimizers always use the fixed efficient policy.
      investment: { ...attributeInvestment, strategy: "efficient", returns: undefined },
      scenario: {
        attributes,
        twoHanding,
        regularUpgradeLevel: upgradeLevel,
        specialUpgradeLevel: toSpecialUpgradeLevel(upgradeLevel),
        maxSpecialUpgradeLevel,
        disableTwoHandingAttackPowerBonus: regulationVersion.disableTwoHandingAttackPowerBonus,
        includeArcaneBonus,
        ineffectiveAttributePenalty: regulationVersion.ineffectiveAttributePenalty,
      },
    }),
    [
      attributeInvestment,
      attributes,
      twoHanding,
      upgradeLevel,
      regulationVersion,
      includeArcaneBonus,
    ],
  );

  const investmentObjectives = useMemo(() => {
    let ar = false,
      spell = false,
      status = false;
    for (const [weapon, result] of allFilteredRows) {
      const available = objectiveAvailability(weapon, result);
      ar ||= available.ar;
      spell ||= available.spell;
      status ||= !!available.status;
      if (ar && spell && status) break;
    }
    return { ar, spell, status };
  }, [allFilteredRows]);

  const tablePlaceholder = useMemo(
    () =>
      loading || calculating ? (
        <>
          <Typography variant="body1" align="center" sx={{ alignSelf: "end" }}>
            {loading ? "Loading weapon data" : "Calculating weapon statistics…"}
          </Typography>
          <Box display="grid" sx={{ alignSelf: "start", justifyContent: "center" }}>
            <CircularProgress />
          </Box>
        </>
      ) : (
        <Typography variant="body1" align="center" sx={{ alignSelf: "center" }}>
          No weapons match your selections
        </Typography>
      ),
    [loading, calculating],
  );

  const tableFooter = useMemo(
    () =>
      total > limit ? (
        <Typography variant="body1" align="center" sx={{ alignSelf: "center" }}>
          {total} weapons match your selections - showing the first {limit}
        </Typography>
      ) : undefined,
    [total, limit],
  );

  let mainContent: ReactNode;
  if (error) {
    mainContent = (
      <Alert severity="error" sx={{ my: 3 }}>
        Oops, something went wrong loading weapons ({error.message})
      </Alert>
    );
  } else {
    mainContent = (
      <WeaponTable
        weaponCatalog={weapons}
        optimizerContext={optimizerContext}
        onApplyOptimized={applyOptimizedAttributes}
        onUndoOptimization={undoOptimization}
        canUndoOptimization={canUndoOptimization}
        onOptimizerInvestment={setAttributeInvestment}
        budgetMode={attributeInvestment.budget !== null}
        showScalingEfficiency={showScalingEfficiency}
        showScalingTooltips={showScalingTooltips}
        regulationNotice={
          <RegulationVersionAlert key={regulationVersionName}>
            {regulationVersion.info}
          </RegulationVersionAlert>
        }
        regulationVersionName={regulationVersionName}
        rowGroups={rowGroups}
        allFilteredRows={allFilteredRows}
        pinnedRows={pinnedRows}
        pinnedKeys={pinnedKeys}
        onPin={togglePin}
        filters={numericFilters}
        onFilters={setNumericFilters}
        secondarySort={secondarySort}
        onSecondarySort={setSecondarySort}
        placeholder={tablePlaceholder}
        footer={tableFooter}
        sortBy={sortBy}
        reverse={reverse}
        splitDamage={splitDamage}
        showBaseDamage={showBaseDamage}
        splitSpellScaling={!!regulationVersion.splitSpellScaling}
        numericalScaling={numericalScaling}
        showScalingAsPercent={showScalingAsPercent}
        attackPowerTypes={attackPowerTypes}
        weakRateTypes={weakRateTypes}
        spellScaling={spellScaling}
        onSortByChanged={setSortBy}
        onReverseChanged={setReverse}
      />
    );
  }

  const showIncludeDLC = true;
  const includeDLCWeaponTypes = includeDLC;
  const showIncludeArcaneBonus = true;

  const weaponPickerOptions = useMemo(() => {
    const dedupedWeaponsByWeaponName = [
      ...weapons
        .reduce((acc, weapon) => {
          return acc.set(weapon.weaponName, weapon);
        }, new Map<string, Weapon>())
        .values(),
    ].filter((weapon) => (includeDLC ? true : !weapon.dlc));

    return makeWeaponOptionsFromWeapon(dedupedWeaponsByWeaponName);
  }, [weapons, includeDLC]);

  const drawerContent = (
    <>
      <MiscFilterPicker
        showIncludeDLC={showIncludeDLC}
        includeDLC={includeDLC}
        effectiveOnly={effectiveOnly}
        onIncludeDLCChanged={setIncludeDLC}
        onEffectiveOnlyChanged={setEffectiveOnly}
      />
      <WeaponPicker
        selectedWeapons={selectedWeapons}
        onSelectedWeaponsChanged={setSelectedWeapons}
        weaponOptions={weaponPickerOptions}
      />
      <AffinityPicker
        affinityOptions={regulationVersion.affinityOptions}
        selectedAffinityIds={affinityIds}
        onAffinityIdsChanged={setAffinityIds}
      />
      {!regulationVersion.disableWeaponTypeFilter && (
        <WeaponTypePicker
          includeDLCWeaponTypes={includeDLCWeaponTypes}
          weaponTypes={weaponTypes}
          onWeaponTypesChanged={setWeaponTypes}
        />
      )}
    </>
  );

  return (
    <ControlHelpContext.Provider value={showControlHelp}>
      <ThemeProvider theme={theme}>
        <CssBaseline />

        <AppBar
          menuOpen={isMobile ? menuOpenMobile : menuOpen}
          onMenuOpenChanged={onMenuOpenChanged}
        />
        <TutorialButtons />

        <Divider />

        <Box
          display="grid"
          sx={(theme) => ({
            px: 2,
            py: 3,
            [theme.breakpoints.up("sm")]: {
              px: 3,
            },
            [theme.breakpoints.up("md")]: {
              gridTemplateColumns: menuOpen ? `320px 1fr` : "1fr",
              alignContent: "start",
              alignItems: "start",
              gap: 2,
              px: 3,
            },
          })}
        >
          {menuOpen && (
            <Box
              display="grid"
              sx={(theme) => ({
                [theme.breakpoints.down("md")]: {
                  display: "none",
                },
                gap: 2,
              })}
            >
              {drawerContent}
            </Box>
          )}

          <Drawer
            variant="temporary"
            open={menuOpenMobile}
            onClose={() => onMenuOpenChanged(false)}
            ModalProps={{ keepMounted: true }}
            sx={{
              display: { xs: "block", md: "none" },
              "& .MuiDrawer-paper": { boxSizing: "border-box", width: "368px", maxWidth: "100vw" },
            }}
          >
            <Toolbar>
              <IconButton
                size="large"
                color="inherit"
                edge="start"
                role="checkbox"
                aria-label="Close Menu"
                title={showControlHelp ? "Close the filter sidebar." : undefined}
                sx={{ mr: 1 }}
                onClick={() => onMenuOpenChanged(false)}
              >
                <ArrowBackIcon />
              </IconButton>
            </Toolbar>

            <Divider />

            <Box display="grid" sx={{ gap: 2, p: 3 }}>
              {drawerContent}
            </Box>
          </Drawer>

          <Box display="grid" sx={{ gap: 2 }}>
            <WeaponListSettings
              showControlHelp={showControlHelp}
              onShowControlHelpChanged={setShowControlHelp}
              backgroundCalculations={backgroundCalculations}
              onBackgroundCalculationsChanged={setBackgroundCalculations}
              showScalingEfficiency={showScalingEfficiency}
              showScalingTooltips={showScalingTooltips}
              onShowScalingEfficiencyChanged={setShowScalingEfficiency}
              onShowScalingTooltipsChanged={setShowScalingTooltips}
              breakpoint={menuOpen ? "lg" : "md"}
              attributes={attributes}
              attributeInvestment={attributeInvestment}
              investmentObjectives={investmentObjectives}
              onAttributeInvestmentChanged={setAttributeInvestment}
              onResetOffensiveAttributes={resetOffensiveAttributes}
              twoHanding={twoHanding}
              upgradeLevel={upgradeLevel}
              maxUpgradeLevel={regulationVersion.maxUpgradeLevel}
              splitDamage={splitDamage}
              showBaseDamage={showBaseDamage}
              groupWeaponTypes={groupWeaponTypes}
              numericalScaling={numericalScaling}
              showScalingAsPercent={showScalingAsPercent}
              includeArcaneBonus={includeArcaneBonus}
              showIncludeArcaneBonus={showIncludeArcaneBonus}
              onAttributeChanged={setAttribute}
              onTwoHandingChanged={setTwoHanding}
              onUpgradeLevelChanged={setUpgradeLevel}
              onSplitDamageChanged={setSplitDamage}
              onShowBaseDamageChanged={setShowBaseDamage}
              onShowScalingAsPercentChanged={setShowScalingAsPercent}
              onGroupWeaponTypesChanged={setGroupWeaponTypes}
              onNumericalScalingChanged={setNumericalScaling}
              onIncludeArcaneBonusChanged={setIncludeArcaneBonus}
            />

            {canUndoOptimization && (
              <Box>
                <Button
                  size="small"
                  onClick={undoOptimization}
                  aria-label="Undo last attribute optimization"
                >
                  Undo
                </Button>
              </Box>
            )}
            {mainContent}

            <BugReportContact />
            <Footer />
          </Box>
        </Box>
      </ThemeProvider>
    </ControlHelpContext.Provider>
  );
}
