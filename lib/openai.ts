import OpenAI from "openai";
import { normalizePaperSummary, preparePaperTextForPrompt } from "@/lib/papersnap";
import { PaperSummary } from "@/lib/types";

const MODEL = process.env.OPENAI_MODEL || "gpt-4.1-mini";

const summarySchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "summary_bullets",
    "contributions",
    "limitations",
    "glossary",
    "slide_outline",
  ],
  properties: {
    summary_bullets: {
      type: "array",
      minItems: 10,
      maxItems: 10,
      items: { type: "string" },
    },
    contributions: {
      type: "array",
      minItems: 3,
      maxItems: 7,
      items: { type: "string" },
    },
    limitations: {
      type: "array",
      minItems: 3,
      maxItems: 7,
      items: { type: "string" },
    },
    glossary: {
      type: "array",
      minItems: 8,
      maxItems: 15,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["term", "definition"],
        properties: {
          term: { type: "string" },
          definition: { type: "string" },
        },
      },
    },
    slide_outline: {
      type: "array",
      minItems: 5,
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["slide_title", "bullets"],
        properties: {
          slide_title: { type: "string" },
          bullets: {
            type: "array",
            minItems: 2,
            maxItems: 5,
            items: { type: "string" },
          },
        },
      },
    },
  },
} as const;

function getOpenAIClient(apiKeyOverride?: string) {
  const apiKey = apiKeyOverride || process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OpenAI API key is missing. Add it in the UI or set OPENAI_API_KEY.");
  }

  return new OpenAI({ apiKey });
}

/**
 * Generates a single structured summary object for the extracted paper text.
 */
export async function generatePaperSummary(
  extractedText: string,
  options?: { apiKeyOverride?: string },
): Promise<PaperSummary> {
  const client = getOpenAIClient(options?.apiKeyOverride);
  const paperText = preparePaperTextForPrompt(extractedText);

  const response = await client.responses.create({
    model: MODEL,
    temperature: 0.2,
    text: {
      format: {
        type: "json_schema",
        name: "paper_snap_summary",
        strict: true,
        schema: summarySchema,
      },
      verbosity: "medium",
    },
    input: [
      {
        role: "system",
        content: [
          {
            type: "input_text",
            text: [
              "You summarize research papers for non-experts.",
              "Be faithful to the paper.",
              "If the text is missing, ambiguous, or incomplete, say uncertain.",
              "Avoid hallucinations and speculation.",
              "Use simple language.",
              "Do not include markdown formatting.",
              "For slide_outline, return exactly 5 slides in this order: Title, Problem, Method, Results, Takeaways.",
            ].join(" "),
          },
        ],
      },
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text: `Extracted paper text:\n\n${paperText}`,
          },
        ],
      },
    ],
  });

  if (!response.output_text) {
    throw new Error("LLM did not return a structured summary.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(response.output_text);
  } catch {
    throw new Error("LLM returned invalid JSON.");
  }

  return normalizePaperSummary(parsed);
}
