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

  // pdf-parse v1 bundles an older pdf.js build that emits DEP0005 (Buffer()).
  // Suppress only that warning while parsing so logs stay readable.
  const originalEmitWarning = process.emitWarning.bind(process);
  process.emitWarning = ((warning: unknown, ...args: unknown[]) => {
    const codeFromArgs = typeof args[0] === "string" ? args[0] : undefined;
    const codeFromWarning =
      typeof warning === "object" &&
      warning !== null &&
      "code" in warning &&
      typeof (warning as { code?: unknown }).code === "string"
        ? (warning as { code: string }).code
        : undefined;

    if ((codeFromArgs ?? codeFromWarning) === "DEP0005") {
      return;
    }

    return (originalEmitWarning as (...innerArgs: unknown[]) => void)(warning, ...args);
  }) as typeof process.emitWarning;

  let result: { text?: string };
  try {
    result = await pdfParse(Buffer.from(bytes));
  } finally {
    process.emitWarning = originalEmitWarning;
  }

  const text = sanitizeText(result.text ?? "");

  if (!text) {
    throw new Error("Could not extract text from PDF.");
  }

  return text;
}
