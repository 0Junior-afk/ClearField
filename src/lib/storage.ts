import { SAMPLE_CALLS, SAMPLE_RESEARCH } from "../data/presets";
import type { CallRecord, ResearchBrief, UsageStats } from "../types";

const KEYS = {
  initialized: "clearfield_initialized_v1",
  calls: "clearfield_calls_v1",
  research: "clearfield_research_v1",
  usage: "clearfield_usage_v1",
  selectedTier: "clearfield_selected_tier_v1",
  disclosureScript: "clearfield_disclosure_script_v1",
};

const DEFAULT_USAGE: UsageStats = {
  recordedSeconds: 0,
  transcriptionsRun: 0,
  aiPromptsRun: 0,
  researchBriefsRun: 0,
  totalTokens: 0,
};

export function loadInitialWorkspace(): {
  calls: CallRecord[];
  research: ResearchBrief[];
  usage: UsageStats;
  selectedTier: "solo" | "pro" | "team";
} {
  try {
    const initialized = localStorage.getItem(KEYS.initialized);
    if (!initialized) {
      localStorage.setItem(KEYS.initialized, "1");
      localStorage.setItem(KEYS.calls, JSON.stringify(SAMPLE_CALLS));
      localStorage.setItem(KEYS.research, JSON.stringify(SAMPLE_RESEARCH));
      localStorage.setItem(KEYS.usage, JSON.stringify(DEFAULT_USAGE));
      return {
        calls: SAMPLE_CALLS,
        research: SAMPLE_RESEARCH,
        usage: DEFAULT_USAGE,
        selectedTier: "solo",
      };
    }

    const rawCalls = localStorage.getItem(KEYS.calls);
    const rawResearch = localStorage.getItem(KEYS.research);
    const rawUsage = localStorage.getItem(KEYS.usage);
    const rawTier = localStorage.getItem(KEYS.selectedTier);

    return {
      calls: rawCalls ? (JSON.parse(rawCalls) as CallRecord[]) : [],
      research: rawResearch ? (JSON.parse(rawResearch) as ResearchBrief[]) : [],
      usage: rawUsage ? { ...DEFAULT_USAGE, ...(JSON.parse(rawUsage) as Partial<UsageStats>) } : DEFAULT_USAGE,
      selectedTier:
        rawTier === "pro" || rawTier === "team" || rawTier === "solo" ? rawTier : "solo",
    };
  } catch {
    return {
      calls: SAMPLE_CALLS,
      research: SAMPLE_RESEARCH,
      usage: DEFAULT_USAGE,
      selectedTier: "solo",
    };
  }
}

export function saveCalls(calls: CallRecord[]): void {
  try {
    localStorage.setItem(KEYS.calls, JSON.stringify(calls));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function saveResearch(briefs: ResearchBrief[]): void {
  try {
    localStorage.setItem(KEYS.research, JSON.stringify(briefs));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function saveUsage(usage: UsageStats): void {
  try {
    localStorage.setItem(KEYS.usage, JSON.stringify(usage));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function saveSelectedTier(tier: "solo" | "pro" | "team"): void {
  try {
    localStorage.setItem(KEYS.selectedTier, tier);
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadDisclosureScript(fallback: string): string {
  try {
    return localStorage.getItem(KEYS.disclosureScript) || fallback;
  } catch {
    return fallback;
  }
}

export function saveDisclosureScript(script: string): void {
  try {
    localStorage.setItem(KEYS.disclosureScript, script);
  } catch {
    // Ignore storage quota errors gracefully
  }
}
