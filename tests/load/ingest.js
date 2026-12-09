import http from "k6/http";
import { check } from "k6";
import { Counter } from "k6/metrics";

const batchSize = Number(__ENV.SPANS_PER_BATCH || 50);
const rate = Number(__ENV.BATCHES_PER_SECOND || 20);
const acceptedSpans = new Counter("accepted_spans");
export const options = {
  scenarios: {
    native_ingest: {
      executor: "constant-arrival-rate",
      rate,
      timeUnit: "1s",
      duration: __ENV.DURATION || "30s",
      preAllocatedVUs: 50,
      maxVUs: 50,
    },
  },
  thresholds: {
    "http_req_duration{expected_response:true}": ["p(95)<150"],
    http_req_failed: ["rate<0.01"],
    checks: ["rate>0.99"],
    dropped_iterations: ["count==0"],
  },
};

const url = __ENV.API_URL || "http://127.0.0.1:3001";
const apiKey = __ENV.API_KEY;
const projectId = __ENV.PROJECT_ID;
const runId = __ENV.RUN_ID;
if (!apiKey || !projectId || !runId || !Number.isInteger(batchSize) || batchSize < 3 || batchSize > 5000) {
  throw new Error("Set API_KEY, PROJECT_ID, RUN_ID and a batch size between 3 and 5000");
}

export default function () {
  const traceId = runId + "-" + __VU + "-" + __ITER;
  const start = Date.now();
  const spans = [{
    traceId, spanId: "root", kind: "agent", name: "Load test",
    startTime: new Date(start).toISOString(),
    endTime: new Date(start + batchSize * 10 + 10).toISOString(), status: "ok",
  }];
  for (let i = 1; i < batchSize; i++) {
    spans.push({
      traceId, spanId: "tool-" + i, parentSpanId: "root", kind: "tool", name: "load_lookup",
      startTime: new Date(start + i * 10).toISOString(),
      endTime: new Date(start + i * 10 + 8).toISOString(), status: "ok",
      toolArgsHash: "load-query", outputHash: "load-result", costUsd: 0.002,
    });
  }

  const response = http.post(url + "/v1/ingest/spans", JSON.stringify({
    sdk: { name: "k6", version: "1" }, projectId, environment: "load-test", spans,
  }), {
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + apiKey },
    responseCallback: http.expectedStatuses(202),
  });
  const accepted = check(response, {
    "batch accepted with a job ID and the expected span count": (result) =>
      result.status === 202 && !!result.json("jobId") && result.json("spanCount") === batchSize,
  });
  if (accepted) acceptedSpans.add(batchSize);
}
