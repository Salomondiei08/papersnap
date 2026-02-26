import { sanitizeText } from "@/lib/papersnap";

/**
 * Extracts raw text from a PDF buffer and normalizes whitespace.
 */
export async function extractPdfText(bytes: Uint8Array) {
  const pdfParseModule = (await import(
    // Import internal parser directly to avoid pdf-parse v1 entrypoint debug code
    "pdf-parse/lib/pdf-parse.js"
  )) as unknown as {
    default?: (buffer: Buffer | Uint8Array) => Promise<{ text?: string }>;
  };
  const pdfParse = pdfParseModule.default;

  if (typeof pdfParse !== "function") {
    throw new Error("pdf-parse failed to load.");
  }

  const result = await pdfParse(Buffer.from(bytes));
  const text = sanitizeText(result.text ?? "");

  if (!text) {
    throw new Error("Could not extract text from PDF.");
  }

  return text;
}
