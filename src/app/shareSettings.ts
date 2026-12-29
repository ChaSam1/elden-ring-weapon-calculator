import regulationVersions from "./regulationVersions.tsx";
import {
  normalizeReforgedAppPatch,
  normalizeLayoutSettings,
  normalizeNumericFilters,
  normalizeSecondary,
  record,
  stringList,
  readJSON,
  writeSetting,
} from "./settingsValidation.ts";

export const regulationNames = Object.keys(regulationVersions);
const affinityIds = new Set(
  Object.values(regulationVersions).flatMap((v) => [...v.affinityOptions.keys()]),
);
export const sanitizeAppSettings = (value: unknown) =>
  normalizeReforgedAppPatch(value, affinityIds);
const maxConfigLength = 100000;

// Explicit allowlist. Favourites, private presets and device-specific worker preferences are never shared.
function sharedPreferences(data: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  const hidden = stringList(data["err-calculator-hidden-columns-v3"]);
  if (hidden) result["err-calculator-hidden-columns-v3"] = hidden;
  for (const key of ["err-scaling-efficiency-v1", "err-scaling-efficiency-tooltips-v1"] as const) {
    if (typeof data[key] === "boolean") result[key] = data[key];
  }
  const layout = data["err-table-layout-v1"];
  if (record(layout)) result["err-table-layout-v1"] = normalizeLayoutSettings(layout);
  const sort = data["err-secondary-sort-v1"];
  const secondary = normalizeSecondary(sort);
  if (sort === null || secondary) result["err-secondary-sort-v1"] = secondary ?? null;
  const filters = data["err-numeric-filters-v1"];
  if (record(filters)) result["err-numeric-filters-v1"] = normalizeNumericFilters(filters);
  return result;
}
const sharedKeys = [
  "err-calculator-hidden-columns-v3",
  "err-scaling-efficiency-v1",
  "err-scaling-efficiency-tooltips-v1",
  "err-table-layout-v1",
  "err-secondary-sort-v1",
  "err-numeric-filters-v1",
];
export function createShareURL(): string {
  const values = Object.fromEntries(sharedKeys.map((key) => [key, readJSON(key)]));
  const payload = { app: sanitizeAppSettings(readJSON("appState")), ...sharedPreferences(values) };
  const url = new URL(window.location.href);
  const raw = JSON.stringify(payload);
  if (raw.length > maxConfigLength)
    throw new Error("Too many settings to share. Reduce the selected weapons and try again.");
  url.searchParams.set("config", raw);
  return url.toString();
}
export function importSharedConfig() {
  try {
    const raw = new URL(window.location.href).searchParams.get("config");
    if (!raw || raw.length > maxConfigLength) return undefined;
    const data = record(JSON.parse(raw));
    if (!data || !record(data.app)) return undefined;
    const app = sanitizeAppSettings(data.app);
    for (const [key, value] of Object.entries(sharedPreferences(data)))
      writeSetting(key, JSON.stringify(value));
    return app;
  } catch {
    return undefined;
  }
}
// Clean the URL after React has initialized all state, not inside a state initializer.
export function clearSharedConfig(): void {
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("config")) return;
    url.searchParams.delete("config");
    window.history.replaceState(window.history.state, "", url.toString());
  } catch {
    /* History may be restricted; the link remains usable. */
  }
}
