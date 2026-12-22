import { describe, expect, it } from "vitest";
import {
  buildOverpassQuery,
  collectPlaces,
  convertOpeningHours,
  mapCategory,
  mapTags,
  todayInHoChiMinh,
  toCsv,
  type BoundingBox,
  type OverpassElement,
} from "./osm-places";

const box: BoundingBox = { southLat: 10.76, westLng: 106.683, northLat: 10.795, eastLng: 106.715 };

describe("convertOpeningHours", () => {
  it.each([
    ["Mo-Su 07:00-22:00", "Mon-Sun 07:00-22:00"],
    ["Mo-Fr 07:00-22:00; Sa-Su 08:00-23:00", "Mon-Fri 07:00-22:00|Sat-Sun 08:00-23:00"],
    ["Fr-Sa 18:00-02:00", "Fri-Sat 18:00-02:00"],
    ["Mo-Su 07:00-11:00,13:00-22:00", "Mon-Sun 07:00-11:00|Mon-Sun 13:00-22:00"],
    ["Sa 09:00-12:00", "Sat 09:00-12:00"],
  ])("converts %s", (input, expected) => {
    expect(convertOpeningHours(input)).toEqual({ isConverted: true, value: expected });
  });

  it.each([
    "24/7",
    "off",
    "Mo-Su 07:00-22:00; PH off",
    "Mo,We 08:00-17:00",
    "Su-Mo 08:00-17:00",
    "Mo-Su sunrise-sunset",
    "Mo-Su 24:00-25:00",
    "Mo-Su 07:00-22:00;",
    "Mo-Su 08:00-08:00",
    "07:00-22:00",
    "",
  ])("rejects %j", (input) => {
    expect(convertOpeningHours(input).isConverted).toBe(false);
  });

  it("rejects overlapping ranges on the same day", () => {
    expect(convertOpeningHours("Mo-Su 07:00-12:00,11:00-22:00").isConverted).toBe(false);
  });

  it("rejects overlap between rules", () => {
    expect(convertOpeningHours("Mo-Su 08:00-22:00; Sa 09:00-23:00").isConverted).toBe(false);
  });

  it("accepts touching ranges", () => {
    expect(convertOpeningHours("Mo-Su 07:00-12:00,12:00-22:00").isConverted).toBe(true);
  });

  it("rejects a range that overlaps another past midnight", () => {
    expect(convertOpeningHours("Mo-Su 18:00-02:00,23:00-23:30").isConverted).toBe(false);
  });
});

describe("mapCategory", () => {
  it.each([
    [{ amenity: "restaurant" }, "eat"],
    [{ amenity: "fast_food" }, "eat"],
    [{ amenity: "food_court" }, "eat"],
    [{ amenity: "cafe" }, "cafe"],
    [{ amenity: "ice_cream" }, "snack"],
    [{ shop: "mall" }, "shopping"],
    [{ shop: "department_store" }, "shopping"],
    [{ amenity: "bar" }, null],
    [{}, null],
  ])("maps %j", (tags, expected) => {
    expect(mapCategory(tags)).toBe(expected);
  });
});

describe("mapTags", () => {
  it("maps seafood only", () => {
    expect(mapTags("vietnamese;Seafood")).toEqual(["seafood"]);
    expect(mapTags("pizza")).toEqual([]);
    expect(mapTags(undefined)).toEqual([]);
  });
});

describe("todayInHoChiMinh", () => {
  it("uses Ho Chi Minh time, not UTC", () => {
    expect(todayInHoChiMinh(new Date("2026-12-22T18:00:00Z"))).toBe("2026-12-23");
    expect(todayInHoChiMinh(new Date("2026-12-22T16:59:00Z"))).toBe("2026-12-22");
  });
});

describe("collectPlaces", () => {
  const element = (id: number, tags: Record<string, string>, lat = 10.77, lon = 106.7): OverpassElement => ({
    type: "node",
    id,
    lat,
    lon,
    tags,
  });
  const base = { amenity: "cafe", opening_hours: "Mo-Su 07:00-22:00" };

  it("counts each skip reason separately", () => {
    const report = collectPlaces(
      [
        element(1, { ...base, name: "A", cuisine: "seafood" }),
        element(2, { ...base, name: "A" }),
        element(3, { ...base, name: "B", opening_hours: "24/7" }),
        element(4, { ...base, name: "C" }, 11.0, 106.7),
        element(5, { ...base }),
        { type: "way", id: 6, center: { lat: 10.78, lon: 106.69 }, tags: { ...base, name: "D" } },
      ],
      box,
      "2026-12-22",
    );
    expect(report.foundCount).toBe(6);
    expect(report.places.map((place) => place.name)).toEqual(["A", "D"]);
    expect(report.places[0].tags).toEqual(["seafood"]);
    expect(report.skipped).toEqual({
      unconvertibleHours: 1,
      duplicateName: 1,
      outsideBbox: 1,
      missingName: 1,
      unsupportedCategory: 0,
    });
  });

  it("writes empty price/group columns and review flag", () => {
    const report = collectPlaces([element(1, { ...base, name: 'Quán "X", 1' })], box, "2026-12-22");
    const lines = toCsv(report.places).trim().split("\n");
    expect(lines[1]).toBe(
      '"Quán ""X"", 1",cafe,10.77,106.7,,Mon-Sun 07:00-22:00,,,,OpenStreetMap (c) OpenStreetMap contributors,2026-12-22,yes',
    );
  });
});

describe("buildOverpassQuery", () => {
  it("embeds the bounding box and output mode", () => {
    const query = buildOverpassQuery(box, 60);
    expect(query).toContain("(10.76,106.683,10.795,106.715)");
    expect(query).toContain("out center tags;");
  });
});
