# ClearField

**Transparency Layer for South Africa — Nothing hidden in the field.**

ClearField shows the one thing that is hidden in any field. This MVP starts with **one** starter field, per the project directive: **GBS** — hidden agent performance and hidden proof of work.

## What it does

| View | The reveal |
|---|---|
| **The Reveal** | Reported vs verified work per period: hidden hours, unverified tickets, proof ratio, and the biggest hidden item, called out |
| **Roster & Data** | Agents plus two evidence streams — *reported* entries (timesheet/dashboard claims) and *proof* entries (verified sampling) |
| **Log Audit** | Paste raw activity logs; Gemini separates verifiable output from ghost hours, duplicate closures, and unverified claims |
| **Pricing** | Squad (free) / Ops / Enterprise tiers in Rand, with a usage-based recommendation |

All operational data stays in the browser (localStorage). Only log text you explicitly send leaves the device, for the AI audit.

## Tech stack

React 19 + TypeScript + Vite + Tailwind CSS 4, Express server, Gemini API (`@google/genai`) server-side only.

## Getting started

Requires [bun](https://bun.sh) (npm's resolver currently conflicts with the vite/esbuild peer ranges — see the checked-in `bun.lock`) and Node ≥ 22.18 for `node server.ts`.

```bash
bun install
npm run dev        # dev server on http://localhost:3000
```

### AI audit

The Log Audit needs a Gemini API key. Copy `.env.example` to `.env` and set `GEMINI_API_KEY`. Without it, every other view works and the audit endpoint returns a clear error.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Express + Vite dev server (port 3000) |
| `npm run build` | Production client build into `dist/` |
| `npm start` | Runs `node server.ts` serving `dist/` — **run `npm run build` first** |
| `npm run lint` | TypeScript check (`tsc --noEmit`) |
| `npm test` | Unit tests for the reveal/gap logic (bun test) |

## Project layout

```
server.ts               Express API (/api/health, /api/ai/audit) + static serving
src/lib/reveal.ts       Pure reported-vs-verified gap computation
src/lib/storage.ts      localStorage persistence (keys: clearfield_gbs_*)
src/components/         RevealView, RosterView, AuditView, PricingView, MarkdownView
src/data/presets.ts     Sample data, periods, pricing tiers
```
