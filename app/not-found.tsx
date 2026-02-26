import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center shadow-[var(--shadow-soft)]">
        <p className="text-xs tracking-wide text-[var(--muted-foreground)] uppercase">
          PaperSnap
        </p>
        <h1 className="mt-2 text-2xl font-semibold">Summary not found</h1>
        <p className="mt-2 text-sm text-[var(--muted-foreground)]">
          The share link may be invalid or the document was removed.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg border border-[var(--border)] px-4 text-sm font-medium"
        >
          Upload another PDF
        </Link>
      </div>
    </main>
  );
}
