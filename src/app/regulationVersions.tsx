import type { ReactNode } from "react";
import { Link } from "@mui/material";
import {
  reforgedAffinityOptions,
  getReforgedEnemyTypeLabel,
  type AffinityOption,
} from "./uiUtils.ts";
import { WeakRateType } from "../calculator/weakRates.ts";

export type RegulationVersionName = "reforged";

export interface RegulationVersion {
  name: string;

  info?: ReactNode;

  affinityOptions: Map<number, AffinityOption>;

  getEnemyTypeLabel: (type: WeakRateType) => string;

  /**
   * Hack: in Elden Ring Reforged there is no attack power bonus for two handing
   */
  disableTwoHandingAttackPowerBonus?: boolean;

  /**
   * The Convergence mod makes all weapons only go up to +10
   */
  maxUpgradeLevel?: number;

  /**
   * The Convergence mod has separate spell scaling for each damage type
   */
  splitSpellScaling?: boolean;

  /**
   * Elden Ring Reforged changes the penalty for not having the required attributes for a weapon
   */
  ineffectiveAttributePenalty?: number;

  /**
   * Don't filter based on weapon type. Used for mods with a small number of weapons and 0 weapons
   * in some categories.
   */
  disableWeaponTypeFilter?: boolean;

  /**
   * Additional CalcCorrectGraph to use for status buildup Arcane scaling (Reforged)
   */
  statusAdditionalCalcCorrectGraphId?: number;

  fetch(): Promise<Response>;
}

const regulationVersions: Record<RegulationVersionName, RegulationVersion> = {
  reforged: {
    name: "ELDEN RING Reforged",
    info: (
      <>
        Using regulation data from the{" "}
        <Link
          href="https://www.nexusmods.com/eldenring/mods/541"
          target="_blank"
          rel="noopener noreferer"
        >
          ELDEN RING Reforged
        </Link>{" "}
        mod v2.3.10.1
      </>
    ),
    affinityOptions: reforgedAffinityOptions,
    getEnemyTypeLabel : getReforgedEnemyTypeLabel,
    disableTwoHandingAttackPowerBonus: true,
    ineffectiveAttributePenalty: 0.5,
    statusAdditionalCalcCorrectGraphId: 1007,
    fetch: () => fetch(`./regulation-reforged-v2.3.10.1.js?${import.meta.env.VITE_DATA_FORMAT}`),
  },
};

export default regulationVersions;
