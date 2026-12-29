import { useEffect, useState } from "react";
import type { Weapon } from "../calculator/weapon.ts";
import { decodeRegulationData } from "../regulationData.ts";
import { parseRegulationData } from "../regulationPacking.ts";
import regulationVersions, { type RegulationVersionName } from "./regulationVersions.tsx";
import type { DecodeRequest, DecodeResponse } from "./regulationDecodeTypes.ts";
import { measureWork, recordWork } from "./performanceMetrics.ts";

const CACHE_LIMIT = 2;
const cache = new Map<RegulationVersionName, Promise<Weapon[]>>();
const emptyWeapons: Weapon[] = [];

function decodeInWorker(request: DecodeRequest): Promise<Weapon[]> {
  return new Promise((resolve, reject) => {
    // Vite emits a separate worker bundle; URLs remain correct on GitHub Pages.
    const worker = new Worker(new URL("./regulationDecode.worker.ts", import.meta.url), {
      type: "module",
    });
    const finish = () => {
      clearTimeout(timeout);
      worker.terminate();
    };
    const timeout = window.setTimeout(() => {
      finish();
      reject(new Error("Regulation worker timed out"));
    }, 30000);
    worker.onmessage = (event: MessageEvent<DecodeResponse>) => {
      finish();
      if (event.data.ok) {
        recordWork("worker regulation decode", event.data.decodeMs);
        resolve(event.data.weapons);
      } else reject(new Error(event.data.message));
    };
    worker.onerror = (event) => {
      finish();
      reject(new Error(event.message || "Regulation worker failed"));
    };
    worker.onmessageerror = () => {
      finish();
      reject(new Error("Regulation worker message failed"));
    };
    try {
      worker.postMessage(request);
    } catch (error) {
      finish();
      reject(error);
    }
  });
}

async function loadWeapons(name: RegulationVersionName): Promise<Weapon[]> {
  const regulation = regulationVersions[name];
  const response = await regulation.fetch();
  if (!response.ok) throw new Error(`Regulation request failed (${response.status})`);
  const json = await response.text();
  const options = {
    statusAdditionalCalcCorrectGraphId: regulation.statusAdditionalCalcCorrectGraphId,
  };
  if (typeof Worker !== "undefined") {
    try {
      return await decodeInWorker({ json, options });
    } catch (error) {
      console.warn("Regulation worker unavailable; decoding on main thread.", error);
    }
  }
  return measureWork("main-thread regulation decode", () =>
    decodeRegulationData(parseRegulationData(json), options),
  );
}

function getWeapons(name: RegulationVersionName): Promise<Weapon[]> {
  const existing = cache.get(name);
  if (existing) {
    cache.delete(name);
    cache.set(name, existing);
    return existing;
  }
  const pending = loadWeapons(name);
  cache.set(name, pending);
  while (cache.size > CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) break;
    cache.delete(oldest);
  }
  // A failed request is never permanently cached; the next visit can retry.
  void pending.catch(() => {
    if (cache.get(name) === pending) cache.delete(name);
  });
  return pending;
}

type LoadState = {
  name: RegulationVersionName;
  weapons: Weapon[];
  loading: boolean;
  error?: Error;
};
function pendingState(name: RegulationVersionName): LoadState {
  return { name, weapons: emptyWeapons, loading: true };
}

export default function useWeapons(regulationVersionName: RegulationVersionName) {
  const [state, setState] = useState<LoadState>(() => pendingState(regulationVersionName));
  useEffect(() => {
    let active = true;
    setState(pendingState(regulationVersionName));
    getWeapons(regulationVersionName)
      .then((weapons) => {
        if (active) setState({ name: regulationVersionName, weapons, loading: false });
      })
      .catch((error) => {
        if (active)
          setState({
            name: regulationVersionName,
            weapons: emptyWeapons,
            loading: false,
            error: error instanceof Error ? error : new Error(String(error)),
          });
      });
    return () => {
      active = false;
    };
  }, [regulationVersionName]);
  // Never expose the old dataset under the new regulation's calculation rules,
  // including the render before the effect is run.
  return state.name === regulationVersionName ? state : pendingState(regulationVersionName);
}
