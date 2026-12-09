import { describe, expect, it } from "vitest";
import { renderWasteReportPdf } from "./report-pdf";

const input = {
  title: "Waste report — Acme Support",
  workspaceName: "Acme Support",
  generatedAt: "2026-12-09T00:00:00.000Z",
  summary: [
    { label: "Runs analysed (30 days)", value: "2,067" },
    { label: "Recoverable spend", value: "$101.52/month" },
  ],
  sections: [
    {
      heading: "Findings by category",
      lines: [
        "Loops: 1 finding · 19 occurrences · $47.32/mo",
        "Uncached prefix: 1 finding · 1,284 occurrences · $31.45/mo",
      ],
    },
  ],
  footer: "Savings are estimates.",
};

describe("renderWasteReportPdf", () => {
  it("returns a valid PDF envelope with xref and trailer", () => {
    const bytes = renderWasteReportPdf(input);
    const text = Buffer.from(bytes).toString("latin1");
    expect(text.startsWith("%PDF-1.4")).toBe(true);
    expect(text.trimEnd().endsWith("%%EOF")).toBe(true);
    expect(text).toContain("/Type /Catalog");
    expect(text).toContain("startxref");
    // The xref offset must point at the xref table.
    const offset = Number(text.match(/startxref\n(\d+)/)?.[1]);
    expect(text.slice(offset, offset + 4)).toBe("xref");
  });

  it("escapes parentheses and backslashes in report text", () => {
    const text = Buffer.from(
      renderWasteReportPdf({ ...input, title: "Report (draft) \\ internal" }),
    ).toString("latin1");
    expect(text).toContain("Report \\(draft\\) \\\\ internal");
  });

  it("adds pages when the content is long", () => {
    const lines = Array.from({ length: 200 }, (_, index) => `Finding ${index}: detail line`);
    const text = Buffer.from(
      renderWasteReportPdf({ ...input, sections: [{ heading: "All findings", lines }] }),
    ).toString("latin1");
    expect(text).toMatch(/\/Count [2-9]/);
  });
});
