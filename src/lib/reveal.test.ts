import { describe, expect, test } from "bun:test";
import { computeTeamReveal, formatRatio, periodLabels } from "./reveal";
import type { Agent, ProofEntry, ReportedEntry } from "../types";

const agent = (id: string, name = id): Agent => ({
  id,
  name,
  team: "Team A",
  role: "Agent",
  createdAt: "2025-03-10T08:00:00.000Z",
});

const reported = (
  agentId: string,
  periodLabel: string,
  reportedHours: number,
  reportedTickets: number
): ReportedEntry => ({
  id: `rep_${agentId}_${reportedHours}`,
  agentId,
  periodLabel,
  reportedHours,
  reportedTickets,
  note: "",
  createdAt: "2025-03-21T16:00:00.000Z",
});

const proof = (
  agentId: string,
  periodLabel: string,
  verifiedHours: number,
  verifiedTickets: number,
  qaPassRate = 90
): ProofEntry => ({
  id: `proof_${agentId}_${verifiedHours}`,
  agentId,
  periodLabel,
  verifiedHours,
  verifiedTickets,
  qaPassRate,
  evidenceNote: "",
  createdAt: "2025-03-22T09:00:00.000Z",
});

describe("periodLabels", () => {
  test("collects unique, sorted period labels", () => {
    expect(periodLabels([{ periodLabel: "Week 12" }, { periodLabel: "Week 10" }, { periodLabel: "Week 12" }])).toEqual([
      "Week 10",
      "Week 12",
    ]);
  });

  test("ignores blank labels", () => {
    expect(periodLabels([{ periodLabel: "  " }, { periodLabel: "Week 1" }])).toEqual(["Week 1"]);
  });
});

describe("computeTeamReveal", () => {
  test("computes the gap between reported and verified work", () => {
    const reveal = computeTeamReveal(
      [agent("a")],
      [reported("a", "Week 12", 45, 120)],
      [proof("a", "Week 12", 33, 74)],
      "Week 12"
    );

    expect(reveal.totals.hoursGap).toBe(12);
    expect(reveal.totals.ticketsGap).toBe(46);
    expect(reveal.gaps[0].proofRatio).toBe(0.7);
    expect(reveal.biggestHidden?.agent.id).toBe("a");
  });

  test("ignores entries from other periods", () => {
    const reveal = computeTeamReveal(
      [agent("a")],
      [reported("a", "Week 11", 45, 120)],
      [proof("a", "Week 12", 45, 120)],
      "Week 12"
    );

    expect(reveal.totals.reportedHours).toBe(0);
    expect(reveal.totals.verifiedHours).toBe(45);
    expect(reveal.gaps[0].hasProof).toBe(true);
    expect(reveal.gaps[0].proofRatio).toBe(1);
  });

  test("flags agents with no proof and ranks them first", () => {
    const reveal = computeTeamReveal(
      [agent("verified"), agent("unverified")],
      [reported("verified", "Week 12", 40, 100), reported("unverified", "Week 12", 10, 5)],
      [proof("verified", "Week 12", 40, 100)],
      "Week 12"
    );

    expect(reveal.gaps[0].agent.id).toBe("unverified");
    expect(reveal.gaps[0].hasProof).toBe(false);
    expect(reveal.biggestHidden).toBeNull();
    expect(reveal.totals.verifiedAgents).toBe(1);
  });

  test("never returns a negative gap", () => {
    const reveal = computeTeamReveal(
      [agent("a")],
      [reported("a", "Week 12", 30, 50)],
      [proof("a", "Week 12", 40, 60)],
      "Week 12"
    );

    expect(reveal.totals.hoursGap).toBe(0);
    expect(reveal.totals.ticketsGap).toBe(0);
    expect(reveal.biggestHidden).toBeNull();
  });

  test("aggregates multiple entries per agent", () => {
    const reveal = computeTeamReveal(
      [agent("a")],
      [reported("a", "Week 12", 20, 50), reported("a", "Week 12", 25, 70)],
      [proof("a", "Week 12", 18, 48, 80), proof("a", "Week 12", 20, 55, 100)],
      "Week 12"
    );

    expect(reveal.gaps[0].reportedHours).toBe(45);
    expect(reveal.gaps[0].verifiedHours).toBe(38);
    expect(reveal.gaps[0].avgQaPassRate).toBe(90);
    expect(reveal.totals.hoursGap).toBe(7);
  });
});

describe("formatRatio", () => {
  test("renders as a percentage", () => {
    expect(formatRatio(0.733)).toBe("73%");
    expect(formatRatio(0)).toBe("0%");
    expect(formatRatio(1)).toBe("100%");
  });
});
