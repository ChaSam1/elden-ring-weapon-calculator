import type { Weapon } from "../calculator/weapon.ts";
import type { RegulationVersion } from "./regulationVersions.tsx";

export type DecodeRequest = {
  json: string;
  options: Pick<RegulationVersion, "statusAdditionalCalcCorrectGraphId">;
};
export type DecodeResponse =
  | { ok: true; weapons: Weapon[]; decodeMs: number }
  | { ok: false; message: string };
