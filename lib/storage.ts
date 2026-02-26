import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

type SaveUploadedPdfInput = {
  filename: string;
  bytes: Uint8Array;
  existingStoragePath?: string;
};

/**
 * Persists the PDF only in local development when Supabase Storage is not already used.
 * Vercel is ephemeral, so the production-safe storage path is Supabase Storage.
 */
export async function saveUploadedPdf(input: SaveUploadedPdfInput) {
  if (input.existingStoragePath) {
    return input.existingStoragePath;
  }

  if (process.env.NODE_ENV === "production") {
    return null;
  }

  const uploadDir = path.join(process.cwd(), ".local-uploads");
  await mkdir(uploadDir, { recursive: true });

  const safeFilename = `${crypto.randomUUID()}-${input.filename.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const fullPath = path.join(uploadDir, safeFilename);
  await writeFile(fullPath, Buffer.from(input.bytes));
  return fullPath;
}

export async function downloadPdfFromStorage(storagePath: string) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const bucket = process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET;

  if (!supabaseUrl || !bucket) {
    throw new Error("Supabase Storage env vars are not configured.");
  }

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (serviceRoleKey) {
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const result = await supabase.storage.from(bucket).download(storagePath);
    if (result.error) {
      throw new Error(`Failed to download PDF from Supabase Storage: ${result.error.message}`);
    }
    return new Uint8Array(await result.data.arrayBuffer());
  }

  const publicUrl = `${supabaseUrl}/storage/v1/object/public/${bucket}/${storagePath}`;
  const response = await fetch(publicUrl);
  if (!response.ok) {
    throw new Error("Failed to download PDF from public Supabase Storage URL.");
  }

  return new Uint8Array(await response.arrayBuffer());
}
