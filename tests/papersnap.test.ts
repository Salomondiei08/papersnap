import {
  normalizePaperSummary,
  preparePaperTextForPrompt,
  sanitizeText,
  validatePdfUpload,
} from "@/lib/papersnap";

describe("papersnap helpers", () => {
  test("sanitizeText removes control chars and extra whitespace", () => {
    expect(sanitizeText("Hello\u0000   world\n\npaper")).toBe("Hello world paper");
  });

  test("validatePdfUpload checks file extension, size, and magic bytes", () => {
    expect(() =>
      validatePdfUpload({
        filename: "paper.pdf",
        mimeType: "application/pdf",
        size: 8,
        bytes: new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]),
      }),
    ).not.toThrow();

    expect(() =>
      validatePdfUpload({
        filename: "paper.txt",
        mimeType: "text/plain",
        size: 8,
        bytes: new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7]),
      }),
    ).toThrow();
  });

  test("normalizePaperSummary enforces required section sizes", () => {
    const normalized = normalizePaperSummary({
      summary_bullets: ["one"],
      contributions: ["c1"],
      limitations: ["l1"],
      glossary: [{ term: "A", definition: "B" }],
      slide_outline: [{ slide_title: "whatever", bullets: ["x", "y"] }],
    });

    expect(normalized.summary_bullets).toHaveLength(10);
    expect(normalized.contributions.length).toBeGreaterThanOrEqual(3);
    expect(normalized.contributions.length).toBeLessThanOrEqual(7);
    expect(normalized.limitations.length).toBeGreaterThanOrEqual(3);
    expect(normalized.limitations.length).toBeLessThanOrEqual(7);
    expect(normalized.glossary).toHaveLength(8);
    expect(normalized.slide_outline).toHaveLength(5);
    expect(normalized.slide_outline.map((slide) => slide.slide_title)).toEqual([
      "Title",
      "Problem",
      "Method",
      "Results",
      "Takeaways",
    ]);
  });

  test("preparePaperTextForPrompt truncates long text while keeping structure markers", () => {
    const long = "abc ".repeat(60_000);
    const prepared = preparePaperTextForPrompt(long);
    expect(prepared.length).toBeLessThan(long.length);
    expect(prepared).toContain("[TRUNCATED FOR TOKEN LIMITS]");
  });
});
