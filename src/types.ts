export type AppTab = "reveal" | "roster" | "audit" | "pricing";

export interface Agent {
  id: string;
  name: string;
  team: string;
  role: string;
  createdAt: string;
}

export interface ReportedEntry {
  id: string;
  agentId: string;
  periodLabel: string;
  reportedHours: number;
  reportedTickets: number;
  note: string;
  createdAt: string;
}

export interface ProofEntry {
  id: string;
  agentId: string;
  periodLabel: string;
  verifiedHours: number;
  verifiedTickets: number;
  qaPassRate: number;
  evidenceNote: string;
  createdAt: string;
}

export interface AgentGap {
  agent: Agent;
  reportedHours: number;
  verifiedHours: number;
  reportedTickets: number;
  verifiedTickets: number;
  hoursGap: number;
  ticketsGap: number;
  avgQaPassRate: number;
  proofRatio: number;
  hasProof: boolean;
}

export interface TeamReveal {
  periodLabel: string;
  gaps: AgentGap[];
  totals: {
    reportedHours: number;
    verifiedHours: number;
    reportedTickets: number;
    verifiedTickets: number;
    hoursGap: number;
    ticketsGap: number;
    avgProofRatio: number;
    avgQaPassRate: number;
    verifiedAgents: number;
    agentCount: number;
  };
  biggestHidden: AgentGap | null;
}

export interface TokenUsage {
  promptTokenCount?: number;
  candidatesTokenCount?: number;
  totalTokenCount?: number;
}

export interface AuditRun {
  id: string;
  agentName: string;
  periodLabel: string;
  rawLog: string;
  output: string;
  model: string;
  createdAt: string;
  usage: TokenUsage | null;
  isExample?: boolean;
}

export type BillingCycle = "monthly" | "annual";

export interface PricingTier {
  id: "squad" | "ops" | "enterprise";
  name: string;
  audience: string;
  monthlyPrice: number;
  annualMonthlyPrice: number;
  unitLabel: string;
  highlight?: boolean;
  limits: {
    agents: string;
    proofChecks: string;
    aiAudits: string;
    retention: string;
    exportAccess: string;
  };
  summary: string;
}

export interface UsageStats {
  auditsRun: number;
  totalTokens: number;
}
