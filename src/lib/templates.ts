import type { FiveWhyItem, TemplateType } from "./types";

export interface PirTemplateDefinition {
  id: TemplateType;
  name: string;
  description: string;
  defaultCategory: string;
  executiveSummary: string;
  userImpact: string;
  detectionMethod: string;
  primaryRootCause: string;
  contributingFactors: string;
  fiveWhys: FiveWhyItem[];
  wentWell: string;
  couldBeImproved: string;
  gotLucky: string;
}

export const PIR_TEMPLATES: Record<TemplateType, PirTemplateDefinition> = {
  STANDARD: {
    id: "STANDARD",
    name: "Standard Incident PIR",
    description: "Balanced template for service degradations, API errors, and customer-facing outages.",
    defaultCategory: "Other",
    executiveSummary:
      "Summarize what broke, the user-visible impact, how long it lasted, and the immediate mitigation applied.",
    userImpact:
      "Detail affected customer segments, error rate/latency spikes, failed requests, and support ticket volume.",
    detectionMethod:
      "Specify which monitor, synthetic probe, or customer escalation first surfaced the issue.",
    primaryRootCause:
      "State the proximate technical trigger and underlying systemic failure.",
    contributingFactors:
      "- Alert thresholds or blind spots\n- Missing guardrails or circuit breakers\n- Runbook or ownership gaps",
    fiveWhys: [
      { level: 1, question: "Why did the customer-facing symptom occur?", answer: "" },
      { level: 2, question: "Why did that underlying component fail or degrade?", answer: "" },
      { level: 3, question: "Why wasn't it prevented by existing checks or limits?", answer: "" },
      { level: 4, question: "Why did our architecture or process allow that gap?", answer: "" },
      { level: 5, question: "What systemic safeguard will eliminate this class of failure?", answer: "" },
    ],
    wentWell: "- Fast incident commander handoff\n- Clear status page communication",
    couldBeImproved: "- Faster diagnostic dashboards for the affected service",
    gotLucky: "- Incident occurred outside peak traffic window",
  },
  DEPLOYMENT: {
    id: "DEPLOYMENT",
    name: "Deployment & Release Regression",
    description: "Tailored for rollouts, schema migrations, feature flag flips, and CI/CD regressions.",
    defaultCategory: "Deployment",
    executiveSummary:
      "Release/config change introduced a regression in production. Detail commit/PR, rollout percentage, and rollback duration.",
    userImpact:
      "Specify impacted endpoints, percentage of traffic affected during canary/full rollout, and customer symptoms.",
    detectionMethod:
      "Automated canary analysis / error budget burn alert / post-deploy synthetic check.",
    primaryRootCause:
      "Describe the code, migration, or configuration defect introduced by the deployment.",
    contributingFactors:
      "- Gaps in pre-production staging parity or integration tests\n- Canary soak window or automated rollback thresholds\n- Feature flag blast-radius controls",
    fiveWhys: [
      { level: 1, question: "Why did production requests fail after the deploy?", answer: "" },
      { level: 2, question: "Why did the regression pass CI and staging validation?", answer: "" },
      { level: 3, question: "Why didn't automated canary checks halt the rollout?", answer: "" },
      { level: 4, question: "Why did rollback take the observed duration?", answer: "" },
      { level: 5, question: "What release gate or progressive delivery safeguard is missing?", answer: "" },
    ],
    wentWell: "- Rollback runbook executed cleanly once identified",
    couldBeImproved: "- Automate rollback trigger on 5xx threshold breach",
    gotLucky: "- Feature flag allowed partial isolation without database restore",
  },
  INFRASTRUCTURE: {
    id: "INFRASTRUCTURE",
    name: "Infrastructure & Third-Party Failure",
    description: "For database saturation, cloud/network disruptions, DNS, or external vendor outages.",
    defaultCategory: "Database",
    executiveSummary:
      "Core infrastructure or upstream dependency degraded, cascading into dependent application services.",
    userImpact:
      "List downstream services affected by timeouts, queue backlogs, or failover delays.",
    detectionMethod:
      "Infrastructure saturation alerts (CPU, connection pool, queue depth) or vendor status feed.",
    primaryRootCause:
      "Identify the resource bottleneck, failover bug, or external provider fault.",
    contributingFactors:
      "- Missing timeout/retry jitter or bulkhead isolation\n- Single-region or shared-pool dependency\n- Capacity headroom alerts lagging behind burst load",
    fiveWhys: [
      { level: 1, question: "Why did dependent services fail or time out?", answer: "" },
      { level: 2, question: "Why did the infrastructure resource saturate or fail over slowly?", answer: "" },
      { level: 3, question: "Why didn't backpressure or circuit breaking isolate the blast radius?", answer: "" },
      { level: 4, question: "Why wasn't capacity headroom alerted before saturation?", answer: "" },
      { level: 5, question: "What architectural isolation or resilience pattern is needed?", answer: "" },
    ],
    wentWell: "- Read replicas / fallback cache absorbed partial read traffic",
    couldBeImproved: "- Enforce strict connection pool caps and adaptive timeouts",
    gotLucky: "- Queue persistence prevented permanent message loss",
  },
};
