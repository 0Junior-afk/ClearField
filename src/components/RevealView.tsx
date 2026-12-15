import { useMemo } from "react";
import { AlertTriangle, Eye, ShieldCheck, Users } from "lucide-react";
import { formatRatio } from "../lib/reveal";
import type { TeamReveal } from "../types";

interface RevealViewProps {
  reveal: TeamReveal;
  periodOptions: string[];
  selectedPeriod: string;
  onSelectPeriod: (period: string) => void;
  onGoToRoster: () => void;
}

function StatCard({
  icon,
  label,
  value,
  sub,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  tone: "hidden" | "verified" | "neutral";
}) {
  const toneClasses =
    tone === "hidden"
      ? "bg-rose-50 border-rose-200 text-rose-900"
      : tone === "verified"
        ? "bg-teal-50 border-teal-200 text-teal-900"
        : "bg-white border-slate-200 text-slate-900";
  return (
    <div className={`rounded-2xl border p-5 ${toneClasses}`}>
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide opacity-70">
        {icon}
        {label}
      </div>
      <div className="font-display text-3xl font-bold mt-2 tabular-nums">{value}</div>
      <div className="text-xs mt-1 opacity-70">{sub}</div>
    </div>
  );
}

export function RevealView({
  reveal,
  periodOptions,
  selectedPeriod,
  onSelectPeriod,
  onGoToRoster,
}: RevealViewProps) {
  const { totals, gaps, biggestHidden } = reveal;

  const rosterMessage = useMemo(() => {
    if (totals.agentCount === 0) return "Add agents and their reported numbers to run your first reveal.";
    if (totals.verifiedAgents === 0)
      return "Reported numbers exist, but nothing is verified yet. Add proof entries to reveal the gap.";
    return null;
  }, [totals.agentCount, totals.verifiedAgents]);

  return (
    <div className="space-y-6">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            The Reveal
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Reported versus verified work for <span className="font-semibold">{selectedPeriod}</span>.
            The gap is the thing that was hidden.
          </p>
        </div>
        <label className="shrink-0 space-y-1">
          <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Period
          </span>
          <select
            value={selectedPeriod}
            onChange={(event) => onSelectPeriod(event.target.value)}
            className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
          >
            {periodOptions.length === 0 && <option value="">No periods yet</option>}
            {periodOptions.map((label) => (
              <option key={label} value={label}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </section>

      {rosterMessage ? (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <Users className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-sm text-slate-600 max-w-md mx-auto">{rosterMessage}</p>
          <button
            type="button"
            onClick={onGoToRoster}
            className="mt-4 inline-flex min-h-[40px] items-center rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Open the roster
          </button>
        </section>
      ) : (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              icon={<Eye className="h-3.5 w-3.5" />}
              label="Hidden hours"
              value={String(totals.hoursGap)}
              sub={`${totals.reportedHours}h reported vs ${totals.verifiedHours}h verified`}
              tone="hidden"
            />
            <StatCard
              icon={<AlertTriangle className="h-3.5 w-3.5" />}
              label="Unverified tickets"
              value={String(totals.ticketsGap)}
              sub={`${totals.reportedTickets} reported vs ${totals.verifiedTickets} verified`}
              tone="hidden"
            />
            <StatCard
              icon={<ShieldCheck className="h-3.5 w-3.5" />}
              label="Proof ratio"
              value={formatRatio(totals.avgProofRatio)}
              sub="Verified share of reported hours"
              tone="verified"
            />
            <StatCard
              icon={<Users className="h-3.5 w-3.5" />}
              label="Agents verified"
              value={`${totals.verifiedAgents}/${totals.agentCount}`}
              sub={`Average QA pass ${totals.avgQaPassRate}%`}
              tone="neutral"
            />
          </section>

          {biggestHidden && (
            <section className="rounded-2xl border border-rose-200 bg-rose-50 p-5">
              <div className="text-xs font-semibold uppercase tracking-wide text-rose-700">
                The moment — biggest hidden item
              </div>
              <p className="mt-2 text-sm text-rose-900 leading-relaxed">
                <span className="font-display font-bold">{biggestHidden.agent.name}</span> reported{" "}
                <span className="font-mono font-semibold">
                  {biggestHidden.reportedHours}h / {biggestHidden.reportedTickets} tickets
                </span>{" "}
                but only <span className="font-mono font-semibold">
                  {biggestHidden.verifiedHours}h / {biggestHidden.verifiedTickets} tickets
                </span>{" "}
                verify — <span className="font-semibold">
                  {biggestHidden.hoursGap}h and {biggestHidden.ticketsGap} tickets are hidden
                </span>{" "}
                (QA pass {biggestHidden.avgQaPassRate}%).
              </p>
            </section>
          )}

          <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="font-display text-base font-bold text-slate-900">
                Agents ranked by what is hidden
              </h2>
            </div>
            <ul className="divide-y divide-slate-100">
              {gaps.map((gap) => (
                <li key={gap.agent.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <span className="font-display font-semibold text-slate-900">
                        {gap.agent.name}
                      </span>
                      <span className="ml-2 text-xs text-slate-500">
                        {gap.agent.role} · {gap.agent.team}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        !gap.hasProof
                          ? "bg-slate-100 text-slate-600"
                          : gap.hoursGap > 0 || gap.ticketsGap > 0
                            ? "bg-rose-100 text-rose-800"
                            : "bg-teal-100 text-teal-800"
                      }`}
                    >
                      {!gap.hasProof
                        ? "No proof yet"
                        : gap.hoursGap > 0 || gap.ticketsGap > 0
                          ? `Hidden: ${gap.hoursGap}h / ${gap.ticketsGap} tickets`
                          : "Fully verified"}
                    </span>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${gap.hasProof ? "bg-teal-600" : "bg-slate-300"}`}
                      style={{ width: `${Math.max(4, Math.round(gap.proofRatio * 100))}%` }}
                    />
                  </div>
                  <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
                    {gap.reportedHours}h reported · {gap.verifiedHours}h verified ·{" "}
                    {formatRatio(gap.proofRatio)} proven
                    {gap.hasProof ? ` · QA ${gap.avgQaPassRate}%` : ""}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
