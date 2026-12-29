import {
  compareStartingClasses,
  type OptimizerRequest,
  type ClassComparisonResponse,
} from "../../calculator/attributeOptimizer.ts";
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<OptimizerRequest>) => void) | null;
  postMessage(message: ClassComparisonResponse): void;
};
scope.onmessage = ({ data }) => {
  try {
    const rows = compareStartingClasses(data, (progress) =>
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
