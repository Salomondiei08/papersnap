import { sanitizeText } from "@/lib/papersnap";

/**
 * Extracts raw text from a PDF buffer and normalizes whitespace.
 */
export async function extractPdfText(bytes: Uint8Array) {
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: bytes });

  try {
    const result = await parser.getText();
    const text = sanitizeText(result.text ?? "");

    if (!text) {
      throw new Error("Could not extract text from PDF.");
    }

    return text;
  } finally {
    await parser.destroy().catch(() => undefined);
  }
}
