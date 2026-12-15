import { SAMPLE_AGENTS, SAMPLE_AUDITS, SAMPLE_PROOF, SAMPLE_REPORTED } from "../data/presets";
import type { Agent, AuditRun, ProofEntry, ReportedEntry, UsageStats } from "../types";

const KEYS = {
  initialized: "clearfield_gbs_initialized_v1",
  agents: "clearfield_gbs_agents_v1",
  reported: "clearfield_gbs_reported_v1",
  proof: "clearfield_gbs_proof_v1",
  audits: "clearfield_gbs_audits_v1",
  usage: "clearfield_gbs_usage_v1",
  selectedTier: "clearfield_gbs_selected_tier_v1",
};

const DEFAULT_USAGE: UsageStats = {
  auditsRun: 0,
  totalTokens: 0,
};

export interface InitialWorkspace {
  agents: Agent[];
  reported: ReportedEntry[];
  proof: ProofEntry[];
  audits: AuditRun[];
  usage: UsageStats;
  selectedTier: "squad" | "ops" | "enterprise";
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

const LEGACY_KEYS = [
  "clearfield_initialized_v1",
  "clearfield_calls_v1",
  "clearfield_research_v1",
  "clearfield_usage_v1",
  "clearfield_selected_tier_v1",
  "clearfield_disclosure_script_v1",
];

function removeLegacyKeys(): void {
  try {
    for (const key of LEGACY_KEYS) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors gracefully
  }
}

export function loadInitialWorkspace(): InitialWorkspace {
  try {
    removeLegacyKeys();
    const initialized = localStorage.getItem(KEYS.initialized);
    if (!initialized) {
      localStorage.setItem(KEYS.initialized, "1");
      writeJson(KEYS.agents, SAMPLE_AGENTS);
      writeJson(KEYS.reported, SAMPLE_REPORTED);
      writeJson(KEYS.proof, SAMPLE_PROOF);
      writeJson(KEYS.audits, SAMPLE_AUDITS);
      writeJson(KEYS.usage, DEFAULT_USAGE);
      return {
        agents: SAMPLE_AGENTS,
        reported: SAMPLE_REPORTED,
        proof: SAMPLE_PROOF,
        audits: SAMPLE_AUDITS,
        usage: DEFAULT_USAGE,
        selectedTier: "squad",
      };
    }

    const rawTier = localStorage.getItem(KEYS.selectedTier);
    return {
      agents: readJson<Agent[]>(KEYS.agents, []),
      reported: readJson<ReportedEntry[]>(KEYS.reported, []),
      proof: readJson<ProofEntry[]>(KEYS.proof, []),
      audits: readJson<AuditRun[]>(KEYS.audits, []),
      usage: { ...DEFAULT_USAGE, ...readJson<Partial<UsageStats>>(KEYS.usage, {}) },
      selectedTier:
        rawTier === "ops" || rawTier === "enterprise" || rawTier === "squad" ? rawTier : "squad",
    };
  } catch {
    return {
      agents: SAMPLE_AGENTS,
      reported: SAMPLE_REPORTED,
      proof: SAMPLE_PROOF,
      audits: SAMPLE_AUDITS,
      usage: DEFAULT_USAGE,
      selectedTier: "squad",
    };
  }
}

export const saveAgents = (agents: Agent[]) => writeJson(KEYS.agents, agents);
export const saveReported = (entries: ReportedEntry[]) => writeJson(KEYS.reported, entries);
export const saveProof = (entries: ProofEntry[]) => writeJson(KEYS.proof, entries);
export const saveAudits = (runs: AuditRun[]) => writeJson(KEYS.audits, runs);
export const saveUsage = (usage: UsageStats) => writeJson(KEYS.usage, usage);
export const saveSelectedTier = (tier: "squad" | "ops" | "enterprise") =>
  writeJson(KEYS.selectedTier, tier);
