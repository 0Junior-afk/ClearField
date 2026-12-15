import type { Agent, AgentGap, ProofEntry, ReportedEntry, TeamReveal } from "../types";

export function makeId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}${random}`;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function periodLabels(entries: Array<{ periodLabel: string }>): string[] {
  const labels = new Set(entries.map((entry) => entry.periodLabel.trim()).filter(Boolean));
  return Array.from(labels).sort((a, b) => a.localeCompare(b));
}

export function computeTeamReveal(
  agents: Agent[],
  reported: ReportedEntry[],
  proof: ProofEntry[],
  periodLabel: string
): TeamReveal {
  const periodReported = reported.filter((entry) => entry.periodLabel === periodLabel);
  const periodProof = proof.filter((entry) => entry.periodLabel === periodLabel);

  const gaps: AgentGap[] = agents.map((agent) => {
    const agentReported = periodReported.filter((entry) => entry.agentId === agent.id);
    const agentProof = periodProof.filter((entry) => entry.agentId === agent.id);

    const reportedHours = agentReported.reduce((sum, entry) => sum + (entry.reportedHours || 0), 0);
    const reportedTickets = agentReported.reduce((sum, entry) => sum + (entry.reportedTickets || 0), 0);
    const verifiedHours = agentProof.reduce((sum, entry) => sum + (entry.verifiedHours || 0), 0);
    const verifiedTickets = agentProof.reduce((sum, entry) => sum + (entry.verifiedTickets || 0), 0);
    const qaValues = agentProof.map((entry) => entry.qaPassRate).filter((value) => value >= 0);
    const avgQaPassRate = qaValues.length
      ? round1(qaValues.reduce((sum, value) => sum + value, 0) / qaValues.length)
      : 0;

    const hoursGap = round1(Math.max(0, reportedHours - verifiedHours));
    const ticketsGap = Math.max(0, reportedTickets - verifiedTickets);
    const proofRatio =
      reportedHours > 0 ? round1(Math.min(1, verifiedHours / reportedHours)) : agentProof.length ? 1 : 0;

    return {
      agent,
      reportedHours: round1(reportedHours),
      verifiedHours: round1(verifiedHours),
      reportedTickets,
      verifiedTickets,
      hoursGap,
      ticketsGap,
      avgQaPassRate,
      proofRatio,
      hasProof: agentProof.length > 0,
    };
  });

  gaps.sort((a, b) => {
    if (a.hasProof !== b.hasProof) return a.hasProof ? 1 : -1;
    const aHidden = a.hoursGap + a.ticketsGap * 0.25;
    const bHidden = b.hoursGap + b.ticketsGap * 0.25;
    return bHidden - aHidden;
  });

  const totals = gaps.reduce(
    (acc, gap) => ({
      reportedHours: acc.reportedHours + gap.reportedHours,
      verifiedHours: acc.verifiedHours + gap.verifiedHours,
      reportedTickets: acc.reportedTickets + gap.reportedTickets,
      verifiedTickets: acc.verifiedTickets + gap.verifiedTickets,
      hoursGap: acc.hoursGap + gap.hoursGap,
      ticketsGap: acc.ticketsGap + gap.ticketsGap,
    }),
    {
      reportedHours: 0,
      verifiedHours: 0,
      reportedTickets: 0,
      verifiedTickets: 0,
      hoursGap: 0,
      ticketsGap: 0,
    }
  );

  const verifiedAgents = gaps.filter((gap) => gap.hasProof).length;
  const withProof = gaps.filter((gap) => gap.hasProof && gap.reportedHours > 0);

  return {
    periodLabel,
    gaps,
    totals: {
      ...totals,
      reportedHours: round1(totals.reportedHours),
      verifiedHours: round1(totals.verifiedHours),
      hoursGap: round1(totals.hoursGap),
      avgProofRatio: withProof.length
        ? round1(withProof.reduce((sum, gap) => sum + gap.proofRatio, 0) / withProof.length)
        : 0,
      avgQaPassRate: withProof.length
        ? round1(withProof.reduce((sum, gap) => sum + gap.avgQaPassRate, 0) / withProof.length)
        : 0,
      verifiedAgents,
      agentCount: agents.length,
    },
    biggestHidden: gaps.find((gap) => gap.hasProof && (gap.hoursGap > 0 || gap.ticketsGap > 0)) ?? null,
  };
}

export function formatRatio(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}
