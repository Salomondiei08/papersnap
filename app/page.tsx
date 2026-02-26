import Image from "next/image";
import { Sparkles, ShieldCheck, FileText, Share2, Wand2, Clock3 } from "lucide-react";
import { UploadPanel } from "@/components/upload-panel";

export default function HomePage() {
  const featureItems = [
    {
      icon: Wand2,
      title: "One-shot structured summary",
      description: "Single LLM call returns every section in strict JSON.",
    },
    {
      icon: Share2,
      title: "Public share page",
      description: "Every processed paper gets a clean link at `/d/[slug]`.",
    },
    {
      icon: ShieldCheck,
      title: "Safer by default",
      description: "PDF validation, rate limiting, output sanitization, and schema checks.",
    },
    {
      icon: Clock3,
      title: "Fast workflow",
      description: "Upload, process, and copy sections for notes, docs, or slides.",
    },
  ];

  return (
    <main className="min-h-screen px-4 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <section className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-soft)]">
          <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:p-10">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1 text-xs font-medium text-[var(--muted-foreground)]">
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                PaperSnap
              </div>
              <h1 className="font-display mt-4 text-4xl leading-[0.95] tracking-tight sm:text-5xl lg:text-6xl">
                Beautiful paper summaries you can share in seconds
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-7 text-[var(--muted-foreground)] sm:text-base">
                Drop in a research PDF, optionally paste your OpenAI API key right in
                the UI, and get a polished share page with a summary, contributions,
                limitations, glossary, and a ready-to-present slide outline.
              </p>
              <div className="mt-5 grid gap-2 text-sm text-[var(--muted-foreground)] sm:grid-cols-2">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[var(--accent)]" />
                  Up to 25MB PDFs
                </div>
                <div className="flex items-center gap-2">
                  <Share2 className="h-4 w-4 text-[var(--accent)]" />
                  Public share links
                </div>
              </div>
            </div>

            <div className="relative">
              <div className="absolute -inset-3 rounded-3xl bg-[radial-gradient(circle_at_30%_30%,rgba(42,163,107,0.18),transparent_58%)] blur-2xl" />
              <div className="relative rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-2">
                <Image
                  src="/papersnap-hero.svg"
                  alt="PaperSnap preview illustration"
                  width={800}
                  height={520}
                  className="h-auto w-full rounded-xl"
                  priority
                />
              </div>
            </div>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <UploadPanel />

          <section className="space-y-4">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-soft)] sm:p-6">
              <h2 className="font-display text-2xl tracking-tight">What you get</h2>
              <div className="mt-4 grid gap-3">
                {[
                  "Summary (10 bullets)",
                  "Key contributions (3-7)",
                  "Limitations / risks (3-7)",
                  "Glossary (8-15 terms)",
                  "Slide outline (5 slides)",
                  "Copy buttons + share link",
                ].map((item, index) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-3 text-sm"
                  >
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--surface-strong)] text-xs font-semibold text-[var(--accent)]">
                      {index + 1}
                    </span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-soft)] sm:p-6">
              <h2 className="font-display text-2xl tracking-tight">Why it feels fast</h2>
              <div className="mt-4 grid gap-3">
                {featureItems.map(({ icon: Icon, title, description }) => (
                  <div
                    key={title}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4"
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 text-[var(--accent)]" />
                      <h3 className="text-sm font-semibold">{title}</h3>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-[var(--muted-foreground)]">
                      {description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
