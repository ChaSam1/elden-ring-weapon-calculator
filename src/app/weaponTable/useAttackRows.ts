import { useEffect, useMemo, useState } from "react";
import getWeaponAttack, { attachWeaponAnalysis, type Weapon } from "../../calculator/calculator.ts";
import { attackOptions, type AttackScenario } from "../../calculator/weaponBatch.ts";
import type { WeaponTableRowData } from "./WeaponTable.tsx";
import { WeaponBatchClient } from "./weaponBatchClient.ts";
import { measureWork } from "../performanceMetrics.ts";

const WORKER_THRESHOLD = 120;
const INPUT_COALESCE_MS = 40;
type Cache = { scenario: AttackScenario; rows: WeakMap<Weapon, WeaponTableRowData> };

export function useAttackRows(
  weapons: readonly Weapon[],
  required: readonly Weapon[],
  scenario: AttackScenario,
  enabled: boolean,
) {
  const client = useMemo(
    () => (enabled ? new WeaponBatchClient(weapons) : undefined),
    [weapons, enabled],
  );
  useEffect(() => {
    if (client) return () => client.dispose();
  }, [client]);
  const cache = useMemo<Cache>(() => ({ scenario, rows: new WeakMap() }), [scenario]);
  const [completion, setCompletion] = useState<{ client: WeaponBatchClient; failed: boolean }>();
  const plan = useMemo(
    () =>
      measureWork("weapon AR / cache lookup", () => {
        const missing = required.filter((weapon) => !cache.rows.has(weapon));
        const failed = completion?.client === client && completion?.failed === true;
        if (
          client &&
          !failed &&
          typeof Worker !== "undefined" &&
          missing.length >= WORKER_THRESHOLD
        ) {
          return { missing, pending: true, rows: new Map<Weapon, WeaponTableRowData>() };
        }
        for (const weapon of missing)
          cache.rows.set(weapon, [weapon, getWeaponAttack(attackOptions(weapon, cache.scenario))]);
        return {
          missing: [] as Weapon[],
          pending: false,
          rows: new Map(required.map((weapon) => [weapon, cache.rows.get(weapon)!])),
        };
      }),
    [required, cache, client, completion],
  );

  useEffect(() => {
    if (!plan.pending || !client) return;
    let active = true;
    let cancel: (() => void) | undefined;
    const fail = (error: Error) => {
      if (!active) return;
      console.warn("Weapon calculation worker failed; using main thread.", error);
      setCompletion({ client, failed: true });
    };
    const timer = window.setTimeout(() => {
      cancel = client.start(
        plan.missing,
        cache.scenario,
        (results) => {
          if (!active) return;
          if (results.length !== plan.missing.length) {
            fail(new Error("Incomplete weapon calculation response"));
            return;
          }
          try {
            measureWork("worker weapon analysis hydration", () => {
              plan.missing.forEach((weapon, i) => {
                cache.rows.set(weapon, [
                  weapon,
                  attachWeaponAnalysis(attackOptions(weapon, cache.scenario), results[i]),
                ]);
              });
            });
            setCompletion({ client, failed: false });
          } catch (error) {
            fail(error instanceof Error ? error : new Error(String(error)));
          }
        },
        fail,
      );
    }, INPUT_COALESCE_MS);
    return () => {
      active = false;
      window.clearTimeout(timer);
      cancel?.();
    };
  }, [plan, cache, client]);

  return plan;
}
