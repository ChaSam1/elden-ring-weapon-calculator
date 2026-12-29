import {
  optimizeMultiWeaponBuild,
  type MultiWeaponRequest,
  type MultiWeaponResponse,
} from "../../calculator/multiWeaponOptimizer.ts";
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<MultiWeaponRequest>) => void) | null;
  postMessage(message: MultiWeaponResponse): void;
};
scope.onmessage = ({ data }) => {
  try {
    const result = optimizeMultiWeaponBuild(data, (checked) =>
      scope.postMessage({ kind: "progress", checked }),
    );
    scope.postMessage({ kind: "result", result });
  } catch (error) {
    scope.postMessage({
      kind: "error",
      message: error instanceof Error ? error.message : String(error),
    });
  }
};
