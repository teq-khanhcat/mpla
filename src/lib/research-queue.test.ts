import { describe, expect, it } from "vitest";
import {
  excludedPlaceNames,
  parseQuota,
  queueToText,
  suggestQueue,
  type Quota,
} from "./research-queue";
import type { OverpassElement } from "./osm-places";

function draft(rows: [name: string, category: string, hours: string][]): string {
  return ["name,category,opening_hours", ...rows.map((row) => row.join(","))].join("\n") + "\n";
}

const NO_QUOTA: Quota = { eat: 0, cafe: 0, shopping: 0, walk: 0, snack: 0 };
const manyCafes = draft(
  Array.from({ length: 12 }, (_, index): [string, string, string] => [
    `Cafe ${String(index)}`,
    "cafe",
    "Mon-Sun 07:00-22:00",
  ]),
);

describe("suggestQueue", () => {
  it("gives the same list for the same seed and may differ for another", () => {
    const options = { seed: 1, quota: { ...NO_QUOTA, cafe: 4 }, isExcludingChains: false };
    const first = suggestQueue(manyCafes, options);
    expect(suggestQueue(manyCafes, options)).toEqual(first);
    const other = suggestQueue(manyCafes, { ...options, seed: 2 });
    expect(other.categories[1].names).not.toEqual(first.categories[1].names);
    expect(first.categories[1].names).toHaveLength(4);
  });

  it("samples uniformly across rows with and without hours by default", () => {
    const text = draft([
      ["Chay Kitchen", "eat", "Mon-Sun 07:00-22:00"],
      ["Vegan House", "eat", ""],
      ["Pho Local", "eat", "Mon-Sun 08:00-20:00"],
      ["Bun Bo", "eat", ""],
    ]);
    const result = suggestQueue(text, { seed: 1, quota: { ...NO_QUOTA, eat: 1 }, isExcludingChains: false });
    expect(result.categories[0].names).toEqual(["Bun Bo"]);
  });

  it("restores the opening-hours preference when requested", () => {
    const text = draft([
      ["No hours", "eat", ""],
      ["Has hours", "eat", "Mon-Sun 07:00-22:00"],
      ["Also hours", "eat", "Mon-Sun 08:00-20:00"],
    ]);
    const result = suggestQueue(text, {
      seed: 5,
      quota: { ...NO_QUOTA, eat: 2 },
      isExcludingChains: false,
      preferHours: true,
    });
    expect([...result.categories[0].names].sort()).toEqual(["Also hours", "Has hours"]);
  });

  it("reports excluded draft rows and hours for the eligible pool", () => {
    const text = draft([
      ["Chay Garden", "eat", "Mon-Sun 07:00-22:00"],
      ["Grocery Shop", "eat", ""],
      ["Local Pho", "eat", "Mon-Sun 08:00-20:00"],
      ["Rice Shop", "eat", ""],
    ]);
    const result = suggestQueue(text, {
      seed: 1,
      quota: NO_QUOTA,
      isExcludingChains: false,
      excludedNames: new Set(["Chay Garden", "Grocery Shop"]),
    });
    expect(result.categories[0]).toMatchObject({
      draftRowCount: 4,
      draftRowsWithHours: 2,
      excludedRowCount: 2,
      poolCount: 2,
      poolRowsWithHours: 1,
    });
  });

  it("identifies excluded venue types from names and OSM tags", () => {
    const elements: OverpassElement[] = [
      { type: "node", id: 1, tags: { name: "Quán Chay", amenity: "restaurant" } },
      { type: "node", id: 2, tags: { name: "Chợ Đa Kao", amenity: "marketplace" } },
      { type: "node", id: 3, tags: { name: "Tạp Hóa", shop: "convenience" } },
      { type: "node", id: 4, tags: { name: "Căn Tin", amenity: "canteen" } },
      { type: "node", id: 5, tags: { name: "UBND", office: "government" } },
      { type: "node", id: 6, tags: { name: "Khách Sạn", tourism: "hotel" } },
      { type: "node", id: 7, tags: { name: "Local Pho", amenity: "restaurant" } },
      { type: "node", id: 8, tags: { name: "GenChay", "diet:vegan": "only" } },
      { type: "node", id: 9, tags: { name: "Bus Companies", tourism: "attraction" } },
      { type: "node", id: 10, tags: { name: "Apartment", building: "apartments" } },
      { type: "node", id: 11, tags: { name: "Massage", shop: "massage" } },
      { type: "node", id: 12, tags: { name: "Saigon Centre - Điểm Đón Trả", shop: "mall" } },
    ];
    expect([...excludedPlaceNames(elements)].sort()).toEqual([
      "Apartment",
      "Bus Companies",
      "Chợ Đa Kao",
      "Căn Tin",
      "GenChay",
      "Khách Sạn",
      "Massage",
      "Quán Chay",
      "Saigon Centre - Điểm Đón Trả",
      "Tạp Hóa",
      "UBND",
    ]);
  });

  it("does not select excluded names even when they are present in the draft", () => {
    const text = draft([
      ["Chay Garden", "eat", "Mon-Sun 07:00-22:00"],
      ["Tạp Hóa", "eat", "Mon-Sun 07:00-22:00"],
      ["Local Pho", "eat", "Mon-Sun 07:00-22:00"],
      ["Bun Bo", "eat", "Mon-Sun 07:00-22:00"],
    ]);
    const excludedNames = excludedPlaceNames([
      { type: "node", id: 1, tags: { name: "Chay Garden", amenity: "restaurant" } },
      { type: "node", id: 2, tags: { name: "Tạp Hóa", shop: "convenience" } },
    ]);
    const result = suggestQueue(text, {
      seed: 1,
      quota: { ...NO_QUOTA, eat: 3 },
      isExcludingChains: false,
      excludedNames,
    });
    expect(result.categories[0]).toMatchObject({
      excludedRowCount: 2,
      shortfall: 1,
    });
    expect(result.categories[0].names.sort()).toEqual(["Bun Bo", "Local Pho"]);
  });

  it("never picks a duplicate name", () => {
    const text = draft([
      ["Same", "eat", "Mon-Sun 07:00-22:00"],
      ["Same", "eat", "Mon-Sun 07:00-22:00"],
      ["Other", "eat", "Mon-Sun 07:00-22:00"],
    ]);
    const result = suggestQueue(text, { seed: 1, quota: { ...NO_QUOTA, eat: 3 }, isExcludingChains: false });
    expect([...result.categories[0].names].sort()).toEqual(["Other", "Same"]);
    expect(result.categories[0]).toMatchObject({ draftRowCount: 3, poolCount: 2, shortfall: 1 });
  });

  it("takes everything and reports the shortfall when a category is small", () => {
    const text = draft([["Mall", "shopping", "Mon-Sun 09:00-21:00"]]);
    const result = suggestQueue(text, { seed: 1, quota: { ...NO_QUOTA, shopping: 3 }, isExcludingChains: false });
    const shopping = result.categories.find((entry) => entry.category === "shopping");
    expect(shopping).toMatchObject({ names: ["Mall"], shortfall: 2 });
  });

  it("excludes names that appear 3 or more times only when asked", () => {
    const text = draft([
      ["Chain", "cafe", "Mon-Sun 07:00-22:00"],
      ["Chain", "cafe", "Mon-Sun 07:00-22:00"],
      ["Chain", "cafe", "Mon-Sun 07:00-22:00"],
      ["Local", "cafe", "Mon-Sun 07:00-22:00"],
    ]);
    const quota = { ...NO_QUOTA, cafe: 2 };
    const excluded = suggestQueue(text, { seed: 1, quota, isExcludingChains: true });
    expect(excluded.categories[1].names).toEqual(["Local"]);
    expect(excluded.excludedChainNames).toEqual(["Chain"]);
    const included = suggestQueue(text, { seed: 1, quota, isExcludingChains: false });
    expect(included.categories[1].names).toHaveLength(2);
  });

  it("writes one name per line", () => {
    const result = suggestQueue(draft([["A", "eat", "x"]]), {
      seed: 1,
      quota: { ...NO_QUOTA, eat: 1 },
      isExcludingChains: false,
    });
    expect(queueToText(result)).toBe("A\n");
  });
});

describe("parseQuota", () => {
  it("defaults missing categories to 0", () => {
    expect(parseQuota("eat=7,cafe=4")).toEqual({
      isValid: true,
      quota: { eat: 7, cafe: 4, shopping: 0, walk: 0, snack: 0 },
    });
  });

  it.each(["bar=2", "eat=x", "eat", "eat=1,eat=2"])("rejects %s", (text) => {
    expect(parseQuota(text).isValid).toBe(false);
  });
});
