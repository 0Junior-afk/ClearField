import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronRight,
  Copy,
  Download,
  Eye,
  Loader2,
  Mic,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { SIMPLE_PROMPTS } from "../data/presets";
import { blobToBase64, formatDuration, formatShortDate, getAudioBlob } from "../lib/audioDb";
import type { CallRecord, PromptPresetId, PromptRun, ResearchBrief, TokenUsage } from "../types";
import { MarkdownView } from "./MarkdownView";

interface LibraryViewProps {
  calls: CallRecord[];
  researchBriefs: ResearchBrief[];
  selectedCallId: string | null;
  onSelectCall: (id: string | null) => void;
  onUpdateCall: (updated: CallRecord) => void;
  onDeleteCall: (id: string) => void;
  onClearExamples: () => void;
  onGoRecord: () => void;
  onOpenResearch: () => void;
  onTrackAiUsage: (tokens: number, kind: "prompt" | "transcribe") => void;
}

export function LibraryView({
  calls,
  researchBriefs,
  selectedCallId,
  onSelectCall,
  onUpdateCall,
  onDeleteCall,
  onClearExamples,
  onGoRecord,
  onOpenResearch,
  onTrackAiUsage,
}: LibraryViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "consent" | "audio">("all");
  const [detailTab, setDetailTab] = useState<"prompts" | "transcript" | "notes">("prompts");

  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [runningPromptId, setRunningPromptId] = useState<string | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [customQuestion, setCustomQuestion] = useState("");
  const [previewPromptId, setPreviewPromptId] = useState<string | null>(null);
  const [copiedRunId, setCopiedRunId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filteredCalls = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return calls.filter((c) => {
      if (filterMode === "consent" && !c.consentConfirmed) return false;
      if (filterMode === "audio" && !c.hasAudioBlob) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.accountName.toLowerCase().includes(q) ||
        c.contactName.toLowerCase().includes(q) ||
        c.transcript.toLowerCase().includes(q)
      );
    });
  }, [calls, filterMode, searchQuery]);

  const activeCall = useMemo(() => {
    if (!selectedCallId) return null;
    return calls.find((c) => c.id === selectedCallId) ?? null;
  }, [calls, selectedCallId]);

  const linkedBrief = useMemo(() => {
    if (!activeCall?.linkedResearchId) return null;
    return researchBriefs.find((b) => b.id === activeCall.linkedResearchId) ?? null;
  }, [activeCall, researchBriefs]);

  useEffect(() => {
    let revoked = false;
    let currentUrl: string | null = null;
    setAudioUrl(null);
    setErrorMsg(null);

    if (activeCall?.hasAudioBlob) {
      getAudioBlob(activeCall.id)
        .then((blob) => {
          if (revoked || !blob) return;
          currentUrl = URL.createObjectURL(blob);
          setAudioUrl(currentUrl);
        })
        .catch(() => {
          if (!revoked) setAudioUrl(null);
        });
    }

    return () => {
      revoked = true;
      if (currentUrl) URL.revokeObjectURL(currentUrl);
    };
  }, [activeCall?.id, activeCall?.hasAudioBlob]);

  const hasExamples = calls.some((c) => c.isExample);

  const runPrompt = async (promptId: PromptPresetId, label: string, question?: string) => {
    if (!activeCall) return;
    setErrorMsg(null);
    setRunningPromptId(promptId);

    try {
      const res = await fetch("/api/ai/prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          promptId,
          customQuestion: question,
          transcript: activeCall.transcript,
          contextNotes: activeCall.notes,
          accountName: activeCall.accountName,
          contactName: activeCall.contactName,
          researchSummary: linkedBrief?.brief ?? "",
        }),
      });
      const data = (await res.json()) as {
        output?: string;
        promptUsed?: string;
        model?: string;
        usage?: TokenUsage | null;
        error?: string;
      };

      if (!res.ok || !data.output) {
        setErrorMsg(data.error || "Unable to run prompt. Please try again.");
        return;
      }

      const newRun: PromptRun = {
        id: `run-${Date.now()}`,
        promptId,
        label,
        promptUsed: data.promptUsed || question || label,
        output: data.output,
        model: data.model || "gemini-4-hydrogen",
        createdAt: new Date().toISOString(),
        usage: data.usage ?? null,
      };

      onUpdateCall({
        ...activeCall,
        promptRuns: [newRun, ...activeCall.promptRuns],
      });
      onTrackAiUsage(data.usage?.totalTokenCount ?? 0, "prompt");
      if (promptId === "custom") setCustomQuestion("");
    } catch {
      setErrorMsg("Network error while running AI prompt.");
    } finally {
      setRunningPromptId(null);
    }
  };

  const handleTranscribeSavedAudio = async () => {
    if (!activeCall?.hasAudioBlob) return;
    setErrorMsg(null);
    setIsTranscribing(true);

    try {
      const blob = await getAudioBlob(activeCall.id);
      if (!blob) {
        setErrorMsg("Stored audio file was not found on this device.");
        return;
      }
      const audioBase64 = await blobToBase64(blob);
      const res = await fetch("/api/ai/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audioBase64,
          mimeType: activeCall.audioMimeType || blob.type || "audio/webm",
        }),
      });
      const data = (await res.json()) as {
        transcript?: string;
        usage?: TokenUsage | null;
        error?: string;
      };

      if (!res.ok || !data.transcript) {
        setErrorMsg(data.error || "Could not transcribe this audio.");
        return;
      }

      onUpdateCall({
        ...activeCall,
        transcript: data.transcript,
      });
      onTrackAiUsage(data.usage?.totalTokenCount ?? 0, "transcribe");
    } catch {
      setErrorMsg("Failed to transcribe stored audio.");
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleCopy = async (runId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedRunId(runId);
      setTimeout(() => setCopiedRunId(null), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleExportCall = (call: CallRecord) => {
    const lines = [
      `Title: ${call.title}`,
      `Account: ${call.accountName}`,
      `Contact: ${call.contactName}`,
      `Recorded: ${call.createdAt}`,
      `Duration: ${formatDuration(call.durationSec)}`,
      `Consent Confirmed: ${call.consentConfirmed ? "Yes" : "Not logged"}${
        call.disclosureTimestamp ? ` (${call.disclosureTimestamp})` : ""
      }`,
      "",
      "--- NOTES ---",
      call.notes || "(none)",
      "",
      "--- TRANSCRIPT ---",
      call.transcript || "(none)",
      "",
      "--- AI PROMPT OUTPUTS ---",
      ...call.promptRuns.map(
        (r) => `\n[${r.label} - ${r.createdAt}]\nPrompt: ${r.promptUsed}\n\n${r.output}\n`
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${call.accountName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-call.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6 items-start">
      {/* Call List Column (hidden on mobile when a call is open) */}
      <aside
        className={`bg-white border border-slate-200 rounded-2xl overflow-hidden ${
          activeCall ? "hidden lg:block" : "block"
        }`}
      >
        <div className="p-4 border-b border-slate-200 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h1 className="font-display text-lg font-bold text-slate-900">
              Call Library
            </h1>
            {hasExamples && (
              <button
                type="button"
                onClick={onClearExamples}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 whitespace-nowrap"
              >
                Clear examples
              </button>
            )}
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search accounts, contacts, transcripts..."
              className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: "all", label: "All" },
                { id: "consent", label: "Consent Logged" },
                { id: "audio", label: "With Audio" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`flex-1 min-h-[36px] px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  filterMode === tab.id
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredCalls.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm font-medium text-slate-800">No calls match your filter</p>
            <p className="text-xs text-slate-500">
              Record a sales call with disclosure or paste meeting notes to get started.
            </p>
            <button
              type="button"
              onClick={onGoRecord}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-sm font-medium inline-flex items-center gap-2"
            >
              <Mic className="w-4 h-4" />
              Record First Call
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 max-h-[68vh] overflow-y-auto">
            {filteredCalls.map((call) => {
              const isSelected = call.id === activeCall?.id;
              return (
                <button
                  key={call.id}
                  type="button"
                  onClick={() => onSelectCall(call.id)}
                  className={`w-full text-left px-4 py-3.5 min-h-[68px] flex items-center justify-between gap-3 transition-colors ${
                    isSelected ? "bg-teal-50/70" : "hover:bg-slate-50"
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {call.title}
                    </div>
                    <div className="text-xs text-slate-600 truncate">
                      {call.accountName} · {call.contactName}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 font-mono">
                      <span>{formatShortDate(call.createdAt)}</span>
                      {call.durationSec > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{formatDuration(call.durationSec)}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          call.consentConfirmed ? "text-emerald-700 font-sans" : "text-amber-700 font-sans"
                        }
                      >
                        {call.consentConfirmed ? "Consent logged" : "No consent tag"}
                      </span>
                      {call.isExample && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-sans text-slate-400">Example</span>
                        </>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              );
            })}
          </div>
        )}
      </aside>

      {/* Call Detail & Simple AI Prompts Workspace */}
      <section
        className={`bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 ${
          activeCall ? "block" : "hidden lg:block"
        }`}
      >
        {!activeCall ? (
          <div className="py-16 text-center space-y-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Select a recorded call
            </h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Choose a call from the list to review the transcript, check buyer consent details, or run one-tap AI prompts.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Mobile back button */}
            <div className="lg:hidden">
              <button
                type="button"
                onClick={() => onSelectCall(null)}
                className="min-h-[44px] px-2 -ml-2 inline-flex items-center gap-1.5 text-sm font-medium text-teal-700"
              >
                <ArrowLeft className="w-4 h-4" />
                All Calls
              </button>
            </div>

            {/* Call Header */}
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div className="space-y-1.5 min-w-0">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  {activeCall.title}
                </h2>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                  <span className="font-medium text-slate-800">{activeCall.accountName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeCall.contactName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{formatShortDate(activeCall.createdAt)}</span>
                  {activeCall.durationSec > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{formatDuration(activeCall.durationSec)}</span>
                    </>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      activeCall.consentConfirmed ? "text-emerald-700" : "text-amber-700"
                    }`}
                  >
                    {activeCall.consentConfirmed ? (
                      <ShieldCheck className="w-3.5 h-3.5" />
                    ) : (
                      <ShieldAlert className="w-3.5 h-3.5" />
                    )}
                    {activeCall.consentConfirmed
                      ? "Participant consent confirmed"
                      : "Consent not logged"}
                  </span>

                  {linkedBrief && (
                    <button
                      type="button"
                      onClick={onOpenResearch}
                      className="text-teal-700 hover:underline font-medium"
                    >
                      Linked research: {linkedBrief.company}
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleExportCall(activeCall)}
                  className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export TXT
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCall(activeCall.id)}
                  aria-label="Delete call"
                  className="min-h-[40px] min-w-[40px] p-2 rounded-xl border border-slate-200 hover:bg-red-50 hover:border-red-200 text-slate-500 hover:text-red-700 inline-flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Audio Playback Strip */}
            {activeCall.hasAudioBlob && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center gap-3">
                {audioUrl ? (
                  <audio controls src={audioUrl} className="w-full h-10" />
                ) : (
                  <span className="text-xs text-slate-500 flex-1">Loading audio recording...</span>
                )}
                <button
                  type="button"
                  disabled={isTranscribing}
                  onClick={handleTranscribeSavedAudio}
                  className="min-h-[40px] px-3.5 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-xs font-medium text-slate-800 inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap disabled:opacity-50"
                >
                  {isTranscribing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Transcribing...
                    </>
                  ) : (
                    "Re-transcribe Audio"
                  )}
                </button>
              </div>
            )}

            {/* Sub-view Switcher */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-full sm:w-fit">
              {(
                [
                  { id: "prompts", label: `Simple AI Prompts (${activeCall.promptRuns.length})` },
                  { id: "transcript", label: "Transcript" },
                  { id: "notes", label: "Rep Notes" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDetailTab(t.id)}
                  className={`flex-1 sm:flex-initial min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    detailTab === t.id
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl p-3.5 bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Tab 1: Simple Useful AI Prompts */}
            {detailTab === "prompts" && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SIMPLE_PROMPTS.map((preset) => {
                    const isRunning = runningPromptId === preset.id;
                    const showPreview = previewPromptId === preset.id;
                    return (
                      <div
                        key={preset.id}
                        className="border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between gap-3 bg-slate-50/50"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-slate-900">
                              {preset.label}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewPromptId(showPreview ? null : preset.id)
                              }
                              className="text-xs text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <Eye className="w-3 h-3" />
                              {showPreview ? "Hide" : "Prompt"}
                            </button>
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {showPreview ? `“${preset.promptPreview}”` : preset.shortDesc}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={runningPromptId !== null}
                          onClick={() => runPrompt(preset.id, preset.label)}
                          className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-teal-700 hover:bg-teal-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                        >
                          {isRunning ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              Running...
                            </>
                          ) : (
                            "Run Prompt"
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Custom Question Bar */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!customQuestion.trim() || runningPromptId !== null) return;
                    runPrompt("custom", "Custom Question", customQuestion.trim());
                  }}
                  className="flex flex-col sm:flex-row gap-2"
                >
                  <input
                    type="text"
                    value={customQuestion}
                    onChange={(e) => setCustomQuestion(e.target.value)}
                    placeholder="Ask a simple question (e.g., What pricing tier fits their 15 trucks?)"
                    className="flex-1 min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                  <button
                    type="submit"
                    disabled={!customQuestion.trim() || runningPromptId !== null}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50 whitespace-nowrap"
                  >
                    {runningPromptId === "custom" ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    Ask AI
                  </button>
                </form>

                {/* Prompt Outputs */}
                {activeCall.promptRuns.length === 0 ? (
                  <div className="border border-dashed border-slate-200 rounded-xl p-6 text-center text-sm text-slate-500">
                    Tap any prompt above to generate a transparent, transcript-grounded summary, email draft, or objection breakdown.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {activeCall.promptRuns.map((run) => (
                      <article
                        key={run.id}
                        className="border border-slate-200 rounded-xl p-4 space-y-3 bg-white"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                          <div>
                            <h3 className="text-sm font-semibold text-slate-900">
                              {run.label}
                            </h3>
                            <p className="text-xs text-slate-500 font-mono">
                              {run.model}
                              {run.usage?.totalTokenCount
                                ? ` · ${run.usage.totalTokenCount.toLocaleString()} tokens`
                                : ""}
                              {` · ${formatShortDate(run.createdAt)}`}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopy(run.id, run.output)}
                            className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5"
                          >
                            {copiedRunId === run.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-700" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                Copy
                              </>
                            )}
                          </button>
                        </div>

                        <MarkdownView content={run.output} />
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Editable Transcript */}
            {detailTab === "transcript" && (
              <div className="space-y-3">
                <p className="text-xs text-slate-500">
                  Edit transcript lines directly to fix names or technical terms before running AI prompts.
                </p>
                <textarea
                  rows={14}
                  value={activeCall.transcript}
                  onChange={(e) =>
                    onUpdateCall({ ...activeCall, transcript: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 p-3.5 text-sm text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            )}

            {/* Tab 3: Rep Notes */}
            {detailTab === "notes" && (
              <div className="space-y-3">
                <p className="text-xs text-slate-500">
                  Private field notes are included automatically when you run any AI prompt on this call.
                </p>
                <textarea
                  rows={8}
                  value={activeCall.notes}
                  onChange={(e) =>
                    onUpdateCall({ ...activeCall, notes: e.target.value })
                  }
                  placeholder="Add follow-up context, attendee impressions, or internal reminders..."
                  className="w-full rounded-xl border border-slate-300 p-3.5 text-sm text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
