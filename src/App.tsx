import { useEffect, useState } from "react";
import { FolderOpen, Globe, Mic, Receipt } from "lucide-react";
import { LibraryView } from "./components/LibraryView";
import { PricingView } from "./components/PricingView";
import { RecorderView } from "./components/RecorderView";
import { ResearchView } from "./components/ResearchView";
import { DEFAULT_DISCLOSURE_SCRIPT } from "./data/presets";
import { deleteAudioBlob } from "./lib/audioDb";
import {
  loadDisclosureScript,
  loadInitialWorkspace,
  saveCalls,
  saveDisclosureScript,
  saveResearch,
  saveSelectedTier,
  saveUsage,
} from "./lib/storage";
import type { AppTab, CallRecord, PricingTier, ResearchBrief, UsageStats } from "./types";

const NAV_ITEMS: Array<{ id: AppTab; label: string; mobileLabel: string }> = [
  { id: "record", label: "Record", mobileLabel: "Record" },
  { id: "library", label: "Call Library", mobileLabel: "Library" },
  { id: "research", label: "Research", mobileLabel: "Research" },
  { id: "pricing", label: "Pricing", mobileLabel: "Pricing" },
];

export default function App() {
  const [initial] = useState(() => loadInitialWorkspace());

  const [activeTab, setActiveTab] = useState<AppTab>("record");
  const [calls, setCalls] = useState<CallRecord[]>(initial.calls);
  const [researchBriefs, setResearchBriefs] = useState<ResearchBrief[]>(initial.research);
  const [usage, setUsage] = useState<UsageStats>(initial.usage);
  const [selectedTier, setSelectedTier] = useState<PricingTier["id"]>(initial.selectedTier);
  const [disclosureScript, setDisclosureScript] = useState<string>(() =>
    loadDisclosureScript(DEFAULT_DISCLOSURE_SCRIPT)
  );

  const [selectedCallId, setSelectedCallId] = useState<string | null>(
    initial.calls[0]?.id ?? null
  );
  const [selectedBriefId, setSelectedBriefId] = useState<string | null>(
    initial.research[0]?.id ?? null
  );
  const [prelinkedResearchId, setPrelinkedResearchId] = useState<string>("");

  useEffect(() => {
    saveCalls(calls);
  }, [calls]);

  useEffect(() => {
    saveResearch(researchBriefs);
  }, [researchBriefs]);

  useEffect(() => {
    saveUsage(usage);
  }, [usage]);

  useEffect(() => {
    saveSelectedTier(selectedTier);
  }, [selectedTier]);

  const handleUpdateDisclosureScript = (next: string) => {
    setDisclosureScript(next);
    saveDisclosureScript(next);
  };

  const handleCallSaved = (
    newCall: CallRecord,
    delta: { seconds: number; transcribed: boolean; tokens: number }
  ) => {
    setCalls((prev) => [newCall, ...prev]);
    setSelectedCallId(newCall.id);
    setUsage((prev) => ({
      ...prev,
      recordedSeconds: prev.recordedSeconds + delta.seconds,
      transcriptionsRun: prev.transcriptionsRun + (delta.transcribed ? 1 : 0),
      totalTokens: prev.totalTokens + delta.tokens,
    }));
    setActiveTab("library");
  };

  const handleUpdateCall = (updated: CallRecord) => {
    setCalls((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const handleDeleteCall = (id: string) => {
    setCalls((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (selectedCallId === id) {
        setSelectedCallId(next[0]?.id ?? null);
      }
      return next;
    });
    deleteAudioBlob(id).catch(() => undefined);
  };

  const handleClearExamples = () => {
    setCalls((prev) => {
      const next = prev.filter((c) => !c.isExample);
      setSelectedCallId(next[0]?.id ?? null);
      return next;
    });
    setResearchBriefs((prev) => {
      const next = prev.filter((b) => !b.isExample);
      setSelectedBriefId(next[0]?.id ?? null);
      return next;
    });
  };

  const handleBriefCreated = (brief: ResearchBrief, tokens: number) => {
    setResearchBriefs((prev) => [brief, ...prev]);
    setSelectedBriefId(brief.id);
    setUsage((prev) => ({
      ...prev,
      researchBriefsRun: prev.researchBriefsRun + 1,
      totalTokens: prev.totalTokens + tokens,
    }));
  };

  const handleDeleteBrief = (id: string) => {
    setResearchBriefs((prev) => {
      const next = prev.filter((b) => b.id !== id);
      if (selectedBriefId === id) {
        setSelectedBriefId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleStartRecordingForBrief = (briefId: string) => {
    setPrelinkedResearchId(briefId);
    setActiveTab("record");
  };

  const handleTrackAiUsage = (tokens: number, kind: "prompt" | "transcribe") => {
    setUsage((prev) => ({
      ...prev,
      aiPromptsRun: prev.aiPromptsRun + (kind === "prompt" ? 1 : 0),
      transcriptionsRun: prev.transcriptionsRun + (kind === "transcribe" ? 1 : 0),
      totalTokens: prev.totalTokens + tokens,
    }));
  };

  const renderNavIcon = (id: AppTab, active: boolean) => {
    const cls = `w-5 h-5 ${active ? "text-teal-700" : "text-slate-500"}`;
    switch (id) {
      case "record":
        return <Mic className={cls} />;
      case "library":
        return <FolderOpen className={cls} />;
      case "research":
        return <Globe className={cls} />;
      case "pricing":
        return <Receipt className={cls} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar: 3-Zone Contract on Desktop, Compact 50px Bar on Mobile */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[50px] lg:h-[64px] flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab("record")}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded"
          >
            ClearField
          </button>

          {/* Zone 2: Clean single-line text links on Desktop */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    isActive
                      ? "text-teal-700 border-teal-700"
                      : "text-slate-600 border-transparent hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("record")}
              className="min-h-[38px] lg:min-h-[42px] px-3.5 lg:px-4 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Mic className="w-3.5 h-3.5" />
              New Recording
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 pb-24 lg:pb-12">
        {activeTab === "record" && (
          <RecorderView
            key={prelinkedResearchId || "default-recorder"}
            researchBriefs={researchBriefs}
            prelinkedResearchId={prelinkedResearchId}
            disclosureScript={disclosureScript}
            onUpdateDisclosureScript={handleUpdateDisclosureScript}
            onClearPrelink={() => setPrelinkedResearchId("")}
            onCallSaved={handleCallSaved}
          />
        )}

        {activeTab === "library" && (
          <LibraryView
            calls={calls}
            researchBriefs={researchBriefs}
            selectedCallId={selectedCallId}
            onSelectCall={setSelectedCallId}
            onUpdateCall={handleUpdateCall}
            onDeleteCall={handleDeleteCall}
            onClearExamples={handleClearExamples}
            onGoRecord={() => setActiveTab("record")}
            onOpenResearch={() => setActiveTab("research")}
            onTrackAiUsage={handleTrackAiUsage}
          />
        )}

        {activeTab === "research" && (
          <ResearchView
            briefs={researchBriefs}
            selectedBriefId={selectedBriefId}
            onSelectBrief={setSelectedBriefId}
            onBriefCreated={handleBriefCreated}
            onDeleteBrief={handleDeleteBrief}
            onStartRecordingForBrief={handleStartRecordingForBrief}
          />
        )}

        {activeTab === "pricing" && (
          <PricingView
            selectedTier={selectedTier}
            onSelectTier={setSelectedTier}
            usage={usage}
            totalCallsCount={calls.length}
            totalBriefsCount={researchBriefs.length}
          />
        )}
      </main>

      {/* Android-style Thumb-Zone Bottom Navigation Bar (Mobile & Tablet < lg) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-4 h-[60px]">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600"
              >
                {renderNavIcon(item.id, isActive)}
                <span
                  className={`text-[11px] font-medium tracking-tight whitespace-nowrap ${
                    isActive ? "text-teal-700 font-semibold" : "text-slate-600"
                  }`}
                >
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
