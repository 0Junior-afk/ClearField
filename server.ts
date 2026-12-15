import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error(
      "GEMINI_API_KEY is not configured. Add a valid key in Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes("gemini_api_key is not configured")) {
    return { status: 400, message: raw };
  }
  if (lower.includes("api_key_invalid") || lower.includes("permission_denied") || lower.includes("403")) {
    return {
      status: 403,
      message:
        "Gemini API access denied or key invalid. Please verify your API key in Settings > Secrets.",
    };
  }
  if (lower.includes("resource_exhausted") || lower.includes("429")) {
    return {
      status: 429,
      message:
        "Gemini API rate limit or quota reached. Please wait a moment or check your billing tier in Settings > Secrets.",
    };
  }
  if (lower.includes("not_found") || lower.includes("404")) {
    return {
      status: 404,
      message: "Requested Gemini model was not found or is unavailable.",
    };
  }
  return { status: 500, message: raw || "Unexpected AI service error." };
}

interface AuditBody {
  agentName?: string;
  periodLabel?: string;
  rawLog?: string;
}

function buildAuditPrompt(body: AuditBody): { system: string; userPrompt: string } {
  const agent = body.agentName?.trim() || "the agent";
  const period = body.periodLabel?.trim() || "the reviewed period";
  const rawLog = body.rawLog?.trim() || "";

  const system =
    "You are a strict GBS proof-of-work auditor for ClearField. Your only job is to reveal what is hidden: work that was reported but cannot be verified. Base every statement strictly on the provided log. Never invent facts, numbers, or conclusions. If the log does not contain enough evidence to judge something, say so explicitly instead of guessing.";

  const userPrompt = [
    `Audit the following raw activity log for ${agent}, period: ${period}.`,
    "",
    "Respond in Markdown with exactly these sections:",
    "### Proof-of-Work Score",
    "(A single percentage of logged/reported activity backed by verifiable evidence in the log, with a one-line justification. If verification is impossible from this log alone, state that and give a confidence-based estimate clearly labeled as an estimate.)",
    "### What is hidden",
    "(Bulleted list of every discrepancy: unverified hours, duplicate or inflated ticket counts, gaps between logged time and activity, missing evidence. Quantify each item using only numbers present in the log. Use **bold** for the hidden quantities. If nothing is hidden, say so plainly.)",
    "### Verified output",
    "(What the log does support, stated factually.)",
    "### Recommended verification",
    "(Numbered, concrete next checks a team lead can run to close the gap.)",
    "",
    "Raw log:",
    rawLog,
  ].join("\n");

  return { system, userPrompt };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "25mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/ai/audit", async (req, res) => {
    try {
      const body = req.body as AuditBody;
      if (!body.rawLog?.trim()) {
        res.status(400).json({ error: "Paste a raw activity log before running an audit." });
        return;
      }

      const { system, userPrompt } = buildAuditPrompt(body);
      const ai = getAiClient();

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: userPrompt,
        config: {
          systemInstruction: system,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const output = (response.text ?? "").trim();
      if (!output) {
        res.status(422).json({ error: "The model returned an empty response. Please try again." });
        return;
      }

      res.json({
        output,
        model: "gemini-4-hydrogen",
        usage: response.usageMetadata ?? null,
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ClearField server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
