import { z } from "zod";

export const GlossaryEntrySchema = z.object({
  term: z.string().min(1).max(120),
  definition: z.string().min(1).max(500),
});

export const SlideOutlineItemSchema = z.object({
  slide_title: z.string().min(1).max(120),
  bullets: z.array(z.string().min(1).max(300)).min(2).max(6),
});

export const PaperSummarySchema = z.object({
  summary_bullets: z.array(z.string().min(1).max(500)).min(1).max(20),
  contributions: z.array(z.string().min(1).max(500)).min(1).max(12),
  limitations: z.array(z.string().min(1).max(500)).min(1).max(12),
  glossary: z.array(GlossaryEntrySchema).min(1).max(30),
  slide_outline: z.array(SlideOutlineItemSchema).min(1).max(10),
});

export type PaperSummary = z.infer<typeof PaperSummarySchema>;
