import {
  recommendBuild,
  type RecommendationRequest,
  type RecommendationResponse,
} from "../../calculator/buildRecommendations.ts";
const send = (message: RecommendationResponse) => self.postMessage(message);
self.onmessage = ({ data }: MessageEvent<RecommendationRequest>) => {
  try {
    send({
      kind: "result",
      result: recommendBuild(data, (message) => send({ kind: "progress", message })),
    });
  } catch (e) {
    send({ kind: "error", message: e instanceof Error ? e.message : String(e) });
  }
};
