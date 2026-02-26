import { NextRequest, NextResponse } from "next/server";
import { getClientIp, isRateLimited } from "@/lib/rate-limit";
import {
  MAX_FILE_BYTES,
  ProcessStorageRequestSchema,
  validatePdfUpload,
} from "@/lib/papersnap";
import { extractPdfText } from "@/lib/pdf";
import { downloadPdfFromStorage, saveUploadedPdf } from "@/lib/storage";
import { generatePaperSummary } from "@/lib/openai";
import { insertDocument } from "@/lib/db";

export const runtime = "nodejs";
export const maxDuration = 60;

type ProcessPayload =
  | { mode: "multipart"; filename: string; bytes: Uint8Array; openaiApiKey?: string }
  | {
      mode: "storage";
      filename: string;
      bytes: Uint8Array;
      storagePath: string;
      openaiApiKey?: string;
    };

async function parsePayload(request: NextRequest): Promise<ProcessPayload> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const file = formData.get("file");
    const openaiApiKeyField = formData.get("openai_api_key");

    if (!(file instanceof File)) {
      throw new Error("Missing PDF file.");
    }
    if (!(typeof openaiApiKeyField === "string") || !openaiApiKeyField.trim()) {
      throw new Error("OpenAI API key is required.");
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    validatePdfUpload({
      filename: file.name,
      mimeType: file.type,
      size: file.size,
      bytes,
    });

    return {
      mode: "multipart",
      filename: file.name,
      bytes,
      openaiApiKey: openaiApiKeyField.trim(),
    };
  }

  const json = await request.json();
  const parsed = ProcessStorageRequestSchema.safeParse(json);
  if (!parsed.success) {
    throw new Error("Invalid request payload.");
  }

  const { filename, storagePath, openaiApiKey } = parsed.data;
  const bytes = await downloadPdfFromStorage(storagePath);

  validatePdfUpload({
    filename,
    mimeType: "application/pdf",
    size: bytes.byteLength,
    bytes,
  });

  return {
    mode: "storage",
    filename,
    bytes,
    storagePath,
    openaiApiKey,
  };
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a minute and try again." },
      { status: 429 },
    );
  }

  try {
    const payload = await parsePayload(request);

    if (payload.bytes.byteLength > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: `PDF exceeds ${Math.round(MAX_FILE_BYTES / 1024 / 1024)}MB.` },
        { status: 413 },
      );
    }

    await saveUploadedPdf({
      filename: payload.filename,
      bytes: payload.bytes,
      existingStoragePath:
        payload.mode === "storage" ? payload.storagePath : undefined,
    });

    const extractedText = await extractPdfText(payload.bytes);
    const summary = await generatePaperSummary(extractedText, {
      apiKeyOverride: payload.openaiApiKey,
    });
    const document = await insertDocument({
      filename: payload.filename,
      textContent: extractedText,
      summaryJson: summary,
      sourceStoragePath:
        payload.mode === "storage" ? payload.storagePath : undefined,
    });

    return NextResponse.json({
      ok: true,
      shareSlug: document.shareSlug,
      url: `/d/${document.shareSlug}`,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to process PDF.";

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
