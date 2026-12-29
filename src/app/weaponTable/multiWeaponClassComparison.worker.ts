import {
  compareBuildStartingClasses,
  type MultiWeaponRequest,
  type BuildClassResponse,
} from "../../calculator/multiWeaponOptimizer.ts";
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<MultiWeaponRequest>) => void) | null;
  postMessage(message: BuildClassResponse): void;
};
scope.onmessage = ({ data }) => {
  try {
    const rows = compareBuildStartingClasses(data, (progress) =>
      scope.postMessage({ kind: "progress", progress }),
    );
    scope.postMessage({ kind: "result", rows });
  } catch (error) {
    scope.postMessage({
      kind: "error",
      message: error instanceof Error ? error.message : String(error),
    });
  }
};
