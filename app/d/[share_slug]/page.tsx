import { notFound } from "next/navigation";
import { ArrowLeft, Link2, Sparkles, FileText } from "lucide-react";
import Link from "next/link";
import { getDocumentByShareSlug } from "@/lib/db";
import { ResultSections } from "@/components/result-sections";
import { ShareLinkButton } from "@/components/share-link-button";

type Props = {
  params: Promise<{ share_slug: string }>;
};

export const dynamic = "force-dynamic";

export default async function DocumentPage({ params }: Props) {
  const { share_slug } = await params;
  const document = await getDocumentByShareSlug(share_slug);

  if (!document) {
    notFound();
  }

  return (
    <main className="min-h-screen px-4 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
        <header className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-soft)]">
          <div className="border-b border-[var(--border)] bg-[linear-gradient(180deg,rgba(42,163,107,0.08),transparent)] px-5 py-4 sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                href="/"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm font-medium"
              >
                <ArrowLeft className="h-4 w-4" />
                New upload
              </Link>
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--muted-foreground)]">
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                PaperSnap Summary
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="font-display text-3xl leading-tight tracking-tight sm:text-4xl">
                {document.filename}
              </h1>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-[var(--muted-foreground)]">
                  <FileText className="h-3.5 w-3.5" />
                  Summary ready
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-[var(--muted-foreground)]">
                  <Link2 className="h-3.5 w-3.5" />
                  {document.shareSlug}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <ShareLinkButton />
            </div>
          </div>
          </div>
        </header>

        <ResultSections summary={document.summaryJson} />
      </div>
    </main>
  );
}
