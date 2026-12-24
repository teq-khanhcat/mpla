import { parse } from "csv-parse/sync";
import { escapeCsv } from "./osm-places";
import { REQUIRED_COLUMNS } from "./places";

export const REVIEW_ONLY_COLUMNS = [
  "evidence",
  "confidence",
  "research_notes",
  "approved",
  "needs_review",
] as const;

export interface FinalizeError {
  row: number;
  column: string;
  reason: string;
}

export interface FinalizeResult {
  csvText: string;
  keptCount: number;
  skippedCount: number;
  rejectedCount: number;
  errors: FinalizeError[];
}

function emptyResult(errors: FinalizeError[]): FinalizeResult {
  return { csvText: "", keptCount: 0, skippedCount: 0, rejectedCount: 0, errors };
}

/**
 * Keeps approved rows, drops the review-only columns and never edits a value.
 * Format checks stay in parsePlacesCsv; here only empty required cells are rejected.
 */
export function finalizeReview(reviewCsvText: string): FinalizeResult {
  let records: string[][];
  try {
    records = parse(reviewCsvText, { bom: true, skip_empty_lines: true, relax_column_count: true });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "CSV could not be read";
    return emptyResult([{ row: 1, column: "(file)", reason }]);
  }
  if (records.length === 0) {
    return emptyResult([{ row: 1, column: "(file)", reason: "file is empty, header row is required" }]);
  }

  const header = records[0].map((column) => column.trim());
  const known: readonly string[] = [...REQUIRED_COLUMNS, ...REVIEW_ONLY_COLUMNS];
  const headerErrors: FinalizeError[] = [];
  for (const column of [...REQUIRED_COLUMNS, "approved"]) {
    if (!header.includes(column)) {
      headerErrors.push({ row: 1, column, reason: "required column is missing from the header" });
    }
  }
  for (const column of header) {
    if (!known.includes(column)) {
      headerErrors.push({ row: 1, column, reason: "unknown column" });
    }
  }
  if (headerErrors.length > 0) return emptyResult(headerErrors);

  const approvedIndex = header.indexOf("approved");
  const outputRows: string[] = [REQUIRED_COLUMNS.join(",")];
  const errors: FinalizeError[] = [];
  let skippedCount = 0;
  let rejectedCount = 0;

  records.slice(1).forEach((cells, index) => {
    const row = index + 2;
    if (cells.length !== header.length) {
      errors.push({
        row,
        column: "(row)",
        reason: `expected ${String(header.length)} columns but found ${String(cells.length)}`,
      });
      rejectedCount += 1;
      return;
    }
    if (cells[approvedIndex].trim().toLowerCase() !== "yes") {
      skippedCount += 1;
      return;
    }
    const values = REQUIRED_COLUMNS.map((column) => cells[header.indexOf(column)]);
    const emptyColumns = REQUIRED_COLUMNS.filter((_, position) => values[position].trim() === "");
    if (emptyColumns.length > 0) {
      for (const column of emptyColumns) {
        errors.push({ row, column, reason: "required value is empty" });
      }
      rejectedCount += 1;
      return;
    }
    outputRows.push(values.map(escapeCsv).join(","));
  });

  return {
    csvText: `${outputRows.join("\n")}\n`,
    keptCount: outputRows.length - 1,
    skippedCount,
    rejectedCount,
    errors,
  };
}
