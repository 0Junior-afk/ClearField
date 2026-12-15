import { useEffect, useState } from "react";
import { FileCheck2, Plus, Trash2, UserPlus } from "lucide-react";
import { makeId } from "../lib/reveal";
import { PERIOD_OPTIONS } from "../data/presets";
import type { Agent, ProofEntry, ReportedEntry } from "../types";

interface RosterViewProps {
  agents: Agent[];
  reported: ReportedEntry[];
  proof: ProofEntry[];
  onAddAgent: (agent: Agent) => void;
  onRemoveAgent: (agentId: string) => void;
  onAddReported: (entry: ReportedEntry) => void;
  onRemoveReported: (entryId: string) => void;
  onAddProof: (entry: ProofEntry) => void;
  onRemoveProof: (entryId: string) => void;
}

const inputClass =
  "min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none";
const labelClass = "block text-xs font-semibold uppercase tracking-wide text-slate-500";

function Section({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
      <div>
        <h2 className="font-display text-base font-bold text-slate-900">{title}</h2>
        <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
      </div>
      {children}
    </section>
  );
}

export function RosterView({
  agents,
  reported,
  proof,
  onAddAgent,
  onRemoveAgent,
  onAddReported,
  onRemoveReported,
  onAddProof,
  onRemoveProof,
}: RosterViewProps) {
  const [agentName, setAgentName] = useState("");
  const [agentTeam, setAgentTeam] = useState("");
  const [agentRole, setAgentRole] = useState("");

  const [reportedForm, setReportedForm] = useState({
    agentId: agents[0]?.id ?? "",
    periodLabel: PERIOD_OPTIONS[0],
    reportedHours: "",
    reportedTickets: "",
    note: "",
  });

  const [proofForm, setProofForm] = useState({
    agentId: agents[0]?.id ?? "",
    periodLabel: PERIOD_OPTIONS[0],
    verifiedHours: "",
    verifiedTickets: "",
    qaPassRate: "",
    evidenceNote: "",
  });

  useEffect(() => {
    const validIds = new Set(agents.map((agent) => agent.id));
    setReportedForm((prev) =>
      validIds.has(prev.agentId) ? prev : { ...prev, agentId: agents[0]?.id ?? "" }
    );
    setProofForm((prev) =>
      validIds.has(prev.agentId) ? prev : { ...prev, agentId: agents[0]?.id ?? "" }
    );
  }, [agents]);

  const agentNameById = (id: string) => agents.find((agent) => agent.id === id)?.name ?? "Unknown agent";

  const submitAgent = () => {
    if (!agentName.trim()) return;
    onAddAgent({
      id: makeId("agent"),
      name: agentName.trim(),
      team: agentTeam.trim() || "Unassigned",
      role: agentRole.trim() || "Agent",
      createdAt: new Date().toISOString(),
    });
    setAgentName("");
    setAgentTeam("");
    setAgentRole("");
  };

  const submitReported = () => {
    const hours = Number(reportedForm.reportedHours);
    const tickets = Number(reportedForm.reportedTickets);
    if (!reportedForm.agentId || !reportedForm.periodLabel.trim()) return;
    if (!Number.isFinite(hours) || !Number.isFinite(tickets)) return;
    onAddReported({
      id: makeId("rep"),
      agentId: reportedForm.agentId,
      periodLabel: reportedForm.periodLabel.trim(),
      reportedHours: Math.max(0, hours),
      reportedTickets: Math.max(0, Math.round(tickets)),
      note: reportedForm.note.trim(),
      createdAt: new Date().toISOString(),
    });
    setReportedForm((prev) => ({ ...prev, reportedHours: "", reportedTickets: "", note: "" }));
  };

  const submitProof = () => {
    const hours = Number(proofForm.verifiedHours);
    const tickets = Number(proofForm.verifiedTickets);
    const qa = Number(proofForm.qaPassRate);
    if (!proofForm.agentId || !proofForm.periodLabel.trim()) return;
    if (!Number.isFinite(hours) || !Number.isFinite(tickets)) return;
    onAddProof({
      id: makeId("proof"),
      agentId: proofForm.agentId,
      periodLabel: proofForm.periodLabel.trim(),
      verifiedHours: Math.max(0, hours),
      verifiedTickets: Math.max(0, Math.round(tickets)),
      qaPassRate: Number.isFinite(qa) ? Math.min(100, Math.max(0, qa)) : 0,
      evidenceNote: proofForm.evidenceNote.trim(),
      createdAt: new Date().toISOString(),
    });
    setProofForm((prev) => ({ ...prev, verifiedHours: "", verifiedTickets: "", qaPassRate: "", evidenceNote: "" }));
  };

  return (
    <div className="space-y-6">
      <section className="space-y-1.5 max-w-2xl">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">Roster & Field Data</h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          Reported numbers are what the timesheets and dashboards claim. Proof entries are what
          verification actually found. The Reveal compares them.
        </p>
      </section>

      <Section
        title="Agents"
        subtitle="Everyone whose work can be reported on and verified."
      >
        {agents.length === 0 ? (
          <p className="text-sm text-slate-500">No agents yet. Add your first agent below.</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {agents.map((agent) => (
              <li key={agent.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <span className="font-medium text-slate-900 text-sm">{agent.name}</span>
                  <span className="ml-2 text-xs text-slate-500">
                    {agent.role} · {agent.team}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveAgent(agent.id)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  aria-label={`Remove ${agent.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <label className={labelClass} htmlFor="agent-name">Name</label>
            <input
              id="agent-name"
              className={`${inputClass} mt-1`}
              value={agentName}
              onChange={(event) => setAgentName(event.target.value)}
              placeholder="e.g. Thabo M."
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="agent-role">Role</label>
            <input
              id="agent-role"
              className={`${inputClass} mt-1`}
              value={agentRole}
              onChange={(event) => setAgentRole(event.target.value)}
              placeholder="Voice Agent"
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="agent-team">Team</label>
            <input
              id="agent-team"
              className={`${inputClass} mt-1`}
              value={agentTeam}
              onChange={(event) => setAgentTeam(event.target.value)}
              placeholder="Telco Account"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={submitAgent}
          disabled={!agentName.trim()}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <UserPlus className="h-4 w-4" /> Add agent
        </button>
      </Section>

      <Section
        title="Reported numbers"
        subtitle="What the timesheet, dashboard, or agent claims for a period."
      >
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          <div>
            <label className={labelClass} htmlFor="rep-agent">Agent</label>
            <select
              id="rep-agent"
              className={`${inputClass} mt-1`}
              value={reportedForm.agentId}
              onChange={(event) => setReportedForm((prev) => ({ ...prev, agentId: event.target.value }))}
            >
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>{agent.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="rep-period">Period</label>
            <input
              id="rep-period"
              className={`${inputClass} mt-1`}
              value={reportedForm.periodLabel}
              onChange={(event) => setReportedForm((prev) => ({ ...prev, periodLabel: event.target.value }))}
              placeholder="Week 12"
              list="period-options"
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="rep-hours">Reported hours</label>
            <input
              id="rep-hours"
              type="number"
              min="0"
              step="0.5"
              className={`${inputClass} mt-1`}
              value={reportedForm.reportedHours}
              onChange={(event) => setReportedForm((prev) => ({ ...prev, reportedHours: event.target.value }))}
              placeholder="45"
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="rep-tickets">Reported tickets</label>
            <input
              id="rep-tickets"
              type="number"
              min="0"
              className={`${inputClass} mt-1`}
              value={reportedForm.reportedTickets}
              onChange={(event) => setReportedForm((prev) => ({ ...prev, reportedTickets: event.target.value }))}
              placeholder="120"
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="rep-note">Source note</label>
            <input
              id="rep-note"
              className={`${inputClass} mt-1`}
              value={reportedForm.note}
              onChange={(event) => setReportedForm((prev) => ({ ...prev, note: event.target.value }))}
              placeholder="Timesheet app"
            />
          </div>
        </div>
        <datalist id="period-options">
          {PERIOD_OPTIONS.map((label) => (
            <option key={label} value={label} />
          ))}
        </datalist>
        <button
          type="button"
          onClick={submitReported}
          disabled={agents.length === 0}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Plus className="h-4 w-4" /> Add reported entry
        </button>

        {reported.length > 0 && (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {reported.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <span className="text-slate-700">
                  <span className="font-medium text-slate-900">{agentNameById(entry.agentId)}</span>
                  {" · "}
                  {entry.periodLabel} · <span className="font-mono tabular-nums">
                    {entry.reportedHours}h / {entry.reportedTickets} tickets
                  </span>
                  {entry.note && <span className="ml-2 text-xs text-slate-400">{entry.note}</span>}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveReported(entry.id)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  aria-label="Remove reported entry"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section
        title="Proof of work"
        subtitle="What sampling, logs, or QA actually verified for a period."
      >
        <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
          <div>
            <label className={labelClass} htmlFor="proof-agent">Agent</label>
            <select
              id="proof-agent"
              className={`${inputClass} mt-1`}
              value={proofForm.agentId}
              onChange={(event) => setProofForm((prev) => ({ ...prev, agentId: event.target.value }))}
            >
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>{agent.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="proof-period">Period</label>
            <input
              id="proof-period"
              className={`${inputClass} mt-1`}
              value={proofForm.periodLabel}
              onChange={(event) => setProofForm((prev) => ({ ...prev, periodLabel: event.target.value }))}
              placeholder="Week 12"
              list="period-options"
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="proof-hours">Verified hours</label>
            <input
              id="proof-hours"
              type="number"
              min="0"
              step="0.5"
              className={`${inputClass} mt-1`}
              value={proofForm.verifiedHours}
              onChange={(event) => setProofForm((prev) => ({ ...prev, verifiedHours: event.target.value }))}
              placeholder="33"
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="proof-tickets">Verified tickets</label>
            <input
              id="proof-tickets"
              type="number"
              min="0"
              className={`${inputClass} mt-1`}
              value={proofForm.verifiedTickets}
              onChange={(event) => setProofForm((prev) => ({ ...prev, verifiedTickets: event.target.value }))}
              placeholder="74"
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="proof-qa">QA pass %</label>
            <input
              id="proof-qa"
              type="number"
              min="0"
              max="100"
              className={`${inputClass} mt-1`}
              value={proofForm.qaPassRate}
              onChange={(event) => setProofForm((prev) => ({ ...prev, qaPassRate: event.target.value }))}
              placeholder="88"
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="proof-note">Evidence</label>
            <input
              id="proof-note"
              className={`${inputClass} mt-1`}
              value={proofForm.evidenceNote}
              onChange={(event) => setProofForm((prev) => ({ ...prev, evidenceNote: event.target.value }))}
              placeholder="Call logs sampled"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={submitProof}
          disabled={agents.length === 0}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <FileCheck2 className="h-4 w-4" /> Add proof entry
        </button>

        {proof.length > 0 && (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {proof.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <span className="text-slate-700">
                  <span className="font-medium text-slate-900">{agentNameById(entry.agentId)}</span>
                  {" · "}
                  {entry.periodLabel} · <span className="font-mono tabular-nums">
                    {entry.verifiedHours}h / {entry.verifiedTickets} tickets
                  </span>{" "}
                  · QA {entry.qaPassRate}%
                  {entry.evidenceNote && (
                    <span className="ml-2 text-xs text-slate-400">{entry.evidenceNote}</span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveProof(entry.id)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  aria-label="Remove proof entry"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
