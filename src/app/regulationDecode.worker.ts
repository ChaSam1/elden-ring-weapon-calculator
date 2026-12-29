import { decodeRegulationData } from "../regulationData.ts";
import { parseRegulationData } from "../regulationPacking.ts";
import type { DecodeRequest, DecodeResponse } from "./regulationDecodeTypes.ts";

// Keep DOM and WebWorker lib declarations separate; this is the worker entry only.
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<DecodeRequest>) => void) | null;
  postMessage: (message: DecodeResponse) => void;
};
scope.onmessage = ({ data }) => {
  try {
    const start = performance.now();
    const weapons = decodeRegulationData(parseRegulationData(data.json), data.options);
    scope.postMessage({ ok: true, weapons, decodeMs: performance.now() - start });
  } catch (error) {
    scope.postMessage({
      ok: false,
      message: error instanceof Error ? error.message : String(error),
    });
  }
};
