import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  Mic,
  Search,
  Trash2,
} from "lucide-react";
import { formatShortDate } from "../lib/audioDb";
import type { GroundingSource, ResearchBrief, TokenUsage } from "../types";
import { MarkdownView } from "./MarkdownView";

interface ResearchViewProps {
  briefs: ResearchBrief[];
  selectedBriefId: string | null;
  onSelectBrief: (id: string | null) => void;
  onBriefCreated: (brief: ResearchBrief, tokens: number) => void;
  onDeleteBrief: (id: string) => void;
  onStartRecordingForBrief: (briefId: string) => void;
}

export function ResearchView({
  briefs,
  selectedBriefId,
  onSelectBrief,
  onBriefCreated,
  onDeleteBrief,
  onStartRecordingForBrief,
}: ResearchViewProps) {
  const [company, setCompany] = useState("");
  const [website, setWebsite] = useState("");
  const [prospectRole, setProspectRole] = useState("");
  const [focusTopic, setFocusTopic] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const activeBrief = useMemo(() => {
    if (selectedBriefId) {
      return briefs.find((b) => b.id === selectedBriefId) ?? briefs[0] ?? null;
    }
    return briefs[0] ?? null;
  }, [briefs, selectedBriefId]);

  const handleResearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || isLoading) return;

    setErrorMsg(null);
    setIsLoading(true);

    try {
      const res = await fetch("/api/ai/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: company.trim(),
          website: website.trim(),
          prospectRole: prospectRole.trim(),
          focusTopic: focusTopic.trim(),
        }),
      });

      const data = (await res.json()) as {
        brief?: string;
        sources?: GroundingSource[];
        model?: string;
        usage?: TokenUsage | null;
        error?: string;
      };

      if (!res.ok || !data.brief) {
        setErrorMsg(data.error || "Unable to complete research. Try a more specific company name.");
        return;
      }

      const newBrief: ResearchBrief = {
        id: `brief-${Date.now()}`,
        company: company.trim(),
        website: website.trim() || undefined,
        prospectRole: prospectRole.trim() || undefined,
        focusTopic: focusTopic.trim() || undefined,
        createdAt: new Date().toISOString(),
        brief: data.brief,
        sources: data.sources ?? [],
        model: data.model || "gemini-4-hydrogen",
        usage: data.usage ?? null,
      };

      onBriefCreated(newBrief, data.usage?.totalTokenCount ?? 0);
      setCompany("");
      setWebsite("");
      setProspectRole("");
      setFocusTopic("");
    } catch {
      setErrorMsg("Network error while running grounded research.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyBrief = async () => {
    if (!activeBrief) return;
    try {
      await navigator.clipboard.writeText(activeBrief.brief);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6 items-start">
      {/* Left Column: Pre-Call Research Form + Saved Briefs */}
      <div className="space-y-5">
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div>
            <h1 className="font-display text-lg font-bold text-slate-900">
              Pre-Call Account Research
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Grounded in live web search with clickable source links.
            </p>
          </div>

          <form onSubmit={handleResearchSubmit} className="space-y-3">
            <div>
              <label htmlFor="res-company" className="block text-xs font-medium text-slate-600 mb-1">
                Company or account name
              </label>
              <input
                id="res-company"
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g., Stripe, Toast, or local fleet operator"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              <div>
                <label htmlFor="res-website" className="block text-xs font-medium text-slate-600 mb-1">
                  Website (optional)
                </label>
                <input
                  id="res-website"
                  type="text"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="e.g., company.com"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div>
                <label htmlFor="res-role" className="block text-xs font-medium text-slate-600 mb-1">
                  Buyer role (optional)
                </label>
                <input
                  id="res-role"
                  type="text"
                  value={prospectRole}
                  onChange={(e) => setProspectRole(e.target.value)}
                  placeholder="e.g., VP of Operations"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>

            <div>
              <label htmlFor="res-focus" className="block text-xs font-medium text-slate-600 mb-1">
                What do you want to learn? (optional)
              </label>
              <input
                id="res-focus"
                type="text"
                value={focusTopic}
                onChange={(e) => setFocusTopic(e.target.value)}
                placeholder="e.g., Recent expansion, pricing model, hiring priorities"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl p-3 bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={!company.trim() || isLoading}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Searching web sources...
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  Build Grounded Brief
                </>
              )}
            </button>
          </form>
        </section>

        {/* Saved Briefs List */}
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-600">
              Saved Briefs ({briefs.length})
            </h2>
          </div>

          {briefs.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              Your generated account briefs will appear here for offline access before calls.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[340px] overflow-y-auto">
              {briefs.map((item) => {
                const isSelected = item.id === activeBrief?.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectBrief(item.id)}
                    className={`w-full text-left px-4 py-3 min-h-[56px] transition-colors ${
                      isSelected ? "bg-teal-50/70" : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {item.company}
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                      {item.prospectRole && (
                        <>
                          <span className="truncate">{item.prospectRole}</span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span className="font-mono">{formatShortDate(item.createdAt)}</span>
                      {item.sources.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{item.sources.length} sources</span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Right Column: Active Brief Detail */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        {!activeBrief ? (
          <div className="py-16 text-center space-y-2">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              No research brief selected
            </h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Enter any prospect company on the left to pull recent updates, likely priorities, and honest discovery questions.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div className="space-y-1">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  {activeBrief.company}
                </h2>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                  {activeBrief.prospectRole && (
                    <>
                      <span className="font-medium text-slate-700">{activeBrief.prospectRole}</span>
                      <span aria-hidden="true">·</span>
                    </>
                  )}
                  {activeBrief.website && (
                    <>
                      <span className="font-mono">{activeBrief.website}</span>
                      <span aria-hidden="true">·</span>
                    </>
                  )}
                  <span className="font-mono">{formatShortDate(activeBrief.createdAt)}</span>
                  {activeBrief.usage?.totalTokenCount && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">
                        {activeBrief.usage.totalTokenCount.toLocaleString()} tokens
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onStartRecordingForBrief(activeBrief.id)}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Mic className="w-3.5 h-3.5" />
                  Record Call
                </button>
                <button
                  type="button"
                  onClick={handleCopyBrief}
                  className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  {copied ? (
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
                <button
                  type="button"
                  onClick={() => onDeleteBrief(activeBrief.id)}
                  aria-label="Delete research brief"
                  className="min-h-[42px] min-w-[42px] p-2 rounded-xl border border-slate-200 hover:bg-red-50 hover:border-red-200 text-slate-500 hover:text-red-700 inline-flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <MarkdownView content={activeBrief.brief} />

            {/* Grounded Web Sources */}
            <div className="pt-4 border-t border-slate-200 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <Globe className="w-3.5 h-3.5 text-teal-700" />
                <span>Verified Web Sources ({activeBrief.sources.length})</span>
              </div>

              {activeBrief.sources.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {activeBrief.isExample
                    ? "Sample pre-loaded brief. Run a live search on any real company to view clickable web citations."
                    : "No external web links were returned for this query."}
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {activeBrief.sources.map((src, idx) => (
                    <li key={idx}>
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-teal-700 hover:text-teal-800 hover:underline break-all"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        <span>{src.title}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
