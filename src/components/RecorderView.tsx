import React, { useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  FileAudio,
  FileText,
  Loader2,
  Mic,
  Pause,
  Play,
  ShieldCheck,
  Square,
  Upload,
} from "lucide-react";
import { DEFAULT_DISCLOSURE_SCRIPT } from "../data/presets";
import { useRecorder } from "../hooks/useRecorder";
import { blobToBase64, formatDuration, saveAudioBlob } from "../lib/audioDb";
import type { CallRecord, ResearchBrief, TokenUsage } from "../types";

interface RecorderViewProps {
  researchBriefs: ResearchBrief[];
  prelinkedResearchId: string;
  disclosureScript: string;
  onUpdateDisclosureScript: (script: string) => void;
  onClearPrelink: () => void;
  onCallSaved: (call: CallRecord, usageDelta: { seconds: number; transcribed: boolean; tokens: number }) => void;
}

export function RecorderView({
  researchBriefs,
  prelinkedResearchId,
  disclosureScript,
  onUpdateDisclosureScript,
  onClearPrelink,
  onCallSaved,
}: RecorderViewProps) {
  const {
    status,
    durationSec,
    levels,
    error: micError,
    clearError,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
  } = useRecorder();

  const initialBrief = researchBriefs.find((b) => b.id === prelinkedResearchId);

  const [title, setTitle] = useState(
    initialBrief ? `${initialBrief.company} — Discovery Call` : ""
  );
  const [accountName, setAccountName] = useState(initialBrief?.company ?? "");
  const [contactName, setContactName] = useState(initialBrief?.prospectRole ?? "");
  const [linkedResearchId, setLinkedResearchId] = useState(prelinkedResearchId);
  const [notes, setNotes] = useState("");
  const [manualTranscript, setManualTranscript] = useState("");
  const [showManualEntry, setShowManualEntry] = useState(false);

  const [consentScriptRead, setConsentScriptRead] = useState(false);
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [disclosureTimestamp, setDisclosureTimestamp] = useState<string | undefined>(undefined);
  const [editingScript, setEditingScript] = useState(false);

  const [isTranscribing, setIsTranscribing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleResearchSelect = (nextId: string) => {
    setLinkedResearchId(nextId);
    const match = researchBriefs.find((b) => b.id === nextId);
    if (match) {
      if (!accountName.trim()) setAccountName(match.company);
      if (!contactName.trim() && match.prospectRole) setContactName(match.prospectRole);
      if (!title.trim()) setTitle(`${match.company} — Sales Call`);
    }
  };

  const handleToggleConsent = (checked: boolean) => {
    setConsentConfirmed(checked);
    setDisclosureTimestamp(checked ? new Date().toISOString() : undefined);
  };

  const transcribeAudioBlob = async (
    blob: Blob,
    mimeType: string
  ): Promise<{ transcript: string; tokens: number; errorMsg?: string }> => {
    try {
      const audioBase64 = await blobToBase64(blob);
      const res = await fetch("/api/ai/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audioBase64, mimeType }),
      });
      const data = (await res.json()) as {
        transcript?: string;
        usage?: TokenUsage | null;
        error?: string;
      };
      if (!res.ok) {
        return {
          transcript: "",
          tokens: 0,
          errorMsg: data.error || "Transcription failed. Audio was saved locally.",
        };
      }
      return {
        transcript: data.transcript ?? "",
        tokens: data.usage?.totalTokenCount ?? 0,
      };
    } catch {
      return {
        transcript: "",
        tokens: 0,
        errorMsg: "Network error during transcription. Audio was saved locally.",
      };
    }
  };

  const finalizeAudioCall = async (blob: Blob, mimeType: string, seconds: number) => {
    setActionError(null);
    setStatusNotice(null);
    setIsTranscribing(true);

    const callId = `call-${Date.now()}`;
    let storedBlob = false;
    try {
      await saveAudioBlob(callId, blob);
      storedBlob = true;
    } catch {
      storedBlob = false;
    }

    const { transcript, tokens, errorMsg } = await transcribeAudioBlob(blob, mimeType);
    setIsTranscribing(false);

    if (errorMsg) {
      setActionError(errorMsg);
    }

    const cleanAccount = accountName.trim() || "Unassigned Account";
    const cleanTitle =
      title.trim() ||
      `${cleanAccount} — ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;

    const newCall: CallRecord = {
      id: callId,
      title: cleanTitle,
      accountName: cleanAccount,
      contactName: contactName.trim() || "Prospect",
      createdAt: new Date().toISOString(),
      durationSec: Math.max(1, seconds),
      hasAudioBlob: storedBlob,
      audioMimeType: mimeType,
      consentConfirmed,
      consentScriptRead,
      disclosureTimestamp,
      linkedResearchId: linkedResearchId || undefined,
      transcript:
        transcript ||
        manualTranscript.trim() ||
        "(Audio saved locally. Click Transcribe Audio in the Library if needed.)",
      notes: notes.trim(),
      promptRuns: [],
    };

    onCallSaved(newCall, {
      seconds: Math.max(1, seconds),
      transcribed: Boolean(transcript),
      tokens,
    });
    onClearPrelink();
  };

  const handleStopAndSave = async () => {
    const result = await stopRecording();
    if (!result) return;
    await finalizeAudioCall(result.blob, result.mimeType, result.durationSec);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setActionError(null);
    if (file.size > 18 * 1024 * 1024) {
      setActionError("Please upload an audio file under 18 MB.");
      return;
    }

    const mimeType = file.type || "audio/mp3";
    // Estimate duration safely or let user view exact audio duration on playback
    const approxSeconds = Math.max(5, Math.round(file.size / 16000));
    await finalizeAudioCall(file, mimeType, approxSeconds);
  };

  const handleSaveManualNotes = () => {
    if (!manualTranscript.trim() && !notes.trim()) {
      setActionError("Enter a transcript or call notes before saving.");
      return;
    }
    setActionError(null);
    const cleanAccount = accountName.trim() || "Unassigned Account";
    const cleanTitle =
      title.trim() ||
      `${cleanAccount} — ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;

    const newCall: CallRecord = {
      id: `call-${Date.now()}`,
      title: cleanTitle,
      accountName: cleanAccount,
      contactName: contactName.trim() || "Prospect",
      createdAt: new Date().toISOString(),
      durationSec: 0,
      hasAudioBlob: false,
      consentConfirmed,
      consentScriptRead,
      disclosureTimestamp,
      linkedResearchId: linkedResearchId || undefined,
      transcript: manualTranscript.trim(),
      notes: notes.trim(),
      promptRuns: [],
    };

    onCallSaved(newCall, { seconds: 0, transcribed: false, tokens: 0 });
    onClearPrelink();
  };

  const isActive = status === "recording" || status === "paused";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-6 items-start">
      {/* Primary Recorder Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900">
              Transparent Call Recorder
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Confirm consent openly, capture clear audio, and transcribe on save.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium">
            {status === "recording" ? (
              <span className="inline-flex items-center gap-1.5 text-red-700 font-medium">
                <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse" aria-hidden="true" />
                Recording live
              </span>
            ) : status === "paused" ? (
              <span className="text-amber-700 font-medium">Recording paused</span>
            ) : isTranscribing ? (
              <span className="inline-flex items-center gap-1.5 text-teal-700 font-medium">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Transcribing audio
              </span>
            ) : (
              <span className="text-slate-500">Microphone ready</span>
            )}
          </div>
        </div>

        {/* Consent & Disclosure Bar */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              {consentConfirmed ? (
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
              )}
              <span>
                {consentConfirmed
                  ? "Participant consent logged"
                  : "Disclosure recommended before recording"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setEditingScript((v) => !v)}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 min-h-[32px] px-2 rounded-md whitespace-nowrap"
            >
              {editingScript ? "Done editing" : "Edit disclosure script"}
            </button>
          </div>

          {editingScript ? (
            <div className="space-y-2">
              <textarea
                value={disclosureScript}
                onChange={(e) => onUpdateDisclosureScript(e.target.value)}
                rows={3}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <button
                type="button"
                onClick={() => onUpdateDisclosureScript(DEFAULT_DISCLOSURE_SCRIPT)}
                className="text-xs text-slate-500 hover:text-slate-700"
              >
                Reset to default script
              </button>
            </div>
          ) : (
            <p className="text-sm text-slate-700 leading-relaxed italic">
              “{disclosureScript}”
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <label className="inline-flex items-center gap-2.5 min-h-[44px] px-3 py-2 rounded-lg bg-white border border-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={consentScriptRead}
                onChange={(e) => setConsentScriptRead(e.target.checked)}
                className="w-4 h-4 accent-teal-700 rounded"
              />
              <span className="text-sm text-slate-700">Script read aloud</span>
            </label>

            <label className="inline-flex items-center gap-2.5 min-h-[44px] px-3 py-2 rounded-lg bg-white border border-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={consentConfirmed}
                onChange={(e) => handleToggleConsent(e.target.checked)}
                className="w-4 h-4 accent-teal-700 rounded"
              />
              <span className="text-sm font-medium text-slate-900">
                Consent confirmed by buyer
              </span>
            </label>

            {disclosureTimestamp && (
              <span className="text-xs font-mono text-emerald-700">
                Logged {new Date(disclosureTimestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
              </span>
            )}
          </div>
        </div>

        {/* Live Waveform & Timer */}
        <div className="bg-slate-900 text-white rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-xs font-medium text-slate-400">
              {status === "recording"
                ? "Capturing microphone audio"
                : status === "paused"
                ? "Audio capture paused"
                : "Press Start when ready"}
            </span>
            <span className="font-mono text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums">
              {formatDuration(durationSec)}
            </span>
          </div>

          <div
            className="h-20 flex items-center justify-between gap-1.5 px-1"
            aria-label="Live microphone waveform"
          >
            {levels.map((level, idx) => (
              <div
                key={idx}
                className={`flex-1 h-full rounded-full transition-transform duration-75 origin-center ${
                  status === "recording"
                    ? "bg-teal-400"
                    : status === "paused"
                    ? "bg-amber-400/70"
                    : "bg-slate-700"
                }`}
                style={{
                  transform: `scaleY(${Math.max(0.08, level)})`,
                }}
              />
            ))}
          </div>

          {/* Primary Thumb-Friendly Controls */}
          <div className="flex flex-wrap items-center gap-3">
            {!isActive ? (
              <button
                type="button"
                disabled={isTranscribing}
                onClick={() => {
                  clearError();
                  startRecording();
                }}
                className="flex-1 min-w-[180px] min-h-[48px] px-5 py-3 rounded-xl bg-teal-600 hover:bg-teal-500 active:scale-[0.99] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                <Mic className="w-4 h-4" />
                Start Recording
              </button>
            ) : (
              <>
                {status === "recording" ? (
                  <button
                    type="button"
                    onClick={pauseRecording}
                    className="flex-1 min-h-[48px] px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                  >
                    <Pause className="w-4 h-4" />
                    Pause
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={resumeRecording}
                    className="flex-1 min-h-[48px] px-4 py-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-medium text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                  >
                    <Play className="w-4 h-4" />
                    Resume
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleStopAndSave}
                  className="flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Square className="w-4 h-4 fill-current" />
                  Stop &amp; Transcribe
                </button>
              </>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={isActive || isTranscribing}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[48px] px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              Upload Audio
            </button>
          </div>
        </div>

        {(micError || actionError || statusNotice) && (
          <div
            role="alert"
            className={`rounded-xl p-3.5 text-sm border flex items-start gap-2.5 ${
              micError || actionError
                ? "bg-red-50 border-red-200 text-red-800"
                : "bg-emerald-50 border-emerald-200 text-emerald-800"
            }`}
          >
            {micError || actionError ? (
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            ) : (
              <Check className="w-4 h-4 mt-0.5 shrink-0" />
            )}
            <span>{micError || actionError || statusNotice}</span>
          </div>
        )}
      </section>

      {/* Call Details & Manual Fallback Panel */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-base font-bold text-slate-900">
            Call Details &amp; Pre-Call Link
          </h2>
          <button
            type="button"
            onClick={() => setShowManualEntry((v) => !v)}
            className="text-xs font-medium text-teal-700 hover:text-teal-800 min-h-[36px] px-2 rounded-md inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            {showManualEntry ? "Hide transcript box" : "Paste notes / transcript"}
          </button>
        </div>

        <div className="space-y-3.5">
          <div>
            <label htmlFor="call-title" className="block text-xs font-medium text-slate-600 mb-1">
              Call title
            </label>
            <input
              id="call-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Q1 Fleet Pilot Discovery"
              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="call-account" className="block text-xs font-medium text-slate-600 mb-1">
                Account / company
              </label>
              <input
                id="call-account"
                type="text"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="e.g., Northstar Logistics"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label htmlFor="call-contact" className="block text-xs font-medium text-slate-600 mb-1">
                Buyer name &amp; role
              </label>
              <input
                id="call-contact"
                type="text"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="e.g., Elena Vance, VP Ops"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="linked-research" className="block text-xs font-medium text-slate-600 mb-1">
              Link pre-call research brief
            </label>
            <select
              id="linked-research"
              value={linkedResearchId}
              onChange={(e) => handleResearchSelect(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="">None linked</option>
              {researchBriefs.map((brief) => (
                <option key={brief.id} value={brief.id}>
                  {brief.company}
                  {brief.prospectRole ? ` (${brief.prospectRole})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="call-notes" className="block text-xs font-medium text-slate-600 mb-1">
              Rep notes (saved with recording)
            </label>
            <textarea
              id="call-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Jot quick observations, follow-up dates, or buyer constraints..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          {showManualEntry && (
            <div className="pt-2 border-t border-slate-200 space-y-3">
              <div>
                <label
                  htmlFor="manual-transcript"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Paste or type call transcript (for notes-only save)
                </label>
                <textarea
                  id="manual-transcript"
                  rows={5}
                  value={manualTranscript}
                  onChange={(e) => setManualTranscript(e.target.value)}
                  placeholder="Paste conversation text or meeting notes here to run AI prompts without recording audio..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <button
                type="button"
                onClick={handleSaveManualNotes}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-medium text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                <FileAudio className="w-4 h-4" />
                Save Transcript &amp; Notes to Library
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
