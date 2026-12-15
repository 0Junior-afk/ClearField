import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import { PRICING_COMMITMENTS, PRICING_TIERS } from "../data/presets";
import type { BillingCycle, PricingTier, UsageStats } from "../types";

interface PricingViewProps {
  selectedTier: PricingTier["id"];
  onSelectTier: (tier: PricingTier["id"]) => void;
  usage: UsageStats;
  agentCount: number;
  proofCount: number;
}

export function PricingView({
  selectedTier,
  onSelectTier,
  usage,
  agentCount,
  proofCount,
}: PricingViewProps) {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");

  const estimate = useMemo(() => {
    let recommended: PricingTier = PRICING_TIERS[0];
    if (agentCount > 50) {
      recommended = PRICING_TIERS[2];
    } else if (agentCount > 5 || proofCount > 20 || usage.auditsRun > 10) {
      recommended = PRICING_TIERS[1];
    }

    const unitPrice =
      billingCycle === "annual" ? recommended.annualMonthlyPrice : recommended.monthlyPrice;
    const seats = recommended.id === "squad" ? 1 : Math.max(1, Math.ceil(agentCount / 10));
    return { recommended, unitPrice, seats, totalMonthly: unitPrice * seats };
  }, [agentCount, proofCount, usage.auditsRun, billingCycle]);

  return (
    <div className="space-y-8">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Simple, Transparent Pricing
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Every limit is stated upfront, in Rand. The reveal itself is never behind a paywall —
            if the gap is hidden, ClearField has failed.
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
            Monthly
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

      <section className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        {PRICING_TIERS.map((tier) => {
          const isSelected = selectedTier === tier.id;
          const activePrice =
            billingCycle === "annual" ? tier.annualMonthlyPrice : tier.monthlyPrice;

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
                    <h2 className="font-display text-lg font-bold text-slate-900">{tier.name}</h2>
                    {tier.highlight && (
                      <span className="text-xs font-semibold text-teal-700">Most popular</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">{tier.audience}</p>
                </div>
                <div>
                  <span className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                    {tier.monthlyPrice === 0 ? "R0" : `R${activePrice}`}
                  </span>
                  <span className="ml-1.5 text-xs text-slate-500">{tier.unitLabel}</span>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{tier.summary}</p>
                <ul className="space-y-2 text-sm text-slate-700">
                  {Object.values(tier.limits).map((limit) => (
                    <li key={limit} className="flex items-start gap-2">
                      <Check className="h-4 w-4 mt-0.5 shrink-0 text-teal-700" />
                      <span>{limit}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => onSelectTier(tier.id)}
                className={`min-h-[44px] rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                  isSelected
                    ? "bg-teal-700 text-white hover:bg-teal-800"
                    : "bg-slate-100 text-slate-900 hover:bg-slate-200"
                }`}
              >
                {isSelected ? "Selected plan" : `Choose ${tier.name}`}
              </button>
            </article>
          );
        })}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-display text-base font-bold text-slate-900">
          Your usage right now
        </h2>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          {agentCount} agent{agentCount === 1 ? "" : "s"} on the roster · {proofCount} proof
          entries · {usage.auditsRun} AI audit{usage.auditsRun === 1 ? "" : "s"} run ·{" "}
          {usage.totalTokens.toLocaleString()} tokens used. Recommended plan:{" "}
          <span className="font-semibold text-slate-900">{estimate.recommended.name}</span>
          {estimate.recommended.monthlyPrice > 0 && (
            <>
              {" "}— about{" "}
              <span className="font-semibold text-slate-900">R{estimate.totalMonthly}</span> per
              month at your current size.
            </>
          )}
        </p>
      </section>

      <section className="rounded-2xl bg-slate-900 p-6">
        <h2 className="font-display text-base font-bold text-white">Our transparency commitments</h2>
        <ul className="mt-3 space-y-2">
          {PRICING_COMMITMENTS.map((commitment) => (
            <li key={commitment} className="flex items-start gap-2 text-sm text-slate-300">
              <Check className="h-4 w-4 mt-0.5 shrink-0 text-teal-400" />
              <span>{commitment}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
