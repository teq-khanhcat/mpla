import { z } from "zod";

export interface BoundingBox {
  southLat: number;
  westLng: number;
  northLat: number;
  eastLng: number;
}

export type PlaceCategory = "eat" | "cafe" | "shopping" | "snack";

export type SkipReason =
  | "unconvertibleHours"
  | "duplicateName"
  | "outsideBbox"
  | "missingName"
  | "unsupportedCategory";

export const SKIP_REASONS: readonly SkipReason[] = [
  "unconvertibleHours",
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
  openingHours: string;
  tags: string[];
  checkedAt: string;
}

export interface CollectReport {
  foundCount: number;
  places: DraftPlace[];
  skipped: Record<SkipReason, number>;
}

export function buildOverpassQuery(box: BoundingBox, timeoutSeconds: number): string {
  const area = [box.southLat, box.westLng, box.northLat, box.eastLng].map(String).join(",");
  const amenities = "restaurant|cafe|fast_food|ice_cream|food_court";
  const shops = "mall|department_store";
  const lines = [`[out:json][timeout:${String(timeoutSeconds)}];`, "("];
  for (const kind of ["node", "way"]) {
    lines.push(`  ${kind}["amenity"~"^(${amenities})$"]["name"]["opening_hours"](${area});`);
    lines.push(`  ${kind}["shop"~"^(${shops})$"]["name"]["opening_hours"](${area});`);
  }
  lines.push(");", "out center tags;");
  return lines.join("\n");
}

export function mapCategory(tags: Readonly<Partial<Record<string, string>>>): PlaceCategory | null {
  switch (tags.amenity) {
    case "restaurant":
    case "fast_food":
    case "food_court":
      return "eat";
    case "cafe":
      return "cafe";
    case "ice_cream":
      return "snack";
    default:
      break;
  }
  if (tags.shop === "mall" || tags.shop === "department_store") return "shopping";
  return null;
}

export function mapTags(cuisine: string | undefined): string[] {
  if (!cuisine) return [];
  const values = cuisine.split(";").map((value) => value.trim().toLowerCase());
  return values.includes("seafood") ? ["seafood"] : [];
}

const OSM_DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const;
const OUR_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const TIME_RANGE = /^(\d{2}):(\d{2})-(\d{2}):(\d{2})$/;
const MINUTES_PER_DAY = 24 * 60;

export type HoursResult = { isConverted: true; value: string } | { isConverted: false };

function parseClock(hour: string, minute: string): number | null {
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
        ? OUR_DAYS[firstIndex]
        : `${OUR_DAYS[firstIndex]}-${OUR_DAYS[lastIndex]}`;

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

function isInsideBox(lat: number, lng: number, box: BoundingBox): boolean {
  return (
    lat >= box.southLat && lat <= box.northLat && lng >= box.westLng && lng <= box.eastLng
  );
}

export function collectPlaces(
  elements: readonly OverpassElement[],
  box: BoundingBox,
  checkedAt: string,
): CollectReport {
  const skipped: Record<SkipReason, number> = {
    unconvertibleHours: 0,
    duplicateName: 0,
    outsideBbox: 0,
    missingName: 0,
    unsupportedCategory: 0,
  };
  const places: DraftPlace[] = [];
  const seenNames = new Set<string>();

  for (const element of elements) {
    const tags = element.tags ?? {};
    const name = tags.name?.trim();
    if (!name) {
      skipped.missingName += 1;
      continue;
    }
    const category = mapCategory(tags);
    if (category === null) {
      skipped.unsupportedCategory += 1;
      continue;
    }
    const lat = element.lat ?? element.center?.lat;
    const lng = element.lon ?? element.center?.lon;
    if (lat === undefined || lng === undefined || !isInsideBox(lat, lng, box)) {
      skipped.outsideBbox += 1;
      continue;
    }
    const hours = convertOpeningHours(tags.opening_hours ?? "");
    if (!hours.isConverted) {
      skipped.unconvertibleHours += 1;
      continue;
    }
    if (seenNames.has(name)) {
      skipped.duplicateName += 1;
      continue;
    }
    seenNames.add(name);
    places.push({
      name,
      category,
      lat,
      lng,
      openingHours: hours.value,
      tags: mapTags(tags.cuisine),
      checkedAt,
    });
  }

  return { foundCount: elements.length, places, skipped };
}

function escapeCsv(value: string): string {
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
      place.openingHours,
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
