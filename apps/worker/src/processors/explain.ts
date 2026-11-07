import { Anthropic } from "@anthropic-ai/sdk";
import { createRepos } from "@leanloop/db";
import type { Job } from "bullmq";

export interface ExplainJob {
  workspaceId: string;
  projectId: string;
  findingId: string;
}

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const DETECTOR_CONTEXT: Record<string, { name: string; impact: string }> = {
  D1_LOOP: {
    name: "Infinite or excessive loops",
    impact: "Agent repeatedly executing the same steps with minimal progress",
  },
  D2_REDUNDANT_TOOL_CALL: {
    name: "Redundant tool calls",
    impact: "Same tool called multiple times for identical information within a trace",
  },
  D3_UNCACHED_PREFIX: {
    name: "Uncached repeated prefixes",
    impact: "Large prompt prefixes repeated across multiple API calls without caching",
  },
  D4_OVERSIZED: {
    name: "Oversized context",
    impact: "Context window larger than necessary, increasing token cost",
  },
  D5_TRAJECTORY: {
    name: "Long exploration trajectories",
    impact: "Agent taking long paths to reach goals, exploring unnecessary branches",
  },
  D6_OVERSIZED_TOOL_RESULT: {
    name: "Tool results flooding context",
    impact: "Tool results containing unnecessary data that bloats the context",
  },
  D7_UNUSED_TOOLS: {
    name: "Unused tool definitions",
    impact: "Tool definitions provided but never used, wasting tokens",
  },
  D8_RETRY: {
    name: "Retry storms",
    impact: "Rapid retries after failures without changing strategy",
  },
};

export async function explainProcessor(job: Job<ExplainJob>) {
  const { workspaceId, projectId, findingId } = job.data;

  console.log(`[explain] Generating explanation for finding ${findingId}`);

  try {
    const repos = createRepos({ workspaceId });

    // Get the finding
    const findings = await repos.listFindings(projectId);
    // biome-ignore lint/suspicious/noExplicitAny: Type from database layer
    const finding = findings.find((f: any) => f.id === findingId);

    if (!finding) {
      throw new Error(`Finding ${findingId} not found`);
    }

    // Get detector context
    const detectorInfo = DETECTOR_CONTEXT[finding.detectorId] || {
      name: finding.detectorId,
      impact: "Cost issue detected",
    };

    // Generate explanation using Claude
    const message = await anthropic.messages.create({
      model: "claude-opus-5",
      max_tokens: 500,
      messages: [
        {
          role: "user",
          content: `You are an expert in AI agent optimization. Provide a concise, actionable explanation of the following waste issue:

**Issue:** ${detectorInfo.name}
**Impact:** ${detectorInfo.impact}
**Occurrences:** ${finding.occurrences30d}
**Estimated Monthly Savings:** $${finding.estMonthlySavingsUsd.toFixed(2)}

Provide:
1. A brief explanation of why this happens (1-2 sentences)
2. 2-3 specific actionable fixes
3. Expected savings per fix

Format as plain text with clear sections.`,
        },
      ],
    });

    const explanation =
      message.content[0].type === "text" ? message.content[0].text : "";

    // Update finding with explanation
    await repos.updateFinding(findingId, projectId, {
      explanation,
      explainedAt: new Date(),
    });

    console.log(`[explain] Generated explanation for finding ${findingId}`);

    job.updateProgress(100);
    return {
      findingId,
      explanationLength: explanation.length,
    };
  } catch (error) {
    console.error(`[explain] Error: ${error}`);
    throw error;
  }
}
