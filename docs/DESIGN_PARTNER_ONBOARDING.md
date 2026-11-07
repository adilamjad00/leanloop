# Design Partner Onboarding

**Objective**: Gather feedback from 5 design partners on LeanLoop during private beta.

**Timeline**: 2 weeks per cohort (Nov 8 - Nov 22, 2026)

## Partner Selection Criteria

- [ ] Early adopter of AI / LLM tools
- [ ] Actively using agentic systems (LangChain, CrewAI, custom agents)
- [ ] Willing to share usage data and feedback
- [ ] Non-competing business
- [ ] Available for weekly 30-min sync + async feedback

## Onboarding Process

### Week 1: Setup & Training
1. **Day 1: Welcome email**
   - LeanLoop beta access (dedicated workspace)
   - Quickstart guide + video walkthrough
   - Security & privacy docs
   - Feedback form link

2. **Day 2: Integration assistance**
   - Help partner integrate SDK/OTLP
   - Verify traces flowing into dashboard
   - Confirm at least 100 traces received

3. **Day 3: First feedback session (30 min call)**
   - Showcase dashboard UI & findings
   - Answer integration questions
   - Gather initial impressions (Slack feedback thread)

### Week 2: Active Feedback
1. **Daily async feedback**
   - Partner logs issues/suggestions in Slack thread
   - Claude monitors for blockers

2. **Mid-week check-in (15 min)**
   - Discuss any issues
   - Clarify detector logic if needed

3. **End-of-week summary (30 min call)**
   - Review week's findings
   - Discuss detector accuracy
   - Gather recommendation score (1-10)

### Week 3: Consolidation
1. **Data export**
   - Partner can export all findings and traces
   - Ensure data portability works

2. **Final feedback form**
   - Quantitative (10-point scales)
   - Qualitative (open-ended)
   - NPS score

## Feedback Categories

### Detector Accuracy
- [ ] D1_LOOP: Are detected loops real?
- [ ] D2_REDUNDANT: True redundancies?
- [ ] D3_UNCACHED_PREFIX: Correct caching opportunities?
- [ ] Other detectors accuracy

### UI/UX
- [ ] Dashboard navigation intuitive?
- [ ] Findings clearly explained?
- [ ] Replay Lab understandable?
- [ ] Settings easy to use?

### Integration Experience
- [ ] SDK easy to set up?
- [ ] Traces flowing reliably?
- [ ] Latency acceptable?
- [ ] Documentation clear?

### Business Value
- [ ] Would you use LeanLoop in production?
- [ ] Are cost estimates realistic?
- [ ] Would you pay for this? ($X/month estimate)
- [ ] Who should we target next?

## Weekly Feedback Log

Create a file: `docs/feedback/partner-{number}-week-{week}.md`

Format:
```markdown
# Partner {Name} - Week {N} Feedback

**Date**: Nov {date}, 2026
**Contact**: {email}
**Traces Received**: {N}
**Findings Generated**: {N}

## What Worked Well
- ...

## Issues Encountered
- ...

## Feature Requests
- ...

## Recommendation Score
- Overall (1-10): {N}
- Detector Accuracy (1-10): {N}
- UI/UX (1-10): {N}
- Integration (1-10): {N}

## Next Steps
- ...
```

## Cohort Assignments

### Cohort 1 (Nov 8-22)
- [ ] Partner 1: {Company, Contact}
- [ ] Partner 2: {Company, Contact}

### Cohort 2 (Nov 22 - Dec 6)
- [ ] Partner 3: {Company, Contact}
- [ ] Partner 4: {Company, Contact}
- [ ] Partner 5: {Company, Contact}

## Success Metrics

### Quantitative
- [ ] 80%+ detector accuracy (per partner feedback)
- [ ] 4+ average NPS score (out of 10)
- [ ] 0 critical bugs found
- [ ] <100ms trace ingestion latency

### Qualitative
- [ ] All partners clear on CPST concept
- [ ] No confusion about privacy/security
- [ ] UI feels intuitive
- [ ] Willing to recommend to peers

## Known Issues Going In

- [ ] Documentation incomplete (being added)
- [ ] Load testing not done (TODO)
- [ ] Some detector edge cases may need tuning
- [ ] Replay Lab is MVP (limited patch strategies)

## Escalation Path

If partner encounters critical issue:
1. Slack escalation to engineering (immediate response)
2. Phone call if needed
3. Workaround or hotfix within 24h

## Post-Beta Actions

After all cohorts:
1. Consolidate feedback into priority matrix
2. Plan Phase 6 (Launch): bug fixes, polish, public docs
3. Thank partners, offer discount/free tier
4. Collect testimonials for marketing
