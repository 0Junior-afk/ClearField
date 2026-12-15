import { useEffect, useMemo, useState } from "react";
import { Eye, Receipt, ScanSearch, Users } from "lucide-react";
import { AuditView } from "./components/AuditView";
import { PricingView } from "./components/PricingView";
import { RevealView } from "./components/RevealView";
import { RosterView } from "./components/RosterView";
import { computeTeamReveal, periodLabels } from "./lib/reveal";
import {
  loadInitialWorkspace,
  saveAgents,
  saveAudits,
  saveProof,
  saveReported,
  saveSelectedTier,
  saveUsage,
} from "./lib/storage";
import type { AppTab, Agent, AuditRun, ProofEntry, ReportedEntry } from "./types";

const NAV_ITEMS: Array<{ id: AppTab; label: string; mobileLabel: string; icon: React.ReactNode }> = [
  { id: "reveal", label: "The Reveal", mobileLabel: "Reveal", icon: <Eye className="h-4 w-4" /> },
  { id: "roster", label: "Roster & Data", mobileLabel: "Roster", icon: <Users className="h-4 w-4" /> },
  { id: "audit", label: "Log Audit", mobileLabel: "Audit", icon: <ScanSearch className="h-4 w-4" /> },
  { id: "pricing", label: "Pricing", mobileLabel: "Pricing", icon: <Receipt className="h-4 w-4" /> },
];

export default function App() {
  const [initial] = useState(() => loadInitialWorkspace());

  const [activeTab, setActiveTab] = useState<AppTab>("reveal");
  const [agents, setAgents] = useState<Agent[]>(initial.agents);
  const [reported, setReported] = useState<ReportedEntry[]>(initial.reported);
  const [proof, setProof] = useState<ProofEntry[]>(initial.proof);
  const [audits, setAudits] = useState<AuditRun[]>(initial.audits);
  const [usage, setUsage] = useState(initial.usage);
  const [selectedTier, setSelectedTier] = useState(initial.selectedTier);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<string>(
    () => periodLabels([...initial.reported, ...initial.proof])[0] ?? ""
  );

  useEffect(() => saveAgents(agents), [agents]);
  useEffect(() => saveReported(reported), [reported]);
  useEffect(() => saveProof(proof), [proof]);
  useEffect(() => saveAudits(audits), [audits]);
  useEffect(() => saveUsage(usage), [usage]);
  useEffect(() => saveSelectedTier(selectedTier), [selectedTier]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const periods = useMemo(
    () => periodLabels([...reported, ...proof]),
    [reported, proof]
  );

  const effectivePeriod = periods.includes(selectedPeriod)
    ? selectedPeriod
    : periods[0] ?? "";

  const reveal = useMemo(
    () => computeTeamReveal(agents, reported, proof, effectivePeriod),
    [agents, reported, proof, effectivePeriod]
  );

  const handleAddAgent = (agent: Agent) => setAgents((prev) => [...prev, agent]);

  const handleRemoveAgent = (agentId: string) => {
    setAgents((prev) => prev.filter((agent) => agent.id !== agentId));
    setReported((prev) => prev.filter((entry) => entry.agentId !== agentId));
    setProof((prev) => prev.filter((entry) => entry.agentId !== agentId));
  };

  const handleAddAudit = (run: AuditRun) => {
    setAudits((prev) => [run, ...prev]);
    setUsage((prev) => ({
      auditsRun: prev.auditsRun + 1,
      totalTokens: prev.totalTokens + (run.usage?.totalTokenCount ?? 0),
    }));
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex h-14 items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 font-display text-sm font-bold text-white">
                CF
              </div>
              <div className="leading-tight">
                <div className="font-display text-sm font-bold text-slate-900">ClearField</div>
                <div className="text-[11px] text-slate-500">GBS · Nothing hidden in the field</div>
              </div>
            </div>
            <nav className="hidden md:flex items-center gap-1">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    activeTab === item.id
                      ? "bg-teal-50 text-teal-800"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </nav>
          </div>
        </div>
      </header>

      <nav className="md:hidden sticky top-14 z-10 border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-2 flex">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex-1 inline-flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition-colors ${
                activeTab === item.id ? "text-teal-800" : "text-slate-500"
              }`}
            >
              {item.icon}
              {item.mobileLabel}
            </button>
          ))}
        </div>
      </nav>

      {notice && (
        <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {notice}
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-6 pb-safe">
        {activeTab === "reveal" && (
          <RevealView
            reveal={reveal}
            periodOptions={periods}
            selectedPeriod={effectivePeriod}
            onSelectPeriod={setSelectedPeriod}
            onGoToRoster={() => setActiveTab("roster")}
          />
        )}
        {activeTab === "roster" && (
          <RosterView
            agents={agents}
            reported={reported}
            proof={proof}
            onAddAgent={handleAddAgent}
            onRemoveAgent={handleRemoveAgent}
            onAddReported={(entry) => setReported((prev) => [entry, ...prev])}
            onRemoveReported={(entryId) =>
              setReported((prev) => prev.filter((entry) => entry.id !== entryId))
            }
            onAddProof={(entry) => setProof((prev) => [entry, ...prev])}
            onRemoveProof={(entryId) => setProof((prev) => prev.filter((entry) => entry.id !== entryId))}
          />
        )}
        {activeTab === "audit" && (
          <AuditView
            agents={agents}
            audits={audits}
            onAddAudit={handleAddAudit}
            onRemoveAudit={(runId) => setAudits((prev) => prev.filter((run) => run.id !== runId))}
            onAuditError={setNotice}
          />
        )}
        {activeTab === "pricing" && (
          <PricingView
            selectedTier={selectedTier}
            onSelectTier={setSelectedTier}
            usage={usage}
            agentCount={agents.length}
            proofCount={proof.length}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-4 text-xs text-slate-500">
          ClearField — Transparency Layer for South Africa. Starter field: GBS. Data stays on your
          device; only log text you send is audited.
        </div>
      </footer>
    </div>
  );
}
