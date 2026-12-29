import { readSetting, stringList } from "../settingsValidation.ts";
import { metricDefinitions } from "./weaponInsights.ts";

export const columnStorageKey = "err-calculator-hidden-columns-v3";
const legacyColumnStorageKey = "err-calculator-hidden-columns-v1";
const insightHiddenColumns = metricDefinitions.map(([key]) => "insightMetrics:" + key);
export const defaultHiddenColumns = [
  ...["str", "dex", "int", "fai", "arc"].map(
    (attribute) => "nextPointAR:" + attribute + "NextPointAR",
  ),
  ...insightHiddenColumns,
];

export function loadHiddenColumns(): string[] {
  try {
    const current = readSetting(columnStorageKey);
    const previous = readSetting("err-calculator-hidden-columns-v2");
    const saved = JSON.parse(current ?? previous ?? readSetting(legacyColumnStorageKey) ?? "[]");
    const valid = stringList(saved);
    if (!valid) return [...defaultHiddenColumns];
    return current === null
      ? [
          ...new Set([
            ...valid,
            ...(previous === null ? defaultHiddenColumns : insightHiddenColumns),
          ]),
        ]
      : valid;
  } catch {
    return [...defaultHiddenColumns];
  }
}
