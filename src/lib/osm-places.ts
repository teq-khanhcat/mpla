import { z } from "zod";

export interface BoundingBox {
  southLat: number;
  westLng: number;
  northLat: number;
  eastLng: number;
}

export const PLACE_CATEGORIES = ["eat", "cafe", "shopping", "walk", "snack"] as const;

export type PlaceCategory = (typeof PLACE_CATEGORIES)[number];

// District 1, HCMC (decimal degrees).
export const DISTRICT_1_BBOX: BoundingBox = {
  southLat: 10.76,
  westLng: 106.683,
  northLat: 10.795,
  eastLng: 106.715,
};

export type SkipReason =
  | "duplicateName"
  | "outsideBbox"
  | "missingName"
  | "unsupportedCategory";

export const SKIP_REASONS: readonly SkipReason[] = [
  "duplicateName",
  "outsideBbox",
  "missingName",
  "unsupportedCategory",
];

export const OSM_SOURCE = "OpenStreetMap (c) OpenStreetMap contributors";

export const CSV_COLUMNS = [
  "name",
  "category",
  "lat",
  "lng",
  "price_per_person",
  "opening_hours",
  "min_group",
  "max_group",
  "tags",
  "source",
  "checked_at",
  "needs_review",
] as const;

const overpassElementSchema = z.object({
  type: z.string(),
  id: z.number(),
  lat: z.number().optional(),
  lon: z.number().optional(),
  center: z.object({ lat: z.number(), lon: z.number() }).optional(),
  tags: z.partialRecord(z.string(), z.string()).optional(),
});

export const overpassResponseSchema = z.object({
  elements: z.array(overpassElementSchema),
});

export type OverpassElement = z.infer<typeof overpassElementSchema>;

export interface DraftPlace {
  name: string;
  category: PlaceCategory;
  lat: number;
  lng: number;
  openingHours: string | null;
  tags: string[];
  checkedAt: string;
}

export type ReportCategory = PlaceCategory | "other";

export interface CategoryStats {
  found: number;
  keptWithHours: number;
  keptWithoutHours: number;
  skipped: Record<SkipReason, number>;
}

export interface CollectReport {
  foundCount: number;
  places: DraftPlace[];
  stats: Record<ReportCategory, CategoryStats>;
}

export interface CategoryRule {
  category: PlaceCategory;
  /** OSM key, e.g. "amenity". */
  key: string;
  values: readonly string[];
  /** When set, the element's cuisine must contain one of these. */
  cuisines?: readonly string[];
}

/** The only place that says which OSM tags become which category. First match wins. */
export const CATEGORY_RULES: readonly CategoryRule[] = [
  {
    category: "snack",
    key: "amenity",
    values: ["cafe", "fast_food"],
    cuisines: ["ice_cream", "dessert", "bubble_tea", "crepe"],
  },
  { category: "snack", key: "amenity", values: ["ice_cream"] },
  { category: "snack", key: "shop", values: ["bakery", "confectionery"] },
  { category: "eat", key: "amenity", values: ["restaurant", "fast_food", "food_court"] },
  { category: "cafe", key: "amenity", values: ["cafe"] },
  { category: "shopping", key: "amenity", values: ["marketplace"] },
  { category: "shopping", key: "shop", values: ["mall", "department_store"] },
  { category: "walk", key: "tourism", values: ["attraction"] },
  { category: "walk", key: "leisure", values: ["park"] },
  { category: "walk", key: "highway", values: ["pedestrian"] },
];

export function buildOverpassQuery(box: BoundingBox, timeoutSeconds: number): string {
  const area = [box.southLat, box.westLng, box.northLat, box.eastLng].map(String).join(",");
  const lines = [`[out:json][timeout:${String(timeoutSeconds)}];`, "("];
  for (const rule of CATEGORY_RULES) {
    const cuisine = rule.cuisines ? `["cuisine"~"${rule.cuisines.join("|")}"]` : "";
    for (const kind of ["node", "way", "relation"]) {
      lines.push(`  ${kind}["${rule.key}"~"^(${rule.values.join("|")})$"]["name"]${cuisine}(${area});`);
    }
  }
  lines.push(");", "out center tags;");
  return lines.join("\n");
}

function cuisineValues(cuisine: string | undefined): string[] {
  return (cuisine ?? "").split(";").map((value) => value.trim().toLowerCase());
}

export function mapCategory(tags: Readonly<Partial<Record<string, string>>>): PlaceCategory | null {
  for (const rule of CATEGORY_RULES) {
    const value = tags[rule.key];
    if (value === undefined || !rule.values.includes(value)) continue;
    if (rule.cuisines) {
      const cuisines = cuisineValues(tags.cuisine);
      if (!rule.cuisines.some((wanted) => cuisines.includes(wanted))) continue;
    }
    return rule.category;
  }
  return null;
}

export function mapTags(cuisine: string | undefined): string[] {
  if (!cuisine) return [];
  return cuisineValues(cuisine).includes("seafood") ? ["seafood"] : [];
}

const OSM_DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const;
export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export type Day = (typeof DAYS)[number];
export const TIME_RANGE = /^(\d{2}):(\d{2})-(\d{2}):(\d{2})$/;
export const MINUTES_PER_DAY = 24 * 60;

export type HoursResult = { isConverted: true; value: string } | { isConverted: false };

export function parseClock(hour: string, minute: string): number | null {
  const hours = Number(hour);
  const minutes = Number(minute);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

/**
 * Converts simple OSM opening_hours ("Mo-Fr 07:00-11:00,13:00-22:00; Sa 08:00-23:00")
 * to "Mon-Fri 07:00-11:00|Mon-Fri 13:00-22:00|Sat 08:00-23:00".
 * Anything not understood, or with overlapping ranges, is rejected.
 */
export function convertOpeningHours(osmHours: string): HoursResult {
  const failed: HoursResult = { isConverted: false };
  const rules = osmHours
    .trim()
    .split(";")
    .map((rule) => rule.trim());
  if (rules.length === 0 || rules.some((rule) => rule === "")) return failed;

  const output: string[] = [];
  const intervalsByDay: [number, number][][] = OSM_DAYS.map(() => []);

  for (const rule of rules) {
    const match = /^([A-Z][a-z])(?:-([A-Z][a-z]))? (\S+)$/.exec(rule);
    if (!match) return failed;
    const firstDay = match[1];
    const lastDay: string | undefined = match.at(2);
    const timesText = match[3];
    const firstIndex = OSM_DAYS.indexOf(firstDay as (typeof OSM_DAYS)[number]);
    const lastIndex =
      lastDay === undefined ? firstIndex : OSM_DAYS.indexOf(lastDay as (typeof OSM_DAYS)[number]);
    if (firstIndex < 0 || lastIndex < firstIndex) return failed;

    const dayLabel =
      firstIndex === lastIndex
        ? DAYS[firstIndex]
        : `${DAYS[firstIndex]}-${DAYS[lastIndex]}`;

    for (const rangeText of timesText.split(",")) {
      const range = TIME_RANGE.exec(rangeText);
      if (!range) return failed;
      const start = parseClock(range[1], range[2]);
      const end = parseClock(range[3], range[4]);
      if (start === null || end === null || start === end) return failed;
      const endMinutes = end < start ? end + MINUTES_PER_DAY : end;
      for (let day = firstIndex; day <= lastIndex; day += 1) {
        intervalsByDay[day].push([start, endMinutes]);
      }
      output.push(`${dayLabel} ${rangeText}`);
    }
  }

  for (const intervals of intervalsByDay) {
    const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
    for (let index = 1; index < sorted.length; index += 1) {
      if (sorted[index][0] < sorted[index - 1][1]) return failed;
    }
  }

  return { isConverted: true, value: output.join("|") };
}

export function todayInHoChiMinh(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function isInsideBox(lat: number, lng: number, box: BoundingBox): boolean {
  return (
    lat >= box.southLat && lat <= box.northLat && lng >= box.westLng && lng <= box.eastLng
  );
}

function emptyStats(): CategoryStats {
  return {
    found: 0,
    keptWithHours: 0,
    keptWithoutHours: 0,
    skipped: { duplicateName: 0, outsideBbox: 0, missingName: 0, unsupportedCategory: 0 },
  };
}

export function collectPlaces(
  elements: readonly OverpassElement[],
  box: BoundingBox,
  checkedAt: string,
): CollectReport {
  const stats: Record<ReportCategory, CategoryStats> = {
    eat: emptyStats(),
    cafe: emptyStats(),
    shopping: emptyStats(),
    walk: emptyStats(),
    snack: emptyStats(),
    other: emptyStats(),
  };
  const places: DraftPlace[] = [];
  const seenNames = new Set<string>();

  for (const element of elements) {
    const tags = element.tags ?? {};
    const category = mapCategory(tags);
    const entry = stats[category ?? "other"];
    entry.found += 1;
    if (category === null) {
      entry.skipped.unsupportedCategory += 1;
      continue;
    }
    const name = tags.name?.trim();
    if (!name) {
      entry.skipped.missingName += 1;
      continue;
    }
    const lat = element.lat ?? element.center?.lat;
    const lng = element.lon ?? element.center?.lon;
    if (lat === undefined || lng === undefined || !isInsideBox(lat, lng, box)) {
      entry.skipped.outsideBbox += 1;
      continue;
    }
    if (seenNames.has(name)) {
      entry.skipped.duplicateName += 1;
      continue;
    }
    seenNames.add(name);
    const hours = convertOpeningHours(tags.opening_hours ?? "");
    if (hours.isConverted) entry.keptWithHours += 1;
    else entry.keptWithoutHours += 1;
    places.push({
      name,
      category,
      lat,
      lng,
      openingHours: hours.isConverted ? hours.value : null,
      tags: mapTags(tags.cuisine),
      checkedAt,
    });
  }

  return { foundCount: elements.length, places, stats };
}

export function escapeCsv(value: string): string {
  return /[",\n\r]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

export function toCsv(places: readonly DraftPlace[]): string {
  const rows = places.map((place) =>
    [
      place.name,
      place.category,
      String(place.lat),
      String(place.lng),
      "",
      place.openingHours ?? "",
      "",
      "",
      place.tags.join("|"),
      OSM_SOURCE,
      place.checkedAt,
      "yes",
    ]
      .map(escapeCsv)
      .join(","),
  );
  return [CSV_COLUMNS.join(","), ...rows].join("\n") + "\n";
}
