import http from "k6/http";
import { check, sleep } from "k6";
import { randomIntBetween, randomString } from "https://jslib.k6.io/k6-utils/1.4.0/index.js";

// Test configuration
export const options = {
  stages: [
    { duration: "30s", target: 10 }, // Ramp up to 10 VUs
    { duration: "2m", target: 50 }, // Ramp up to 50 VUs
    { duration: "2m", target: 100 }, // Ramp up to 100 VUs
    { duration: "3m", target: 100 }, // Stay at 100 VUs (sustained load)
    { duration: "30s", target: 0 }, // Ramp down
  ],
  thresholds: {
    http_req_duration: ["p(95)<500", "p(99)<1000"], // 95% under 500ms, 99% under 1s
    http_req_failed: ["rate<0.1"], // Error rate < 10%
  },
};

const API_URL = __ENV.API_URL || "http://localhost:3001";
const API_KEY = __ENV.API_KEY || "test-key";
const PROJECT_ID = __ENV.PROJECT_ID || "test-project";

// Generate a realistic trace
function generateTrace() {
  const traceId = randomString(16);
  const spans = [];

  // Root span (agent orchestration)
  spans.push({
    spanId: randomString(16),
    traceId,
    name: "agent.run",
    startTime: Date.now(),
    endTime: Date.now() + randomIntBetween(100, 2000),
    kind: "internal",
    status: "success",
  });

  // LLM call
  const llmSpanId = randomString(16);
  spans.push({
    spanId: llmSpanId,
    traceId,
    parentSpanId: spans[0].spanId,
    name: "llm.anthropic.messages",
    startTime: Date.now() + 10,
    endTime: Date.now() + randomIntBetween(500, 1500),
    kind: "llm",
    status: "success",
    model: "claude-3-sonnet",
    inputTokens: randomIntBetween(100, 2000),
    outputTokens: randomIntBetween(50, 500),
    request: {
      messages: [
        {
          role: "user",
          content: "Analyze this data: " + randomString(500),
        },
      ],
    },
    response: {
      content: "Analysis result: " + randomString(200),
    },
  });

  // Tool call
  spans.push({
    spanId: randomString(16),
    traceId,
    parentSpanId: spans[0].spanId,
    name: "tool.function_call",
    startTime: Date.now() + 1500,
    endTime: Date.now() + randomIntBetween(1600, 1900),
    kind: "tool",
    status: "success",
    toolName: "search_documents",
    input: { query: "test query" },
    output: { results: randomIntBetween(1, 10) },
  });

  // Add duplicate span for D2_REDUNDANT detection
  if (Math.random() < 0.3) {
    spans.push({
      spanId: randomString(16),
      traceId,
      parentSpanId: spans[0].spanId,
      name: "tool.function_call",
      startTime: Date.now() + 1900,
      endTime: Date.now() + randomIntBetween(1950, 2000),
      kind: "tool",
      status: "success",
      toolName: "search_documents",
      input: { query: "test query" }, // Same query
      output: { results: randomIntBetween(1, 10) },
    });
  }

  return {
    projectId: PROJECT_ID,
    spans,
    outcome: Math.random() < 0.9 ? "success" : "failure",
  };
}

export default function ingestLoadTest() {
  const trace = generateTrace();

  const payload = JSON.stringify(trace);

  const params = {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${API_KEY}`,
    },
  };

  const res = http.post(`${API_URL}/v1/ingest/spans`, payload, params);

  check(res, {
    "status is 202": (r) => r.status === 202,
    "has jobId": (r) => r.json("jobId") !== null,
    "response time < 500ms": (r) => r.timings.duration < 500,
  });

  sleep(1);
}
