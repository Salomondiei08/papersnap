import { z } from "zod";
import { PaperSummary, PaperSummarySchema } from "@/lib/types";

export const MAX_FILE_BYTES = 25 * 1024 * 1024;
const PDF_MAGIC_BYTES = [0x25, 0x50, 0x44, 0x46]; // %PDF

export const ProcessStorageRequestSchema = z.object({
  filename: z.string().min(1).max(255),
  storagePath: z.string().min(1).max(500),
  openaiApiKey: z.string().trim().min(20).max(300).optional(),
});

type ValidatePdfUploadInput = {
  filename: string;
  mimeType?: string;
  size: number;
  bytes: Uint8Array;
};

function isPdfMagic(bytes: Uint8Array) {
  return PDF_MAGIC_BYTES.every((value, index) => bytes[index] === value);
}

export function validatePdfUpload(input: ValidatePdfUploadInput) {
  if (!input.filename.toLowerCase().endsWith(".pdf")) {
    throw new Error("File must have a .pdf extension.");
  }

  if (input.size <= 0) {
    throw new Error("PDF file is empty.");
  }

  if (input.size > MAX_FILE_BYTES) {
    throw new Error(`PDF must be ${Math.round(MAX_FILE_BYTES / 1024 / 1024)}MB or smaller.`);
  }

  if (input.mimeType && input.mimeType !== "application/pdf") {
    // We still trust magic bytes more than client MIME, but reject obvious mismatches.
    throw new Error("Uploaded file is not a PDF.");
  }

  if (input.bytes.byteLength < 4 || !isPdfMagic(input.bytes)) {
    throw new Error("File content is not a valid PDF (missing %PDF header).");
  }
}

export function sanitizeText(value: string) {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function limitList(items: string[], min: number, max: number, fallback: string) {
  const cleaned = items
    .map((item) => sanitizeText(item))
    .filter(Boolean)
    .slice(0, max);

  while (cleaned.length < min) {
    cleaned.push(fallback);
  }

  return cleaned;
}

function padToExact(items: string[], count: number, fallback: string) {
  const cleaned = items.map(sanitizeText).filter(Boolean).slice(0, count);
  while (cleaned.length < count) {
    cleaned.push(fallback);
  }
  return cleaned;
}

export function normalizePaperSummary(raw: unknown): PaperSummary {
  const parsed = PaperSummarySchema.safeParse(raw);
  const source = parsed.success ? parsed.data : (raw as Partial<PaperSummary>);

  const normalized: PaperSummary = {
    summary_bullets: padToExact(
      Array.isArray(source?.summary_bullets) ? source.summary_bullets : [],
      10,
      "Uncertain: the paper text did not provide enough detail to summarize this point confidently.",
    ),
    contributions: limitList(
      Array.isArray(source?.contributions) ? source.contributions : [],
      3,
      7,
      "Uncertain: contribution not clearly supported by the extracted text.",
    ),
    limitations: limitList(
      Array.isArray(source?.limitations) ? source.limitations : [],
      3,
      7,
      "Uncertain: limitation or risk not clearly stated in the extracted text.",
    ),
    glossary: (Array.isArray(source?.glossary) ? source.glossary : [])
      .map((entry) => ({
        term: sanitizeText(String(entry?.term ?? "")),
        definition: sanitizeText(String(entry?.definition ?? "")),
      }))
      .filter((entry) => entry.term && entry.definition)
      .slice(0, 15),
    slide_outline: (Array.isArray(source?.slide_outline) ? source.slide_outline : [])
      .map((slide) => ({
        slide_title: sanitizeText(String(slide?.slide_title ?? "")),
        bullets: padToExact(
          Array.isArray(slide?.bullets) ? slide.bullets : [],
          2,
          "Uncertain: missing details in extracted text.",
        ).slice(0, 5),
      }))
      .filter((slide) => slide.slide_title)
      .slice(0, 5),
  };

  while (normalized.glossary.length < 8) {
    normalized.glossary.push({
      term: `Term ${normalized.glossary.length + 1}`,
      definition:
        "Uncertain: this concept was not clearly defined in the extracted text.",
    });
  }

  const requiredSlides = [
    "Title",
    "Problem",
    "Method",
    "Results",
    "Takeaways",
  ];

  normalized.slide_outline = requiredSlides.map((requiredTitle, index) => {
    const existing = normalized.slide_outline[index];
    return {
      slide_title: requiredTitle,
      bullets:
        existing?.bullets?.length >= 2
          ? existing.bullets.slice(0, 5)
          : [
              "Uncertain: missing details in extracted text.",
              "Use the paper PDF to confirm specifics before presenting.",
            ],
    };
  });

  return normalized;
}

export function preparePaperTextForPrompt(text: string) {
  const cleaned = sanitizeText(text);
  if (cleaned.length <= 140_000) {
    return cleaned;
  }

  // Keep beginning/middle/end to preserve setup, methods, and conclusions.
  const first = cleaned.slice(0, 65_000);
  const middleStart = Math.max(0, Math.floor(cleaned.length / 2) - 20_000);
  const middle = cleaned.slice(middleStart, middleStart + 40_000);
  const last = cleaned.slice(-35_000);

  return `${first}\n\n[TRUNCATED FOR TOKEN LIMITS]\n\n${middle}\n\n[TRUNCATED FOR TOKEN LIMITS]\n\n${last}`;
}

export function generateShareSlug() {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 12);
}
