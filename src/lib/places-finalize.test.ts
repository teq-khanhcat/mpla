import { describe, expect, it } from "vitest";
import { canWriteFile } from "./file-guard";
import { finalizeReview } from "./places-finalize";
import { REQUIRED_COLUMNS } from "./places";

const HEADER = [...REQUIRED_COLUMNS, "evidence", "confidence", "research_notes", "approved", "needs_review"].join(",");

function reviewRow(name: string, approved: string, overrides: { source?: string; maxGroup?: string } = {}): string {
  return [
    name,
    "eat",
    "10.775",
    "106.700",
    "80000",
    '"Mon-Fri 07:00-11:00|Sat 08:00-23:00"',
    "2",
    overrides.maxGroup ?? "10",
    "spicy|crowded",
    overrides.source ?? "OpenStreetMap; place website",
    "2026-12-23",
    "https://example.com/a",
    "high",
    '"note, with comma"',
    approved,
    "yes",
  ].join(",");
}

describe("finalizeReview", () => {
  it("keeps only approved rows and counts the others", () => {
    const result = finalizeReview([HEADER, reviewRow("A", "yes"), reviewRow("B", ""), reviewRow("C", "no")].join("\n"));
    expect(result).toMatchObject({ keptCount: 1, skippedCount: 2, rejectedCount: 0, errors: [] });
    expect(result.csvText).toContain("A,eat");
    expect(result.csvText).not.toContain("B,eat");
  });

  it("drops review-only columns and does not edit values", () => {
    const result = finalizeReview([HEADER, reviewRow("A", "YES")].join("\n"));
    const [header, row] = result.csvText.trim().split("\n");
    expect(header).toBe(REQUIRED_COLUMNS.join(","));
    expect(row).toBe(
      'A,eat,10.775,106.700,80000,Mon-Fri 07:00-11:00|Sat 08:00-23:00,2,10,spicy|crowded,OpenStreetMap; place website,2026-12-23',
    );
  });

  it("rejects approved rows with an empty required cell", () => {
    const result = finalizeReview([HEADER, reviewRow("A", "yes", { source: "" }), reviewRow("B", "yes", { maxGroup: "" })].join("\n"));
    expect(result.keptCount).toBe(0);
    expect(result.rejectedCount).toBe(2);
    expect(result.errors).toEqual([
      { row: 2, column: "source", reason: "required value is empty" },
      { row: 3, column: "max_group", reason: "required value is empty" },
    ]);
  });

  it("does not report empty cells on rows that are not approved", () => {
    const result = finalizeReview([HEADER, reviewRow("A", "", { source: "" })].join("\n"));
    expect(result).toMatchObject({ skippedCount: 1, rejectedCount: 0, errors: [] });
  });

  it("reports a missing approved column as a header error", () => {
    const result = finalizeReview(`${REQUIRED_COLUMNS.join(",")}\n`);
    expect(result.errors).toEqual([
      { row: 1, column: "approved", reason: "required column is missing from the header" },
    ]);
  });
});

describe("canWriteFile", () => {
  it("refuses to overwrite unless forced", () => {
    expect(canWriteFile(true, false)).toBe(false);
    expect(canWriteFile(true, true)).toBe(true);
    expect(canWriteFile(false, false)).toBe(true);
  });
});
