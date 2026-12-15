import type { Agent, AuditRun, PricingTier, ProofEntry, ReportedEntry } from "../types";

export const PERIOD_OPTIONS = ["Week 12", "Week 11", "Week 10", "Month: March"];

export const SAMPLE_AGENTS: Agent[] = [
  {
    id: "agent_thabo",
    name: "Thabo M.",
    team: "Voice — Telco Account",
    role: "Senior Voice Agent",
    createdAt: "2025-03-10T08:00:00.000Z",
  },
  {
    id: "agent_lerato",
    name: "Lerato K.",
    team: "Voice — Telco Account",
    role: "Voice Agent",
    createdAt: "2025-03-10T08:00:00.000Z",
  },
  {
    id: "agent_sipho",
    name: "Sipho D.",
    team: "Chat — Retail Account",
    role: "Chat Support Agent",
    createdAt: "2025-03-10T08:00:00.000Z",
  },
  {
    id: "agent_nadia",
    name: "Nadia P.",
    team: "Back Office — Claims",
    role: "Claims Processor",
    createdAt: "2025-03-10T08:00:00.000Z",
  },
];

export const SAMPLE_REPORTED: ReportedEntry[] = [
  {
    id: "rep_1",
    agentId: "agent_thabo",
    periodLabel: "Week 12",
    reportedHours: 45,
    reportedTickets: 120,
    note: "Timesheet submitted via workforce app",
    createdAt: "2025-03-21T16:00:00.000Z",
  },
  {
    id: "rep_2",
    agentId: "agent_lerato",
    periodLabel: "Week 12",
    reportedHours: 45,
    reportedTickets: 95,
    note: "Timesheet submitted via workforce app",
    createdAt: "2025-03-21T16:05:00.000Z",
  },
  {
    id: "rep_3",
    agentId: "agent_sipho",
    periodLabel: "Week 12",
    reportedHours: 42,
    reportedTickets: 210,
    note: "Chat closure count from internal dashboard",
    createdAt: "2025-03-21T16:10:00.000Z",
  },
  {
    id: "rep_4",
    agentId: "agent_nadia",
    periodLabel: "Week 12",
    reportedHours: 40,
    reportedTickets: 60,
    note: "Claims logged in workflow tool",
    createdAt: "2025-03-21T16:15:00.000Z",
  },
];

export const SAMPLE_PROOF: ProofEntry[] = [
  {
    id: "proof_1",
    agentId: "agent_thabo",
    periodLabel: "Week 12",
    verifiedHours: 33,
    verifiedTickets: 74,
    qaPassRate: 88,
    evidenceNote: "Call logs + ticket system timestamps sampled by team lead",
    createdAt: "2025-03-22T09:00:00.000Z",
  },
  {
    id: "proof_2",
    agentId: "agent_lerato",
    periodLabel: "Week 12",
    verifiedHours: 43,
    verifiedTickets: 91,
    qaPassRate: 94,
    evidenceNote: "Call logs match timesheet; 4 calls spot-listened",
    createdAt: "2025-03-22T09:10:00.000Z",
  },
  {
    id: "proof_3",
    agentId: "agent_sipho",
    periodLabel: "Week 12",
    verifiedHours: 40,
    verifiedTickets: 205,
    qaPassRate: 91,
    evidenceNote: "Chat transcripts export reconciled against dashboard",
    createdAt: "2025-03-22T09:20:00.000Z",
  },
];

export const SAMPLE_AUDITS: AuditRun[] = [
  {
    id: "audit_sample",
    agentName: "Thabo M.",
    periodLabel: "Week 12",
    rawLog:
      "Mon: 9h logged, 31 tickets closed. Tue: 9h logged, 28 tickets. Wed: 9h logged, ticket queue shows 6h active. Thu: 9h logged, 25 tickets, 3 duplicate closures of #8841. Fri: 9h logged, half-day approved leave not deducted.",
    output:
      "### Proof-of-Work Score\n**62%** of logged time is backed by verifiable activity.\n\n### What is hidden\n- **12 unverified hours**: Wednesday logs 9h but ticket activity covers only 6h; Friday leave was logged as worked.\n- **3 duplicate closures**: ticket #8841 closed three times, inflating the count by 2.\n- **Verified output**: 74 of 120 reported tickets have independent timestamps.\n\n### Recommended verification\n1. Pull the workforce app's session log for Wednesday and Friday.\n2. Reconcile the leave request against the Friday timesheet.\n3. De-duplicate ticket #8841 before client reporting.",
    model: "example",
    createdAt: "2025-03-23T10:00:00.000Z",
    usage: null,
    isExample: true,
  },
];

export const PRICING_TIERS: PricingTier[] = [
  {
    id: "squad",
    name: "Squad",
    audience: "For one team lead making one squad's work visible",
    monthlyPrice: 0,
    annualMonthlyPrice: 0,
    unitLabel: "Free forever",
    summary: "Reveal the gap for a single squad. No card, no setup call.",
    limits: {
      agents: "Up to 5 agents",
      proofChecks: "20 proof checks / month",
      aiAudits: "10 AI log audits / month",
      retention: "On-device storage",
      exportAccess: "CSV export",
    },
  },
  {
    id: "ops",
    name: "Ops",
    audience: "For operations managers running several GBS teams",
    monthlyPrice: 149,
    annualMonthlyPrice: 119,
    unitLabel: "per user / month",
    highlight: true,
    summary: "Multi-team reveals, unlimited proof checks, and AI audits with exportable evidence.",
    limits: {
      agents: "Up to 50 agents",
      proofChecks: "Unlimited proof checks",
      aiAudits: "100 AI log audits / month",
      retention: "On-device + 12-month archive",
      exportAccess: "CSV & JSON evidence packs",
    },
  },
  {
    id: "enterprise",
    name: "Enterprise",
    audience: "For BPO and GBS sites with client-facing SLA reporting",
    monthlyPrice: 349,
    annualMonthlyPrice: 289,
    unitLabel: "per user / month",
    summary: "Unlimited agents, site-level reveals, and client-ready proof packs.",
    limits: {
      agents: "Unlimited agents",
      proofChecks: "Unlimited proof checks",
      aiAudits: "Unlimited AI log audits",
      retention: "Configurable retention policy",
      exportAccess: "Client-ready proof packs & API",
    },
  },
];

export const PRICING_COMMITMENTS = [
  "The reveal is the product: every tier shows the reported-vs-verified gap, no feature paywall on honesty.",
  "No performance data leaves the device except the log text you explicitly send for an AI audit.",
  "Flat per-user pricing in Rand. No hidden implementation fees — that would be ironic.",
];
