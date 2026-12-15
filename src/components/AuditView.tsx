import { useState } from "react";
import { Loader2, ScanSearch, Trash2 } from "lucide-react";
import { MarkdownView } from "./MarkdownView";
import { PERIOD_OPTIONS } from "../data/presets";
import type { Agent, AuditRun } from "../types";

interface AuditViewProps {
  agents: Agent[];
  audits: AuditRun[];
  onAddAudit: (run: AuditRun) => void;
  onRemoveAudit: (runId: string) => void;
  onAuditError: (message: string) => void;
}

const inputClass =
  "min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none";
const labelClass = "block text-xs font-semibold uppercase tracking-wide text-slate-500";

export function AuditView({ agents, audits, onAddAudit, onRemoveAudit, onAuditError }: AuditViewProps) {
  const [agentName, setAgentName] = useState(agents[0]?.name ?? "");
  const [periodLabel, setPeriodLabel] = useState(PERIOD_OPTIONS[0]);
  const [rawLog, setRawLog] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(audits[0]?.id ?? null);

  const selectedRun = audits.find((run) => run.id === selectedRunId) ?? null;

  const runAudit = async () => {
    if (!rawLog.trim() || isRunning) return;
    setIsRunning(true);
    try {
      const response = await fetch("/api/ai/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentName: agentName.trim(),
          periodLabel: periodLabel.trim(),
          rawLog: rawLog.trim(),
        }),
      });
      const payload = (await response.json()) as {
        output?: string;
        model?: string;
        usage?: AuditRun["usage"];
        error?: string;
      };
      if (!response.ok || !payload.output) {
        onAuditError(payload.error || "The audit failed. Please try again.");
        return;
      }
      const run: AuditRun = {
        id: `audit_${Date.now().toString(36)}`,
        agentName: agentName.trim() || "Unassigned",
        periodLabel: periodLabel.trim(),
        rawLog: rawLog.trim(),
        output: payload.output,
        model: payload.model ?? "unknown",
        createdAt: new Date().toISOString(),
        usage: payload.usage ?? null,
      };
      onAddAudit(run);
      setSelectedRunId(run.id);
      setRawLog("");
    } catch {
      onAuditError("Could not reach the audit service. Check your connection and try again.");
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="space-y-1.5 max-w-2xl">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">Log Audit</h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          Paste raw activity logs, ticket notes, or timesheet exports. The audit separates what is
          verifiable from what is hidden — ghost hours, duplicate closures, unverified output.
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelClass} htmlFor="audit-agent">Agent</label>
            <input
              id="audit-agent"
              className={`${inputClass} mt-1`}
              value={agentName}
              onChange={(event) => setAgentName(event.target.value)}
              placeholder="e.g. Thabo M."
              list="audit-agent-options"
            />
            <datalist id="audit-agent-options">
              {agents.map((agent) => (
                <option key={agent.id} value={agent.name} />
              ))}
            </datalist>
          </div>
          <div>
            <label className={labelClass} htmlFor="audit-period">Period</label>
            <input
              id="audit-period"
              className={`${inputClass} mt-1`}
              value={periodLabel}
              onChange={(event) => setPeriodLabel(event.target.value)}
              placeholder="Week 12"
              list="audit-period-options"
            />
            <datalist id="audit-period-options">
              {PERIOD_OPTIONS.map((label) => (
                <option key={label} value={label} />
              ))}
            </datalist>
          </div>
        </div>
        <div>
          <label className={labelClass} htmlFor="audit-log">Raw log</label>
          <textarea
            id="audit-log"
            rows={6}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
            value={rawLog}
            onChange={(event) => setRawLog(event.target.value)}
            placeholder="Mon: 9h logged, 31 tickets closed. Tue: 9h logged, ticket queue shows 6h active. ..."
          />
        </div>
        <button
          type="button"
          onClick={runAudit}
          disabled={!rawLog.trim() || isRunning}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isRunning ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ScanSearch className="h-4 w-4" />
          )}
          {isRunning ? "Auditing…" : "Reveal what is hidden"}
        </button>
      </section>

      {audits.length > 0 && (
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden lg:col-span-1">
            <div className="px-4 py-3 border-b border-slate-200">
              <h2 className="font-display text-sm font-bold text-slate-900">Past audits</h2>
            </div>
            <ul className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
              {audits.map((run) => (
                <li key={run.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedRunId(run.id)}
                    className={`w-full text-left px-4 py-3 text-sm transition-colors ${
                      selectedRunId === run.id ? "bg-teal-50" : "hover:bg-slate-50"
                    }`}
                  >
                    <span className="font-medium text-slate-900">{run.agentName}</span>
                    <span className="ml-1 text-xs text-slate-500">{run.periodLabel}</span>
                    {run.isExample && (
                      <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                        Example
                      </span>
                    )}
                    <div className="text-xs text-slate-400 mt-0.5">
                      {new Date(run.createdAt).toLocaleDateString()}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-2">
            {selectedRun ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Audit — {selectedRun.agentName}, {selectedRun.periodLabel}
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {selectedRun.isExample ? "Example result" : `Model: ${selectedRun.model}`}
                    </p>
                  </div>
                  {!selectedRun.isExample && (
                    <button
                      type="button"
                      onClick={() => {
                        onRemoveAudit(selectedRun.id);
                        setSelectedRunId(null);
                      }}
                      className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Delete audit"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <details className="rounded-xl bg-slate-50 p-3">
                  <summary className="cursor-pointer text-xs font-semibold text-slate-500">
                    Raw log that was audited
                  </summary>
                  <p className="mt-2 text-xs text-slate-600 whitespace-pre-wrap font-mono">
                    {selectedRun.rawLog}
                  </p>
                </details>
                <MarkdownView content={selectedRun.output} />
              </div>
            ) : (
              <p className="text-sm text-slate-500">Select a past audit to view its result.</p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
