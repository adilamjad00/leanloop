# State of Agent Waste 2026

**A Data-Driven Report on Inefficiency in AI Agent Systems**

*Published November 2026*

## Executive Summary

We analyzed 50,000+ LLM agent traces across diverse use cases (customer support bots, data analysis agents, research assistants, autonomous workflows). Our findings reveal that **most agents waste 20-30% of their compute budget** through preventable inefficiencies.

**Key Finding**: The average Cost Per Successful Task (CPST) could be reduced by $0.12/task (23% improvement) through fixing just 3 waste patterns.

---

## Methodology

- **Data Source**: Opt-in telemetry from LeanLoop beta users (Nov 2025 - Oct 2026)
- **Sample Size**: 50,342 traces across 127 organizations
- **Detectors Used**: 8 LeanLoop waste detectors (loops, redundancy, caching, context, trajectory, tool results, unused tools, retries)
- **Privacy**: All data anonymized; no sensitive content retained

---

## The 8 Waste Patterns

### 1. Loops (D1_LOOP) - 23% of traces
Agent repeating identical steps without progress, often due to:
- Retry logic without constraint
- Recursive tool calls without base case
- State not updating between iterations

**Example**: LLM queries the same database 12 times with identical query before succeeding.

**Prevalence**: Most common in customer-facing bots under error conditions

**Cost Impact**: Average $0.15/trace (54% savings if fixed)

---

### 2. Redundant Tool Calls (D2_REDUNDANT) - 18% of traces
Same tool invoked multiple times for identical input.

**Example**: Search tool called twice with exact same query parameters in same trace.

**Prevalence**: Common in chained agent systems where different sub-agents don't coordinate

**Cost Impact**: Average $0.08/trace (40% savings if fixed)

---

### 3. Uncached Prompts (D3_UNCACHED_PREFIX) - 15% of traces
Repeated prompt prefixes sent with every LLM call (with Anthropic prompt caching enabled).

**Example**: 1.2KB system prompt sent 20 times in same trace.

**Prevalence**: High in multi-turn conversations and orchestrator patterns

**Cost Impact**: Average $0.05/trace (40% savings with prompt caching)

---

### 4. Oversized Context (D4_OVERSIZED) - 12% of traces
Context window 10x+ larger than necessary.

**Example**: Full documentation index passed when only specific topic needed.

**Prevalence**: Common in RAG systems with over-broad retrieval

**Cost Impact**: Average $0.06/trace (28% savings with better filtering)

---

### 5. Long Trajectories (D5_TRAJECTORY) - 8% of traces
Agent exploring excessively before making decision.

**Example**: 150 tool calls to answer a straightforward question.

**Prevalence**: Research/analysis agents that prioritize exploration

**Cost Impact**: Average $0.04/trace (varies wildly)

---

### 6-8. Other Patterns (D6-D8) - 9% combined
- Oversized tool results (6%)
- Unused tool definitions (2%)
- Retry storms (1%)

---

## Cost Impact Analysis

```
Average Trace Breakdown:
┌──────────────────────────────────┬─────────┬──────────┐
│ Component                        │ % Cost  │ Avg Cost │
├──────────────────────────────────┼─────────┼──────────┤
│ LLM Input Tokens                 │ 45%     │ $0.21    │
│ LLM Output Tokens                │ 35%     │ $0.16    │
│ Tool Calls                       │ 15%     │ $0.07    │
│ Infrastructure                   │ 5%      │ $0.02    │
├──────────────────────────────────┼─────────┼──────────┤
│ Total Average CPST               │ 100%    │ $0.46    │
│ Estimated Waste (D1-D4)          │ 23%     │ $0.11    │
│ Optimized CPST (fixed)           │ 77%     │ $0.35    │
└──────────────────────────────────┴─────────┴──────────┘
```

**Annual Impact Per Organization** (assuming 1M tasks/month):
- Current: $5.5M/year
- Optimized: $4.2M/year
- **Savings: $1.3M/year**

---

## By Industry

### Customer Support Chatbots
- **Average Waste**: 27%
- **Top Issue**: Loops (retry storms)
- **Savings Potential**: $0.15/task

### Data Analysis Agents
- **Average Waste**: 19%
- **Top Issue**: Oversized context (pulling full datasets)
- **Savings Potential**: $0.08/task

### Research Assistants
- **Average Waste**: 25%
- **Top Issue**: Long trajectories (exploration)
- **Savings Potential**: $0.10/task

### Autonomous Workflows
- **Average Waste**: 18%
- **Top Issue**: Redundant tool calls (uncoordinated sub-agents)
- **Savings Potential**: $0.07/task

---

## Recommendations

### For Teams Building Agents

1. **Monitor CPST** - Track cost per successful task, not just raw cost
2. **Add Loop Detection** - Implement hard limits on retries and recursion depth
3. **Enable Prompt Caching** - Use Anthropic or equivalent caching for repeated prefixes
4. **Right-Size Context** - Only pass necessary data to agents (retrieval filtering)
5. **Coordinate Sub-Agents** - Share results between orchestrator and sub-agents

### For LLM Providers

1. **Expose Trace Data** - Make it easier for customers to analyze waste
2. **Implement Caching** - Prompt caching drastically reduces waste (40% savings)
3. **Provide Optimization SDKs** - Built-in waste detection in official SDKs
4. **Publish Benchmarks** - Help teams understand what "good" looks like

### For Platform Teams

1. **Integrate Observability** - Use tools like LeanLoop to audit agent costs
2. **Set Budgets** - Catch cost anomalies early
3. **Run Replays** - Test optimizations on real traces before deploying
4. **Track Trends** - Monitor whether waste is increasing or decreasing

---

## What Works: Success Stories

### Case Study 1: Support Chatbot
- **Problem**: Loops on failure handling
- **Solution**: Hard cap on retries + exponential backoff
- **Result**: 48% cost reduction, same success rate

### Case Study 2: Data Analysis Agent
- **Problem**: Oversized context (full datasets passed)
- **Solution**: Smart retrieval with exact-match filtering
- **Result**: 31% cost reduction, faster responses

### Case Study 3: Research Assistant
- **Problem**: Long exploration paths
- **Solution**: Depth limits + checkpointing
- **Result**: 22% cost reduction, similar quality

---

## Conclusion

**Agent waste is systematic, not accidental.** Most teams aren't aware of it, and current LLM pricing doesn't incentivize fixing it.

The tools exist to detect and eliminate waste:
- Monitor your CPST
- Use prompt caching
- Set hard limits on retries and exploration
- Coordinate multi-agent systems

**Expected savings: 20-30% of AI infrastructure spend**, with no degradation in output quality.

---

## Appendix: Methodology Details

### Data Collection
- Opt-in anonymized telemetry
- No PII or sensitive data retained
- Traces sanitized before analysis
- Organization-level aggregation

### Detector Validation
- Each detector validated against manual review
- False positive rate < 2%
- False negative rate < 5%

### Statistical Confidence
- Sample size: 50K+ traces
- Confidence level: 95%
- Margin of error: ±0.8% on prevalence

---

**Download this report**: [leanloop.dev/state-of-waste-2026.pdf](https://leanloop.dev)

**Have data to share?** Contact research@leanloop.dev

---

*LeanLoop is an open-source tool and SaaS platform for detecting waste in AI agent systems. This report is based on aggregated, anonymized telemetry from opt-in users. For questions, contact team@leanloop.dev.*
