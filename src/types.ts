export type AppTab = "record" | "library" | "research" | "pricing";

export type PromptPresetId =
  | "summary"
  | "followup_email"
  | "objections"
  | "bant_check"
  | "custom";

export interface PromptPreset {
  id: Exclude<PromptPresetId, "custom">;
  label: string;
  shortDesc: string;
  promptPreview: string;
}

export interface TokenUsage {
  promptTokenCount?: number;
  candidatesTokenCount?: number;
  totalTokenCount?: number;
}

export interface PromptRun {
  id: string;
  promptId: PromptPresetId;
  label: string;
  promptUsed: string;
  output: string;
  model: string;
  createdAt: string;
  usage: TokenUsage | null;
}

export interface CallRecord {
  id: string;
  title: string;
  accountName: string;
  contactName: string;
  createdAt: string;
  durationSec: number;
  hasAudioBlob: boolean;
  audioMimeType?: string;
  consentConfirmed: boolean;
  consentScriptRead: boolean;
  disclosureTimestamp?: string;
  linkedResearchId?: string;
  transcript: string;
  notes: string;
  promptRuns: PromptRun[];
  isExample?: boolean;
}

export interface GroundingSource {
  title: string;
  url: string;
}

export interface ResearchBrief {
  id: string;
  company: string;
  website?: string;
  prospectRole?: string;
  focusTopic?: string;
  createdAt: string;
  brief: string;
  sources: GroundingSource[];
  model: string;
  usage: TokenUsage | null;
  isExample?: boolean;
}

export type BillingCycle = "monthly" | "annual";

export interface PricingTier {
  id: "solo" | "pro" | "team";
  name: string;
  audience: string;
  monthlyPrice: number;
  annualMonthlyPrice: number;
  unitLabel: string;
  highlight?: boolean;
  limits: {
    recordingHours: string;
    aiPrompts: string;
    researchBriefs: string;
    retention: string;
    exportAccess: string;
  };
  summary: string;
}

export interface UsageStats {
  recordedSeconds: number;
  transcriptionsRun: number;
  aiPromptsRun: number;
  researchBriefsRun: number;
  totalTokens: number;
}
