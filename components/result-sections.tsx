import type { ComponentType } from "react";
import { PaperSummary } from "@/lib/types";
import { BookOpenText, Lightbulb, TriangleAlert, Presentation, ListChecks } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { Card, CardContent } from "@/components/ui/card";

type Props = {
  summary: PaperSummary;
};

function bulletsToText(title: string, items: string[]) {
  return [title, ...items.map((item) => `- ${item}`)].join("\n");
}

function glossaryToText(summary: PaperSummary) {
  return [
    "Key Terms Glossary",
    ...summary.glossary.map((entry) => `- ${entry.term}: ${entry.definition}`),
  ].join("\n");
}

function slideOutlineToText(summary: PaperSummary) {
  return [
    "Slide Outline",
    ...summary.slide_outline.map(
      (slide, index) =>
        `${index + 1}. ${slide.slide_title}\n${slide.bullets
          .map((bullet) => `- ${bullet}`)
          .join("\n")}`,
    ),
  ].join("\n\n");
}

function SectionHeader({
  title,
  copyText,
  icon: Icon,
}: {
  title: string;
  copyText: string;
  icon: ComponentType<{ className?: string }>;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight sm:text-xl">
        <Icon className="h-4 w-4 text-[var(--accent)]" />
        {title}
      </h2>
      <CopyButton text={copyText} />
    </div>
  );
}

export function ResultSections({ summary }: Props) {
  return (
    <div className="grid gap-4">
      <Card>
        <CardContent>
          <SectionHeader
            title="Summary (10 bullets)"
            copyText={bulletsToText("Summary", summary.summary_bullets)}
            icon={ListChecks}
          />
          <ul className="mt-4 space-y-2 text-sm leading-6 sm:text-base">
            {summary.summary_bullets.map((bullet, index) => (
              <li key={`${index}-${bullet}`} className="flex gap-3">
                <span className="mt-1 text-xs text-[var(--muted-foreground)]">
                  {index + 1}.
                </span>
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <SectionHeader
            title="Key Contributions"
            copyText={bulletsToText("Key Contributions", summary.contributions)}
            icon={Lightbulb}
          />
          <ul className="mt-4 space-y-2 text-sm leading-6 sm:text-base">
            {summary.contributions.map((item, index) => (
              <li key={`${index}-${item}`} className="flex gap-3">
                <span className="mt-1 text-xs text-[var(--muted-foreground)]">
                  {index + 1}.
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <SectionHeader
            title="Limitations / Risks"
            copyText={bulletsToText("Limitations / Risks", summary.limitations)}
            icon={TriangleAlert}
          />
          <ul className="mt-4 space-y-2 text-sm leading-6 sm:text-base">
            {summary.limitations.map((item, index) => (
              <li key={`${index}-${item}`} className="flex gap-3">
                <span className="mt-1 text-xs text-[var(--muted-foreground)]">
                  {index + 1}.
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <SectionHeader
            title="Key Terms Glossary"
            copyText={glossaryToText(summary)}
            icon={BookOpenText}
          />
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {summary.glossary.map((entry) => (
              <div
                key={entry.term}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3"
              >
                <h3 className="text-sm font-semibold">{entry.term}</h3>
                <p className="mt-1 text-sm leading-6 text-[var(--muted-foreground)]">
                  {entry.definition}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <SectionHeader
            title="Slide Outline (5 slides)"
            copyText={slideOutlineToText(summary)}
            icon={Presentation}
          />
          <div className="mt-4 grid gap-3">
            {summary.slide_outline.map((slide, index) => (
              <div
                key={`${slide.slide_title}-${index}`}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4"
              >
                <h3 className="text-sm font-semibold sm:text-base">
                  {index + 1}. {slide.slide_title}
                </h3>
                <ul className="mt-2 space-y-1 text-sm leading-6 text-[var(--muted-foreground)]">
                  {slide.bullets.map((bullet, bulletIndex) => (
                    <li key={`${bulletIndex}-${bullet}`}>• {bullet}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
