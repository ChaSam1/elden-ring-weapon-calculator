import {
  canUndoAllocation,
  makeOptimizationUndo,
  sameAllocation,
  type OptimizationUndo,
} from "../calculator/optimizerUndo.ts";
import { useEffect, useMemo, useState } from "react";
import { type Attribute, type Attributes, WeaponType } from "../calculator/calculator.ts";
import type { SortBy } from "../search/sortWeapons.ts";
import type { RegulationVersionName } from "./regulationVersions.tsx";
import { dlcWeaponTypes } from "./uiUtils.ts";
import { type WeaponOption } from "./WeaponPicker.tsx";
import {
  investmentMinimums,
  maxInvestedAttribute,
  normalizePlayerInvestment,
  validOptimizerAllocation,
  type AttributeInvestment,
} from "../calculator/attributeInvestment.ts";
import { clearSharedConfig, importSharedConfig, sanitizeAppSettings } from "./shareSettings.ts";
import { readJSON, writeSetting } from "./settingsValidation.ts";

export interface AppState {
  readonly regulationVersionName: RegulationVersionName;
  readonly attributes: Attributes;
  readonly optimizationUndo?: OptimizationUndo;
  readonly attributeInvestment: AttributeInvestment;
  readonly twoHanding: boolean;
  readonly upgradeLevel: number;
  readonly weaponTypes: readonly WeaponType[];
  readonly affinityIds: readonly number[];
  readonly includeDLC: boolean;
  readonly includeTarnished: boolean;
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
  undoOptimization(): void;
  setAttributeInvestment(value: AttributeInvestment): void;
  resetOffensiveAttributes(): void;
  setTwoHanding(twoHanding: boolean): void;
  setUpgradeLevel(upgradeLevel: number): void;
  setWeaponTypes(weaponTypes: readonly WeaponType[]): void;
  setAffinityIds(affinityIds: readonly number[]): void;
  setIncludeDLC(includeDLC: boolean): void;
  setIncludeTarnished(includeTarnished: boolean): void;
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
  attributeInvestment: normalizePlayerInvestment(undefined),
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
  includeTarnished: true,
  includeArcaneBonus: true,
  effectiveOnly: false,
  splitDamage: true,
  showBaseDamage: false,
  groupWeaponTypes: false,
  numericalScaling: true,
  showScalingAsPercent: false,
  sortBy: "totalAttack",
  reverse: false,
  selectedWeapons: [],
  ghPages: false,
};

/**
 * @returns the initial state of the app, restored from localstorage and the URL if available
 */
function getInitialAppState() {
  const stored = sanitizeAppSettings(readJSON("appState"));
  const appState = {
    ...defaultAppState,
    ...stored,
    attributes: { ...defaultAppState.attributes, ...stored.attributes },
  };
  const parts = window.location.pathname.split("/").filter(Boolean);
  appState.ghPages = parts[0] === "elden-ring-weapon-calculator";
  const shared = importSharedConfig();
  return shared
    ? {
        ...appState,
        attributeInvestment: normalizePlayerInvestment(undefined),
        ...shared,
        includeArcaneBonus: true,
        numericalScaling: true,
        showScalingAsPercent: false,
        attributes: { ...appState.attributes, ...shared.attributes },
      }
    : {
        ...appState,
        includeArcaneBonus: true,
        numericalScaling: true,
        showScalingAsPercent: false,
      };
}

function onAppStateChanged(appState: AppState) {
  const stored = { ...appState };
  delete stored.optimizationUndo;
  writeSetting("appState", JSON.stringify(stored));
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
          optimizationUndo: undefined,
          attributes: {
            ...prevAppState.attributes,
            [attribute]: Number.isFinite(value)
              ? Math.max(
                  investmentMinimums(prevAppState.attributeInvestment)[attribute],
                  Math.min(
                    maxInvestedAttribute(
                      prevAppState.attributes,
                      prevAppState.attributeInvestment,
                      attribute,
                    ),
                    Math.trunc(value),
                  ),
                )
              : prevAppState.attributes[attribute],
          },
        }));
      },
      applyOptimizedAttributes(stats) {
        setAppState((prev) =>
          validOptimizerAllocation(stats, prev.attributeInvestment) &&
          !sameAllocation(prev.attributes, stats)
            ? {
                ...prev,
                attributes: { ...stats },
                optimizationUndo: makeOptimizationUndo(prev.attributes, stats),
              }
            : prev,
        );
      },
      undoOptimization() {
        setAppState((prev) =>
          canUndoAllocation(prev.optimizationUndo, prev.attributes, prev.attributeInvestment) &&
          prev.optimizationUndo
            ? {
                ...prev,
                attributes: { ...prev.optimizationUndo.before },
                optimizationUndo: undefined,
              }
            : prev,
        );
      },
      setAttributeInvestment(value) {
        setAppState((prev) => ({
          ...prev,
          attributeInvestment: normalizePlayerInvestment(value),
          optimizationUndo: undefined,
        }));
      },
      resetOffensiveAttributes() {
        setAppState((prev) => ({
          ...prev,
          attributes: investmentMinimums(prev.attributeInvestment),
          optimizationUndo: undefined,
        }));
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
      setIncludeTarnished(includeTarnished) {
        setAppState((prevAppState) => ({ ...prevAppState, includeTarnished }));
      },
      setIncludeDLC(includeDLC) {
        setAppState((prevAppState) => ({
          ...prevAppState,
          includeDLC,
          weaponTypes: prevAppState.weaponTypes.filter(
            (weaponType) =>
              includeDLC || prevAppState.includeTarnished || !dlcWeaponTypes.includes(weaponType),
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

  return useMemo(
    () => ({
      ...appState,
      ...changeHandlers,
      canUndoOptimization: canUndoAllocation(
        appState.optimizationUndo,
        appState.attributes,
        appState.attributeInvestment,
      ),
    }),
    [appState, changeHandlers],
  );
}
