import { useEffect, useMemo, useState } from "react";
import { type Attribute, type Attributes, WeaponType } from "../calculator/calculator.ts";
import type { SortBy } from "../search/sortWeapons.ts";
import type { RegulationVersionName } from "./regulationVersions.tsx";
import { dlcWeaponTypes } from "./uiUtils.ts";
import { type WeaponOption } from "./WeaponPicker.tsx";
import { investmentMinimums, maxInvestedAttribute, normalizeInvestment, validOptimizerAllocation, type AttributeInvestment } from "../calculator/attributeInvestment.ts";
import { clearSharedConfig, importSharedConfig, sanitizeAppSettings } from "./shareSettings.ts";
import { readJSON, writeSetting } from "./settingsValidation.ts";

export interface AppState {
  readonly regulationVersionName: RegulationVersionName;
  readonly attributes: Attributes;
  readonly attributeInvestment: AttributeInvestment;
  readonly twoHanding: boolean;
  readonly upgradeLevel: number;
  readonly weaponTypes: readonly WeaponType[];
  readonly affinityIds: readonly number[];
  readonly includeDLC: boolean;
  readonly includeArcaneBonus: boolean;
  readonly effectiveOnly: boolean;
  readonly splitDamage: boolean;
  readonly showBaseDamage: boolean;
  readonly groupWeaponTypes: boolean;
  readonly numericalScaling: boolean;
  readonly showScalingAsPercent: boolean;
  readonly sortBy: SortBy;
  readonly reverse: boolean;
  readonly selectedWeapons: WeaponOption[];
  readonly ghPages: boolean;
}

interface UpdateAppState extends AppState {
  setAttribute(attribute: Attribute, value: number): void;
  applyOptimizedAttributes(stats: Attributes): void;
  setAttributeInvestment(value: AttributeInvestment): void;
  resetOffensiveAttributes(): void;
  setTwoHanding(twoHanding: boolean): void;
  setUpgradeLevel(upgradeLevel: number): void;
  setWeaponTypes(weaponTypes: readonly WeaponType[]): void;
  setAffinityIds(affinityIds: readonly number[]): void;
  setIncludeDLC(includeDLC: boolean): void;
  setIncludeArcaneBonus(includeArcaneBonus: boolean): void;
  setEffectiveOnly(effectiveOnly: boolean): void;
  setSplitDamage(splitDamage: boolean): void;
  setShowBaseDamage(showBaseDamage: boolean): void;
  setShowScalingAsPercent(showScalingAsPercent: boolean): void;
  setGroupWeaponTypes(groupWeaponTypes: boolean): void;
  setNumericalScaling(numericalScaling: boolean): void;
  setSortBy(sortBy: SortBy): void;
  setReverse(reverse: boolean): void;
  setSelectedWeapons(weapons: WeaponOption[]): void;
}

const defaultAppState: AppState = {
  regulationVersionName: "reforged",
  attributeInvestment: normalizeInvestment(undefined),
  attributes: {
    str: 30,
    dex: 30,
    int: 30,
    fai: 30,
    arc: 30,
  },
  twoHanding: false,
  upgradeLevel: 25,
  weaponTypes: [WeaponType.AXE],
  affinityIds: [0, -1], // Standard and Special
  includeDLC: true,
  includeArcaneBonus: false,
  effectiveOnly: false,
  splitDamage: true,
  showBaseDamage: false,
  groupWeaponTypes: false,
  numericalScaling: false,
  showScalingAsPercent: false,
  sortBy: "totalAttack",
  reverse: false,
  selectedWeapons: [],
  ghPages: false
};

/**
 * @returns the initial state of the app, restored from localstorage and the URL if available
 */
function getInitialAppState() {
  const stored = sanitizeAppSettings(readJSON("appState"));
  const appState = { ...defaultAppState, ...stored, attributes: { ...defaultAppState.attributes, ...stored.attributes } };
  const parts = window.location.pathname.split("/").filter(Boolean);
  appState.ghPages = parts[0] === "elden-ring-weapon-calculator";
  const shared = importSharedConfig();
  return shared ? { ...appState, attributeInvestment: normalizeInvestment(undefined), ...shared, attributes: { ...appState.attributes, ...shared.attributes } } : appState;
}

function onAppStateChanged(appState: AppState) {
  writeSetting("appState", JSON.stringify(appState));
  clearSharedConfig();
}

/**
 * Manages all of the user selectable filters and display options, and saves/loads them in
 * localStorage for use on future page loads
 */
export default function useAppState() {
  const [appState, setAppState] = useState<AppState>(() => {
    return getInitialAppState();
  });

  useEffect(() => {
    onAppStateChanged(appState);
  }, [appState]);

  const changeHandlers = useMemo<Omit<UpdateAppState, keyof AppState>>(
    () => ({
      setAttribute(attribute, value) {
        setAppState((prevAppState) => ({
          ...prevAppState,
          attributes: {
  ...prevAppState.attributes,
  [attribute]: Number.isFinite(value) ? Math.max(investmentMinimums(prevAppState.attributeInvestment)[attribute], Math.min(maxInvestedAttribute(prevAppState.attributes, prevAppState.attributeInvestment, attribute), Math.trunc(value))) : prevAppState.attributes[attribute],
},
        }));
      },
      applyOptimizedAttributes(stats) {
        setAppState(prev => validOptimizerAllocation(stats, prev.attributeInvestment) ? { ...prev, attributes: {...stats} } : prev);
      },
      setAttributeInvestment(value) {
        setAppState(prev => ({ ...prev, attributeInvestment: normalizeInvestment(value) }));
      },
      resetOffensiveAttributes() {
        setAppState(prev => ({ ...prev, attributes: investmentMinimums(prev.attributeInvestment) }));
      },
      setTwoHanding(twoHanding) {
        setAppState((prevAppState) => ({ ...prevAppState, twoHanding }));
      },
      setUpgradeLevel(upgradeLevel) {
        setAppState((prevAppState) => ({ ...prevAppState, upgradeLevel }));
      },
      setWeaponTypes(weaponTypes) {
        setAppState((prevAppState) => ({ ...prevAppState, weaponTypes }));
      },
      setAffinityIds(affinityIds) {
        setAppState((prevAppState) => ({ ...prevAppState, affinityIds }));
      },
      setIncludeDLC(includeDLC) {
        setAppState((prevAppState) => ({
          ...prevAppState,
          includeDLC,
          weaponTypes: prevAppState.weaponTypes.filter(
            (weaponType) => !dlcWeaponTypes.includes(weaponType),
          ),
        }));
      },
      setIncludeArcaneBonus(includeArcaneBonus) {
        setAppState((prevAppState) => ({ ...prevAppState, includeArcaneBonus }));
      },
      setEffectiveOnly(effectiveOnly) {
        setAppState((prevAppState) => ({ ...prevAppState, effectiveOnly }));
      },
      setSplitDamage(splitDamage) {
        setAppState((prevAppState) => ({ ...prevAppState, splitDamage }));
      },
      setShowBaseDamage(showBaseDamage) {
        setAppState((prevAppState) => ({ ...prevAppState, showBaseDamage }));
      },
      setShowScalingAsPercent(showScalingAsPercent) {
        setAppState((prevAppState) => ({ ...prevAppState, showScalingAsPercent }));
      },
      setGroupWeaponTypes(groupWeaponTypes) {
        setAppState((prevAppState) => ({ ...prevAppState, groupWeaponTypes }));
      },
      setNumericalScaling(numericalScaling) {
        setAppState((prevAppState) => ({ ...prevAppState, numericalScaling }));
      },
      setSortBy(sortBy) {
        setAppState((prevAppState) => ({ ...prevAppState, sortBy }));
      },
      setReverse(reverse) {
        setAppState((prevAppState) => ({ ...prevAppState, reverse }));
      },
      setSelectedWeapons(selectedWeapons) {
        setAppState((prevAppState) => ({ ...prevAppState, selectedWeapons }));
      },
    }),
    [],
  );

  return useMemo(() => ({ ...appState, ...changeHandlers }), [appState, changeHandlers]);
}
