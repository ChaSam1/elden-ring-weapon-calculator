import {
  calculateCoreAttack,
  type BatchRequest,
  type BatchResponse,
} from "../../calculator/weaponBatch.ts";
import type { Weapon, WeaponAttackResult } from "../../calculator/calculator.ts";

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<BatchRequest>) => void) | null;
  postMessage(message: BatchResponse): void;
};
let weapons: readonly Weapon[] = [];
let active: number | undefined;
scope.onmessage = ({ data }) => {
  if (data.kind === "init") {
    active = undefined;
    weapons = data.weapons;
    return;
  }
  if (data.kind === "cancel") {
    if (active === data.id) active = undefined;
    return;
  }
  active = data.id;
  const { id, indices, scenario } = data;
  const results: WeaponAttackResult[] = [];
  let computeMs = 0;
  // Yield between chunks so cancellation/new requests can be processed promptly.
  function chunk() {
    if (active !== id) return;
    try {
      const start = performance.now();
      const end = Math.min(indices.length, results.length + 256);
      for (let i = results.length; i < end; i++)
        results.push(calculateCoreAttack(weapons[indices[i]], scenario));
      computeMs += performance.now() - start;
      if (results.length < indices.length) setTimeout(chunk, 0);
      else {
        active = undefined;
        scope.postMessage({ id, ok: true, results, computeMs });
      }
    } catch (error) {
      active = undefined;
      scope.postMessage({
        id,
        ok: false,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }
  chunk();
};
