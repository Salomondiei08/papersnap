"use client";

import {
  DragEvent,
  FormEvent,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import {
  CloudUpload,
  KeyRound,
  Lock,
  Sparkles,
  FileUp,
  ShieldCheck,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { MAX_FILE_BYTES } from "@/lib/papersnap";

type UiState = "idle" | "uploading" | "processing" | "error";

let browserSupabase: SupabaseClient | null = null;

function getBrowserSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  if (!browserSupabase) {
    browserSupabase = createClient(url, anonKey);
  }

  return browserSupabase;
}

function formatBytes(bytes: number) {
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
}

export function UploadPanel() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uiState, setUiState] = useState<UiState>("idle");
  const [message, setMessage] = useState("Drop a research PDF to start.");
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [openaiApiKey, setOpenaiApiKey] = useState("");
  const [saveKeyLocally, setSaveKeyLocally] = useState(true);

  useEffect(() => {
    const saved = window.localStorage.getItem("papersnap_openai_key");
    if (saved) {
      setOpenaiApiKey(saved);
    }
  }, []);

  useEffect(() => {
    if (saveKeyLocally && openaiApiKey.trim()) {
      window.localStorage.setItem("papersnap_openai_key", openaiApiKey.trim());
    }
    if (!saveKeyLocally) {
      window.localStorage.removeItem("papersnap_openai_key");
    }
  }, [openaiApiKey, saveKeyLocally]);

  useEffect(() => {
    if (uiState === "idle" || uiState === "error") return;
    const timer = window.setInterval(() => {
      setProgress((current) => {
        const ceiling = uiState === "uploading" ? 52 : 92;
        if (current >= ceiling) return current;
        return current + Math.max(1, Math.round((ceiling - current) / 5));
      });
    }, 260);
    return () => window.clearInterval(timer);
  }, [uiState]);

  function validateClientFile(nextFile: File) {
    if (!nextFile.name.toLowerCase().endsWith(".pdf")) {
      throw new Error("Only PDF files are supported.");
    }
    if (nextFile.size > MAX_FILE_BYTES) {
      throw new Error(
        `PDF must be ${Math.round(MAX_FILE_BYTES / 1024 / 1024)}MB or smaller.`,
      );
    }
  }

  function onFileSelected(nextFile: File | null) {
    setError(null);
    if (!nextFile) {
      setFile(null);
      return;
    }
    try {
      validateClientFile(nextFile);
      setFile(nextFile);
      setMessage("Looks good. Ready to generate a share page.");
    } catch (selectionError) {
      setFile(null);
      setError(
        selectionError instanceof Error ? selectionError.message : "Invalid PDF.",
      );
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    onFileSelected(event.dataTransfer.files?.[0] ?? null);
  }

  async function processViaServerMultipart(selectedFile: File) {
    const formData = new FormData();
    formData.append("file", selectedFile);
    if (openaiApiKey.trim()) {
      formData.append("openai_api_key", openaiApiKey.trim());
    }

    const response = await fetch("/api/process", {
      method: "POST",
      body: formData,
    });
    return (await response.json()) as { url?: string; error?: string };
  }

  async function processViaSupabaseStorage(selectedFile: File) {
    const supabase = getBrowserSupabase();
    const bucket = process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET;
    if (!supabase || !bucket) {
      return processViaServerMultipart(selectedFile);
    }

    const sanitizedName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `uploads/${crypto.randomUUID()}-${sanitizedName}`;

    const uploadResult = await supabase.storage.from(bucket).upload(storagePath, selectedFile, {
      contentType: "application/pdf",
      upsert: false,
      cacheControl: "3600",
    });

    if (uploadResult.error) {
      throw new Error(`Supabase upload failed: ${uploadResult.error.message}`);
    }

    setUiState("processing");
    setMessage("Extracting text and generating your summary page...");
    setProgress((current) => Math.max(current, 60));

    const response = await fetch("/api/process", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        filename: selectedFile.name,
        storagePath,
        openaiApiKey: openaiApiKey.trim() || undefined,
      }),
    });

    return (await response.json()) as { url?: string; error?: string };
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!file) {
      setError("Choose a PDF first.");
      return;
    }
    if (!openaiApiKey.trim()) {
      setError("Paste your OpenAI API key before processing.");
      return;
    }

    setUiState("uploading");
    setMessage("Uploading your PDF...");
    setProgress(6);

    try {
      const result = await processViaSupabaseStorage(file);
      if (!result.url || result.error) {
        throw new Error(result.error ?? "Failed to process the PDF.");
      }
      setProgress(100);
      setMessage("Done. Opening your share page...");
      startTransition(() => router.push(result.url!));
    } catch (submitError) {
      setUiState("error");
      setProgress(0);
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Something went wrong during upload/processing.",
      );
    }
  }

  const busy = uiState === "uploading" || uiState === "processing" || isPending;

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-[var(--border)] bg-[linear-gradient(180deg,rgba(42,163,107,0.08),transparent)] px-5 py-4 sm:px-6">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--accent)]" />
          <p className="text-sm font-semibold">Create a summary page</p>
        </div>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Upload your PDF and optionally paste your own OpenAI API key directly in the UI.
        </p>
      </div>

      <CardContent className="p-5 sm:p-6">
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div
            className={[
              "group relative rounded-2xl border border-dashed p-5 text-left transition sm:p-6",
              isDragging
                ? "border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_8%,var(--surface))]"
                : "border-[var(--border)] bg-[var(--surface-muted)]",
            ].join(" ")}
            role="button"
            tabIndex={0}
            aria-label="Upload PDF"
            onClick={() => inputRef.current?.click()}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDragEnter={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={(event) => {
              event.preventDefault();
              if (event.currentTarget === event.target) setIsDragging(false);
            }}
            onDrop={handleDrop}
          >
            <input
              ref={inputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(event) => onFileSelected(event.target.files?.[0] ?? null)}
            />

            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                  <CloudUpload className="h-5 w-5 text-[var(--accent)]" />
                </div>
                <div>
                  <p className="text-sm font-semibold sm:text-base">
                    Drag & drop your research paper
                  </p>
                  <p className="mt-1 text-sm leading-6 text-[var(--muted-foreground)]">
                    Tap to browse. PDF only. Max {Math.round(MAX_FILE_BYTES / 1024 / 1024)}MB.
                  </p>
                </div>
              </div>

              <div className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium">
                <FileUp className="mr-2 h-4 w-4 text-[var(--accent)]" />
                Choose file
              </div>
            </div>

            {file ? (
              <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="rounded-full bg-[var(--surface-strong)] px-2 py-1 text-xs font-semibold text-[var(--accent)]">
                    Ready
                  </span>
                  <span className="font-medium">{file.name}</span>
                  <span className="text-[var(--muted-foreground)]">•</span>
                  <span className="text-[var(--muted-foreground)]">{formatBytes(file.size)}</span>
                </div>
              </div>
            ) : null}
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[var(--accent)]" />
              <h3 className="text-sm font-semibold">OpenAI API key (required)</h3>
            </div>
            <p className="mt-2 text-sm leading-6 text-[var(--muted-foreground)]">
              Paste your OpenAI API key to run summarization. PaperSnap will ask for
              it before processing every paper (or remember it locally if you choose).
            </p>
            <div className="mt-3 space-y-3">
              <label className="block">
                <span className="mb-1.5 inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
                  <Lock className="h-3.5 w-3.5" />
                  API Key (Required)
                </span>
                <input
                  type="password"
                  autoComplete="off"
                  placeholder="sk-..."
                  value={openaiApiKey}
                  onChange={(event) => setOpenaiApiKey(event.target.value)}
                  className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm outline-none ring-0 placeholder:text-[var(--muted-foreground)] focus:border-[var(--ring)]"
                />
              </label>

              <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3">
                <input
                  type="checkbox"
                  checked={saveKeyLocally}
                  onChange={(event) => setSaveKeyLocally(event.target.checked)}
                  className="h-4 w-4 rounded border-[var(--border)] accent-[var(--accent)]"
                />
                <span className="text-sm">Remember API key on this device</span>
              </label>

              <div className="flex items-start gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-xs leading-5 text-[var(--muted-foreground)]">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <p>
                  The key is sent only to your PaperSnap backend for this request and is not stored
                  in the database.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
                <span className="text-sm font-semibold">Processing status</span>
              </div>
              <span className="text-xs text-[var(--muted-foreground)]">{progress}%</span>
            </div>
            <Progress value={progress} />
            <p className="mt-2 text-sm text-[var(--muted-foreground)]">{message}</p>
            {error ? (
              <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
                {error}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              className="w-full sm:flex-1"
              type="submit"
              disabled={busy || !file || !openaiApiKey.trim()}
            >
              {busy ? "Processing..." : "Generate shareable summary"}
            </Button>
            <Button
              className="w-full sm:w-auto"
              variant="outline"
              type="button"
              disabled={busy}
              onClick={() => {
                setFile(null);
                setUiState("idle");
                setProgress(0);
                setError(null);
                setMessage("Drop a research PDF to start.");
                if (inputRef.current) inputRef.current.value = "";
              }}
            >
              Reset
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
