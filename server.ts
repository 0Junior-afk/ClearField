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

interface PromptBody {
  promptId?: string;
  customQuestion?: string;
  transcript?: string;
  contextNotes?: string;
  accountName?: string;
  contactName?: string;
  researchSummary?: string;
}

interface ResearchBody {
  company?: string;
  website?: string;
  prospectRole?: string;
  focusTopic?: string;
}

interface TranscribeBody {
  audioBase64?: string;
  mimeType?: string;
}

function buildSalesPrompt(body: PromptBody): { system: string; userPrompt: string; templateSummary: string } {
  const account = body.accountName?.trim() || "the prospect's company";
  const contact = body.contactName?.trim() || "the buyer";
  const transcript = body.transcript?.trim() || "";
  const notes = body.contextNotes?.trim() || "";
  const research = body.researchSummary?.trim() || "";

  const contextBlock = [
    `Account: ${account}`,
    `Contact: ${contact}`,
    notes ? `Rep notes:\n${notes}` : "",
    research ? `Account research context:\n${research}` : "",
    `Call transcript:\n${transcript}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const system =
    "You are a concise, honest sales note assistant. Base every statement strictly on the provided transcript, notes, and research context. Never invent facts, prices, or commitments that were not stated. Use plain, direct language with clean Markdown headings and short bullets.";

  switch (body.promptId) {
    case "summary": {
      const templateSummary =
        "Summarize the call in 3 sentences, list agreed next steps with owners, and highlight any open questions.";
      return {
        system,
        templateSummary,
        userPrompt: `${templateSummary}\n\nFormat with:\n### Summary\n### Next Steps\n### Open Questions\n\n---\n${contextBlock}`,
      };
    }
    case "followup_email": {
      const templateSummary =
        "Draft a short, transparent follow-up email (under 160 words) referencing what was discussed and proposing one clear next step.";
      return {
        system,
        templateSummary,
        userPrompt: `${templateSummary}\n\nInclude a Subject line and plain, human body text without hype or buzzwords.\n\n---\n${contextBlock}`,
      };
    }
    case "objections": {
      const templateSummary =
        "List every concern, objection, or risk the buyer raised, quote their phrasing briefly, and suggest a grounded, honest response.";
      return {
        system,
        templateSummary,
        userPrompt: `${templateSummary}\n\nIf no objections were stated, say so plainly and note potential unspoken risks to clarify.\n\n---\n${contextBlock}`,
      };
    }
    case "bant_check": {
      const templateSummary =
        "Extract Budget, Authority, Need, and Timeline strictly from the call. Clearly label anything not yet discussed as 'Not covered yet'.";
      return {
        system,
        templateSummary,
        userPrompt: `${templateSummary}\n\nProvide 4 short bullet sections (Budget, Authority, Need, Timeline) plus 2 suggested questions to fill gaps.\n\n---\n${contextBlock}`,
      };
    }
    case "custom":
    default: {
      const q = body.customQuestion?.trim() || "What are the most important takeaways from this call?";
      return {
        system,
        templateSummary: q,
        userPrompt: `Answer the rep's question concisely using only the call details below:\n\nQuestion: ${q}\n\n---\n${contextBlock}`,
      };
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "25mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/ai/transcribe", async (req, res) => {
    try {
      const body = req.body as TranscribeBody;
      const audioBase64 = body.audioBase64?.trim();
      const rawMime = body.mimeType?.trim() || "audio/webm";
      const cleanMimeType = rawMime.split(";")[0] || "audio/webm";

      if (!audioBase64) {
        res.status(400).json({ error: "No audio payload provided for transcription." });
        return;
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: "gemini-3.5-transcribe",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: cleanMimeType,
                data: audioBase64,
              },
            },
            {
              text: "Transcribe this sales conversation accurately into clean text. Label speakers where distinguishable (for example, Rep: and Prospect:) and preserve all numbers, timelines, and commitments.",
            },
          ],
        },
      });

      const transcript = (response.text ?? "").trim();
      if (!transcript) {
        res.status(422).json({
          error: "Transcription returned empty text. Try speaking closer to the microphone or uploading a clearer clip.",
        });
        return;
      }

      res.json({
        transcript,
        model: "gemini-3.5-transcribe",
        usage: response.usageMetadata ?? null,
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post("/api/ai/prompt", async (req, res) => {
    try {
      const body = req.body as PromptBody;
      if (!body.transcript?.trim() && !body.contextNotes?.trim()) {
        res.status(400).json({
          error: "Add a call transcript or rep notes before running an AI prompt.",
        });
        return;
      }

      const { system, userPrompt, templateSummary } = buildSalesPrompt(body);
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
        promptUsed: templateSummary,
        model: "gemini-4-hydrogen",
        usage: response.usageMetadata ?? null,
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post("/api/ai/research", async (req, res) => {
    try {
      const body = req.body as ResearchBody;
      const company = body.company?.trim();
      if (!company) {
        res.status(400).json({ error: "Enter a company or account name to research." });
        return;
      }

      const website = body.website?.trim();
      const role = body.prospectRole?.trim();
      const focus = body.focusTopic?.trim();

      const prompt = [
        `Prepare a concise, verifiable pre-call sales research brief for: ${company}.`,
        website ? `Company website / domain: ${website}` : "",
        role ? `Prospect role / title: ${role}` : "",
        focus ? `Specific rep question / angle: ${focus}` : "",
        "",
        "Structure your response with these exact Markdown headings:",
        "### Company Snapshot",
        "(What they do, size/market, business model in 2-3 factual sentences)",
        "### Recent Updates & Signals",
        "(Up to 3 concrete recent news items, product launches, or initiatives found in search)",
        "### Likely Priorities for This Role",
        "(3 practical operational or budget priorities relevant to the prospect)",
        "### Discovery Questions",
        "(3 simple, open-ended questions the rep can ask honestly on the call)",
        "",
        "Be factual. If something is uncertain or not publicly available, say so explicitly instead of guessing.",
      ]
        .filter(Boolean)
        .join("\n");

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          systemInstruction:
            "You are a transparent B2B sales research analyst. Ground every claim in verified web results. Never invent metrics, funding figures, or quotes.",
          tools: [{ googleSearch: {} }],
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        },
      });

      const brief = (response.text ?? "").trim();
      const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const seenUrls = new Set<string>();
      const sources: Array<{ title: string; url: string }> = [];

      for (const chunk of rawChunks) {
        const web = (chunk as { web?: { uri?: string; title?: string } }).web;
        if (web?.uri && !seenUrls.has(web.uri)) {
          seenUrls.add(web.uri);
          sources.push({
            title: web.title?.trim() || web.uri,
            url: web.uri,
          });
        }
      }

      if (!brief) {
        res.status(422).json({ error: "Research returned empty content. Try refining the company name." });
        return;
      }

      res.json({
        brief,
        sources,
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
