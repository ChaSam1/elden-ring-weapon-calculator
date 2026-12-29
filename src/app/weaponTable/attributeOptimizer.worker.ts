import {
  optimizeAttributes,
  type OptimizerRequest,
  type OptimizerResponse,
} from "../../calculator/attributeOptimizer.ts";
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<OptimizerRequest>) => void) | null;
  postMessage(message: OptimizerResponse): void;
};
scope.onmessage = ({ data }) => {
  try {
    const result = optimizeAttributes(data, (checked) =>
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
