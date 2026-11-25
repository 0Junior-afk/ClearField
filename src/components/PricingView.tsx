import React, { useMemo, useState } from "react";
import { Check, ShieldCheck } from "lucide-react";
import { PRICING_COMMITMENTS, PRICING_TIERS } from "../data/presets";
import { formatDuration } from "../lib/audioDb";
import type { BillingCycle, PricingTier, UsageStats } from "../types";

interface PricingViewProps {
  selectedTier: PricingTier["id"];
  onSelectTier: (tier: PricingTier["id"]) => void;
  usage: UsageStats;
  totalCallsCount: number;
  totalBriefsCount: number;
}

export function PricingView({
  selectedTier,
  onSelectTier,
  usage,
  totalCallsCount,
  totalBriefsCount,
}: PricingViewProps) {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");
  const [estHours, setEstHours] = useState(20);
  const [estBriefs, setEstBriefs] = useState(40);
  const [estSeats, setEstSeats] = useState(1);

  const estimate = useMemo(() => {
    let recommended: PricingTier = PRICING_TIERS[0];
    if (estSeats > 1 || estHours > 60 || estBriefs > 150) {
      recommended = PRICING_TIERS[2];
    } else if (estHours > 5 || estBriefs > 10) {
      recommended = PRICING_TIERS[1];
    }

    const unitPrice =
      billingCycle === "annual"
        ? recommended.annualMonthlyPrice
        : recommended.monthlyPrice;
    const seatsCount = recommended.id === "team" ? estSeats : 1;
    const totalMonthly = unitPrice * seatsCount;

    // Transparent underlying pass-through cost estimate for clarity
    const transcriptionCost = Number((estHours * 0.36).toFixed(2));
    const searchBriefCost = Number((estBriefs * 0.03).toFixed(2));

    return {
      recommended,
      totalMonthly,
      seatsCount,
      transcriptionCost,
      searchBriefCost,
    };
  }, [billingCycle, estBriefs, estHours, estSeats]);

  return (
    <div className="space-y-8">
      {/* Header + Monthly/Annual Switcher */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Simple, Transparent Pricing
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Every limit is stated upfront. Read-only manager seats are free, and you can export all audio and transcripts anytime for $0.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit shrink-0">
          <button
            type="button"
            onClick={() => setBillingCycle("monthly")}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              billingCycle === "monthly"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Monthly Billing
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle("annual")}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              billingCycle === "annual"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Annual (20% Off)
          </button>
        </div>
      </section>

      {/* 3 Plan Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        {PRICING_TIERS.map((tier) => {
          const isSelected = selectedTier === tier.id;
          const activePrice =
            billingCycle === "annual" ? tier.annualMonthlyPrice : tier.monthlyPrice;
          const annualTotal = activePrice * 12;

          return (
            <article
              key={tier.id}
              className={`rounded-2xl p-6 flex flex-col justify-between gap-6 border transition-colors ${
                tier.highlight
                  ? "bg-white border-teal-700 ring-1 ring-teal-700/15"
                  : "bg-white border-slate-200"
              }`}
            >
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      {tier.name}
                    </h2>
                    {tier.highlight && (
                      <span className="text-xs font-semibold text-teal-700">
                        Most popular
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {tier.audience}
                  </p>
                </div>

                <div className="pb-4 border-b border-slate-100">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-3xl font-bold text-slate-900 tabular-nums">
                      ${activePrice}
                    </span>
                    <span className="text-xs text-slate-500">{tier.unitLabel}</span>
                  </div>
                  <p className="text-xs text-slate-500 font-mono mt-1">
                    {activePrice === 0
                      ? "No credit card required"
                      : billingCycle === "annual"
                      ? `Billed $${annualTotal}/year (save $${(tier.monthlyPrice - tier.annualMonthlyPrice) * 12}/yr)`
                      : "Cancel anytime, prorated refunds"}
                  </p>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{tier.summary}</p>

                <dl className="space-y-2.5 text-xs pt-1">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Recording</dt>
                    <dd className="font-mono font-medium text-slate-900 text-right">
                      {tier.limits.recordingHours}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">AI prompts</dt>
                    <dd className="font-mono font-medium text-slate-900 text-right">
                      {tier.limits.aiPrompts}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Web research</dt>
                    <dd className="font-mono font-medium text-slate-900 text-right">
                      {tier.limits.researchBriefs}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Retention</dt>
                    <dd className="font-medium text-slate-800 text-right">
                      {tier.limits.retention}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Export</dt>
                    <dd className="font-medium text-slate-800 text-right">
                      {tier.limits.exportAccess}
                    </dd>
                  </div>
                </dl>
              </div>

              <button
                type="button"
                onClick={() => onSelectTier(tier.id)}
                className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                  isSelected
                    ? "bg-slate-900 text-white"
                    : tier.highlight
                    ? "bg-teal-700 hover:bg-teal-600 text-white"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-900"
                }`}
              >
                {isSelected ? (
                  <>
                    <Check className="w-4 h-4" />
                    Selected Plan
                  </>
                ) : (
                  `Choose ${tier.name}`
                )}
              </button>
            </article>
          );
        })}
      </section>

      {/* Interactive Cost & Usage Calculator + Local Workspace Ledger */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Interactive Monthly Cost Estimator
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Slide to match your monthly call volume and see exact pricing with zero hidden fees.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="est-hours" className="font-medium text-slate-700">
                  Recorded call hours / month
                </label>
                <span className="font-mono font-semibold text-slate-900">{estHours} hrs</span>
              </div>
              <input
                id="est-hours"
                type="range"
                min={1}
                max={120}
                value={estHours}
                onChange={(e) => setEstHours(Number(e.target.value))}
                className="w-full accent-teal-700"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="est-briefs" className="font-medium text-slate-700">
                  Web-grounded research briefs / month
                </label>
                <span className="font-mono font-semibold text-slate-900">{estBriefs} briefs</span>
              </div>
              <input
                id="est-briefs"
                type="range"
                min={0}
                max={250}
                step={5}
                value={estBriefs}
                onChange={(e) => setEstBriefs(Number(e.target.value))}
                className="w-full accent-teal-700"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="est-seats" className="font-medium text-slate-700">
                  Active recording reps (read-only managers are free)
                </label>
                <span className="font-mono font-semibold text-slate-900">
                  {estSeats} {estSeats === 1 ? "rep" : "reps"}
                </span>
              </div>
              <input
                id="est-seats"
                type="range"
                min={1}
                max={20}
                value={estSeats}
                onChange={(e) => setEstSeats(Number(e.target.value))}
                className="w-full accent-teal-700"
              />
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium text-slate-600">
                Recommended: <strong className="text-slate-900">{estimate.recommended.name}</strong> ({estimate.seatsCount} {estimate.seatsCount === 1 ? "seat" : "seats"})
              </span>
              <span className="font-mono text-2xl font-bold text-teal-700 tabular-nums">
                ${estimate.totalMonthly}/mo
              </span>
            </div>
            <p className="text-xs text-slate-500 font-mono">
              Includes ~${estimate.transcriptionCost} speech compute + ~${estimate.searchBriefCost} live search grounding + encrypted local/cloud storage.
            </p>
          </div>
        </div>

        {/* Workspace Usage & Plain-Language Guarantees */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Your Current Workspace Usage
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Live figures stored on this device so you always know what you have used.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="border border-slate-200 rounded-xl p-3.5">
              <div className="text-xs text-slate-500">Audio recorded</div>
              <div className="font-mono text-xl font-bold text-slate-900 mt-1 tabular-nums">
                {formatDuration(usage.recordedSeconds)}
              </div>
            </div>
            <div className="border border-slate-200 rounded-xl p-3.5">
              <div className="text-xs text-slate-500">Saved calls / briefs</div>
              <div className="font-mono text-xl font-bold text-slate-900 mt-1 tabular-nums">
                {totalCallsCount} / {totalBriefsCount}
              </div>
            </div>
            <div className="border border-slate-200 rounded-xl p-3.5">
              <div className="text-xs text-slate-500">AI prompts run</div>
              <div className="font-mono text-xl font-bold text-slate-900 mt-1 tabular-nums">
                {usage.aiPromptsRun}
              </div>
            </div>
            <div className="border border-slate-200 rounded-xl p-3.5">
              <div className="text-xs text-slate-500">AI tokens used</div>
              <div className="font-mono text-xl font-bold text-slate-900 mt-1 tabular-nums">
                {usage.totalTokens.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
              <ShieldCheck className="w-4 h-4 text-teal-700" />
              <span>Transparent Billing Commitments</span>
            </div>
            <ul className="space-y-2.5">
              {PRICING_COMMITMENTS.map((item) => (
                <li key={item.title} className="text-xs leading-relaxed">
                  <span className="font-semibold text-slate-900">{item.title}: </span>
                  <span className="text-slate-600">{item.detail}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
