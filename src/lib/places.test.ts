import { describe, expect, it } from "vitest";
import { parsePlacesCsv, REQUIRED_COLUMNS } from "./places";

const HEADER = REQUIRED_COLUMNS.join(",");

function makeRow(overrides: Partial<Record<(typeof REQUIRED_COLUMNS)[number], string>> = {}): string {
  const base: Record<(typeof REQUIRED_COLUMNS)[number], string> = {
    name: "Quán A",
    category: "eat",
    lat: "10.775",
    lng: "106.700",
    price_per_person: "80000",
    opening_hours: "Mon-Sun 07:00-22:00",
    min_group: "2",
    max_group: "10",
    tags: "spicy|crowded",
    source: "https://example.com/a",
    checked_at: "2026-12-22",
  };
  const merged = { ...base, ...overrides };
  return REQUIRED_COLUMNS.map((column) => {
    const value = merged[column];
    return /[",]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
  }).join(",");
}

function csv(...rows: string[]): string {
  return [HEADER, ...rows].join("\n") + "\n";
}

describe("parsePlacesCsv", () => {
  it("accepts a valid row", () => {
    const result = parsePlacesCsv(csv(makeRow()));
    expect(result.errors).toEqual([]);
    expect(result.places).toHaveLength(1);
    expect(result.places[0]).toMatchObject({
      name: "Quán A",
      category: "eat",
      pricePerPersonVnd: 80000,
      tags: ["spicy", "crowded"],
      source: "https://example.com/a",
    });
    expect(result.places[0].checkedAt.toISOString()).toBe("2026-12-22T00:00:00.000Z");
    expect(result.places[0].openingHours).toEqual([
      {
        days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        open: "07:00",
        close: "22:00",
        crossesMidnight: false,
      },
    ]);
  });

  it("reports a missing source with row and column", () => {
    const result = parsePlacesCsv(csv(makeRow(), makeRow({ name: "B", source: "" })));
    expect(result.places).toHaveLength(1);
    expect(result.invalidRowCount).toBe(1);
    expect(result.errors).toEqual([{ row: 3, column: "source", reason: "source is required" }]);
  });

  it("reports a bad category", () => {
    const result = parsePlacesCsv(csv(makeRow({ category: "bar" })));
    expect(result.places).toEqual([]);
    expect(result.errors[0]).toMatchObject({ row: 2, column: "category" });
  });

  it("reports a price that is not a number, and an empty price", () => {
    const result = parsePlacesCsv(
      csv(makeRow({ price_per_person: "abc" }), makeRow({ name: "B", price_per_person: "" })),
    );
    expect(result.errors.map((error) => [error.row, error.column])).toEqual([
      [2, "price_per_person"],
      [3, "price_per_person"],
    ]);
  });

  it("reports coordinates outside District 1", () => {
    const result = parsePlacesCsv(csv(makeRow({ lat: "10.9", lng: "106.9" })));
    expect(result.places).toEqual([]);
    expect(result.errors[0]).toMatchObject({ row: 2, column: "lat" });
    expect(result.errors[0].reason).toContain("District 1");
  });

  it("reports min_group greater than max_group", () => {
    const result = parsePlacesCsv(csv(makeRow({ min_group: "8", max_group: "4" })));
    expect(result.errors).toEqual([
      { row: 2, column: "min_group", reason: "min_group must be <= max_group" },
    ]);
  });

  it("reports a duplicate name and keeps the first row", () => {
    const result = parsePlacesCsv(csv(makeRow(), makeRow()));
    expect(result.places).toHaveLength(1);
    expect(result.errors).toEqual([
      { row: 3, column: "name", reason: 'duplicate name "Quán A"' },
    ]);
  });

  it("allows hours past midnight", () => {
    const result = parsePlacesCsv(csv(makeRow({ opening_hours: "Fri-Sat 18:00-02:00" })));
    expect(result.errors).toEqual([]);
    expect(result.places[0].openingHours).toEqual([
      { days: ["Fri", "Sat"], open: "18:00", close: "02:00", crossesMidnight: true },
    ]);
  });

  it("allows several ranges, including two on the same day", () => {
    const result = parsePlacesCsv(
      csv(makeRow({ opening_hours: "Mon-Fri 07:00-11:00|Mon-Fri 13:00-22:00|Sat 08:00-23:00" })),
    );
    expect(result.errors).toEqual([]);
    expect(result.places[0].openingHours).toHaveLength(3);
  });

  it("rejects overlapping ranges on the same day", () => {
    const result = parsePlacesCsv(
      csv(makeRow({ opening_hours: "Mon-Sun 07:00-12:00|Mon 11:00-15:00" })),
    );
    expect(result.errors[0]).toMatchObject({ row: 2, column: "opening_hours" });
  });

  it.each(["Mon-Sun 7:00-22:00", "Monday 07:00-22:00", "Sun-Mon 07:00-22:00", "Mon 25:00-26:00", "07:00-22:00", "Mon 07:00-07:00"])(
    "rejects bad hours format %s",
    (hours) => {
      const result = parsePlacesCsv(csv(makeRow({ opening_hours: hours })));
      expect(result.places).toEqual([]);
      expect(result.errors[0]).toMatchObject({ row: 2, column: "opening_hours" });
    },
  );

  it("treats a leftover needs_review column as a file-level header error", () => {
    const text = `${HEADER},needs_review\n${makeRow()},yes\n`;
    const result = parsePlacesCsv(text);
    expect(result.places).toEqual([]);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toMatchObject({ row: 1, column: "needs_review" });
  });

  it("reports a missing required column", () => {
    const result = parsePlacesCsv("name,category\nA,eat\n");
    expect(result.places).toEqual([]);
    expect(result.errors.some((error) => error.column === "source" && error.row === 1)).toBe(true);
  });
});
