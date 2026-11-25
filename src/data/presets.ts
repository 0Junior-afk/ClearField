import type { CallRecord, PricingTier, PromptPreset, ResearchBrief } from "../types";

export const DEFAULT_DISCLOSURE_SCRIPT =
  "Hi — before we dive in, I'd like to record this call so I can focus on our conversation instead of taking notes. Is that okay with you?";

export const SIMPLE_PROMPTS: PromptPreset[] = [
  {
    id: "summary",
    label: "Call Summary & Next Steps",
    shortDesc: "3-sentence recap, agreed owners, and open questions.",
    promptPreview:
      "Summarize the call in 3 sentences, list agreed next steps with owners, and highlight any open questions.",
  },
  {
    id: "followup_email",
    label: "Draft Follow-Up Email",
    shortDesc: "Under 160 words, plain tone, tied to what was discussed.",
    promptPreview:
      "Draft a short, transparent follow-up email (under 160 words) referencing what was discussed and proposing one clear next step.",
  },
  {
    id: "objections",
    label: "Objections & Concerns",
    shortDesc: "Spots buyer pushback and gives an honest response angle.",
    promptPreview:
      "List every concern, objection, or risk the buyer raised, quote their phrasing briefly, and suggest a grounded, honest response.",
  },
  {
    id: "bant_check",
    label: "BANT & Missing Info",
    shortDesc: "Extracts Budget, Authority, Need, Timeline without guessing.",
    promptPreview:
      "Extract Budget, Authority, Need, and Timeline strictly from the call. Clearly label anything not yet discussed as 'Not covered yet'.",
  },
];

export const PRICING_TIERS: PricingTier[] = [
  {
    id: "solo",
    name: "Solo Rep",
    audience: "For individual field & desk reps testing transparent workflows",
    monthlyPrice: 0,
    annualMonthlyPrice: 0,
    unitLabel: "Forever free",
    summary: "Everything needed to record with disclosure, transcribe, and run daily prompts.",
    limits: {
      recordingHours: "5 hours / month",
      aiPrompts: "40 prompt runs / month",
      researchBriefs: "10 web-grounded briefs / month",
      retention: "On-device + 90-day archive",
      exportAccess: "Full audio, TXT & JSON export ($0)",
    },
  },
  {
    id: "pro",
    name: "Field Pro",
    audience: "For active account executives on the road and on calls",
    monthlyPrice: 19,
    annualMonthlyPrice: 15,
    unitLabel: "per user / month",
    highlight: true,
    summary: "Generous recording, live Google-grounded research, and instant Android sync.",
    limits: {
      recordingHours: "60 hours / month",
      aiPrompts: "600 prompt runs / month",
      researchBriefs: "150 web-grounded briefs / month",
      retention: "Unlimited local + 3-year cloud backup",
      exportAccess: "Full audio, TXT, Markdown & CRM webhook",
    },
  },
  {
    id: "team",
    name: "Sales Team",
    audience: "For transparent sales pods sharing call notes & briefs",
    monthlyPrice: 39,
    annualMonthlyPrice: 31,
    unitLabel: "per active rep / month",
    summary: "Shared call library, consent audit logs, and free read-only manager seats.",
    limits: {
      recordingHours: "150 hours / rep / month",
      aiPrompts: "2,000 prompt runs / rep / month",
      researchBriefs: "400 web-grounded briefs / rep / month",
      retention: "7-year compliance archive + audit log",
      exportAccess: "Full export + read-only manager seats free",
    },
  },
];

export const PRICING_COMMITMENTS: Array<{ title: string; detail: string }> = [
  {
    title: "No hidden per-minute overage surprises",
    detail:
      "If you approach your monthly hours, we notify you at 80% and 100%. Additional transcription is billed at pass-through cost ($0.40/hr) only if you opt in.",
  },
  {
    title: "Zero model training on your customer calls",
    detail:
      "Your audio recordings, transcripts, and prospect briefs remain private to your workspace and are never used to train external AI models.",
  },
  {
    title: "Free read-only observer seats",
    detail:
      "Sales managers, founders, or solutions engineers reviewing shared transcripts never count as paid seats.",
  },
  {
    title: "Leave anytime with 1-click export",
    detail:
      "Download every audio file, transcript, consent timestamp, and research brief in open JSON or plain text at zero cost.",
  },
];

export const SAMPLE_RESEARCH: ResearchBrief[] = [
  {
    id: "sample-research-1",
    company: "Northstar Cold Chain Logistics",
    website: "northstarcoldchain.example",
    prospectRole: "VP of Fleet Operations",
    focusTopic: "Reducing refrigerated trailer idle fuel and compliance logging friction",
    createdAt: "2026-11-24T14:20:00.000Z",
    model: "gemini-4-hydrogen",
    usage: null,
    isExample: true,
    brief: `### Company Snapshot
Northstar Cold Chain Logistics operates a regional fleet of temperature-controlled trucks serving grocery distributors and specialty food producers across the Pacific Northwest.

### Recent Updates & Signals
- Expanding cross-dock depot capacity in Tacoma ahead of Q1 produce contracts.
- Facing tighter FSMA cold-chain documentation audits from national retail grocers.
- Drivers have reported frustration with multi-step tablet check-ins at loading bays.

### Likely Priorities for This Role
- Cutting fuel waste during dock dwell times without risking cargo spoilage.
- Simplifying driver handoff checklists on ruggedized Android tablets.
- Getting clear, predictable per-truck pricing with zero surprise hardware fees.

### Discovery Questions
- How are drivers currently logging pre-trip reefer temperatures on their Android devices?
- Where do dispatchers lose the most time when a grocer requests a temperature audit trail?
- If you piloted on 15 trucks first, what metric would prove the rollout paid for itself?`,
    sources: [],
  },
];

export const SAMPLE_CALLS: CallRecord[] = [
  {
    id: "sample-call-1",
    title: "Tacoma Fleet Pilot — Discovery Call",
    accountName: "Northstar Cold Chain Logistics",
    contactName: "Elena Vance (VP Fleet Ops)",
    createdAt: "2026-11-25T09:15:00.000Z",
    durationSec: 418,
    hasAudioBlob: false,
    consentConfirmed: true,
    consentScriptRead: true,
    disclosureTimestamp: "2026-11-25T09:15:12.000Z",
    linkedResearchId: "sample-research-1",
    notes: "Met Elena right after their morning dispatch standup. Android tablet simplicity is top priority.",
    isExample: true,
    transcript: `Rep: Hi Elena — before we dive in, I'd like to record this call so I can focus on our conversation instead of taking notes. Is that okay with you?
Prospect: Yes, go right ahead. I appreciate you asking first.
Rep: Thanks. I saw you are expanding the Tacoma cross-dock next quarter. How are your drivers handling temperature logs on their Android tablets today?
Prospect: Honestly, it is clunky. They have to switch between two apps at the loading bay, and when cell signal drops inside the metal dock, entries get lost. Dispatch spends three hours every Friday chasing missing logs for grocer audits.
Rep: Three hours every Friday adds up quickly. When you look at fixing that before Q1, what does your timeline and budget look like?
Prospect: We want to run a 15-truck pilot starting January 10. I can approve up to $600 a month on my own ops budget for a pilot, but anything over $15,000 a year needs our CFO Marcus to sign off. My main worry is hidden per-driver fees or getting locked into an annual contract if the Android app lags offline.
Rep: Totally fair. Our pilot has flat pricing with offline caching built in, and you can cancel after 30 days. Shall I send a short pilot outline and offline test checklist by Thursday afternoon?
Prospect: Yes, send that to me and copy our lead dispatcher Carlos. Let's reconnect next Tuesday at 10 AM.`,
    promptRuns: [],
  },
  {
    id: "sample-call-2",
    title: "Pacific Roasters — Pricing & Rollout Review",
    accountName: "Pacific Roasters Supply",
    contactName: "Devon Brooks (Head of Wholesale)",
    createdAt: "2026-11-23T16:40:00.000Z",
    durationSec: 285,
    hasAudioBlob: false,
    consentConfirmed: true,
    consentScriptRead: true,
    disclosureTimestamp: "2026-11-23T16:40:09.000Z",
    notes: "Field visit notes recorded in parking lot after warehouse walk-through.",
    isExample: true,
    transcript: `Rep: Thanks for walking me through the roastery, Devon. Quick check — is it alright if I record our wrap-up so I capture your rollout numbers accurately?
Prospect: Sure, no problem.
Rep: You mentioned having 8 field reps visiting cafes across Seattle and Portland. What is the biggest bottleneck right now after those visits?
Prospect: Reps jot notes in random phone apps and forget to send follow-ups until Monday. We also tried another call tool last year, and the bill doubled because every manager who logged in to read notes got charged a full seat.
Rep: That is why we keep read-only observer seats free. For 8 active field reps, you would only pay for those 8 seats, and you can export all transcripts anytime.
Prospect: Good to hear. We are wrapping up our Q4 budget freeze on December 2nd. If you send a one-page breakdown showing exact monthly vs annual numbers for 8 reps, I will review it with our COO next week.`,
    promptRuns: [],
  },
];
