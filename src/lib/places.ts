import { parse } from "csv-parse/sync";
import { inArray } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { z } from "zod";
import * as schema from "../db/schema";
import {
  DAYS,
  DISTRICT_1_BBOX,
  isInsideBox,
  MINUTES_PER_DAY,
  parseClock,
  PLACE_CATEGORIES,
  TIME_RANGE,
  type Day,
  type PlaceCategory,
} from "./osm-places";

export const REQUIRED_COLUMNS = [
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
] as const;

export interface OpeningRange {
  days: Day[];
  open: string;
  close: string;
  crossesMidnight: boolean;
}

export interface Place {
  name: string;
  category: PlaceCategory;
  lat: number;
  lng: number;
  pricePerPersonVnd: number;
  openingHours: OpeningRange[];
  minGroup: number;
  maxGroup: number;
  tags: string[];
  source: string;
  checkedAt: Date;
}

export interface PlaceError {
  row: number;
  column: string;
  reason: string;
}

export interface ParsePlacesResult {
  places: Place[];
  errors: PlaceError[];
  invalidRowCount: number;
}

type HoursResult = { isValid: true; ranges: OpeningRange[] } | { isValid: false; reason: string };

const DAY_RULE = /^([A-Z][a-z]{2})(?:-([A-Z][a-z]{2}))? (\S+)$/;
const HOURS_EXAMPLE = 'e.g. "Mon-Fri 07:00-22:00|Sat-Sun 08:00-23:00"';

function parseDay(text: string): number {
  return DAYS.findIndex((day) => day === text);
}

export function parseOpeningHours(text: string): HoursResult {
  const ranges: OpeningRange[] = [];
  const intervalsByDay: [number, number][][] = DAYS.map(() => []);

  for (const segment of text.split("|").map((part) => part.trim())) {
    const match = DAY_RULE.exec(segment);
    if (!match) return { isValid: false, reason: `bad hours "${segment}", ${HOURS_EXAMPLE}` };
    const firstIndex = parseDay(match[1]);
    const lastDay: string | undefined = match.at(2);
    const lastIndex = lastDay === undefined ? firstIndex : parseDay(lastDay);
    if (firstIndex < 0 || lastIndex < firstIndex) {
      return { isValid: false, reason: `bad day or day range in "${segment}"` };
    }
    const time = TIME_RANGE.exec(match[3]);
    const open = time ? parseClock(time[1], time[2]) : null;
    const close = time ? parseClock(time[3], time[4]) : null;
    if (!time || open === null || close === null || open === close) {
      return { isValid: false, reason: `bad time range in "${segment}", use HH:MM-HH:MM` };
    }
    const isPastMidnight = close < open;
    const days = DAYS.slice(firstIndex, lastIndex + 1);
    for (let day = firstIndex; day <= lastIndex; day += 1) {
      intervalsByDay[day].push([open, isPastMidnight ? close + MINUTES_PER_DAY : close]);
    }
    ranges.push({
      days,
      open: `${time[1]}:${time[2]}`,
      close: `${time[3]}:${time[4]}`,
      crossesMidnight: isPastMidnight,
    });
  }

  for (const intervals of intervalsByDay) {
    const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
    for (let index = 1; index < sorted.length; index += 1) {
      if (sorted[index][0] < sorted[index - 1][1]) {
        return { isValid: false, reason: "opening ranges overlap on the same day" };
      }
    }
  }
  return { isValid: true, ranges };
}

const integerText = (label: string) =>
  z
    .string(`${label} is required`)
    .regex(/^\d+$/, `${label} must be a whole number`)
    .transform(Number)
    .pipe(z.number().int().max(Number.MAX_SAFE_INTEGER, `${label} is too large`));

const decimalText = (label: string) =>
  z
    .string(`${label} is required`)
    .regex(/^-?\d+(\.\d+)?$/, `${label} must be a decimal number`)
    .transform(Number);

const checkedAtSchema = z
  .string("checked_at is required")
  .regex(/^\d{4}-\d{2}-\d{2}$/, "checked_at must be an ISO date like 2026-12-22")
  .transform((text, ctx) => {
    const date = new Date(`${text}T00:00:00Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== text) {
      ctx.addIssue({ code: "custom", message: "checked_at is not a real date" });
      return z.NEVER;
    }
    return date;
  });

const hoursSchema = z.string("opening_hours is required").transform((text, ctx) => {
  const result = parseOpeningHours(text);
  if (!result.isValid) {
    ctx.addIssue({ code: "custom", message: result.reason });
    return z.NEVER;
  }
  return result.ranges;
});

const tagsSchema = z
  .string("tags is required")
  .transform((text) => text.split("|").map((tag) => tag.trim()))
  .pipe(z.array(z.string().min(1, "tags has an empty item")).min(1));

export const placeRowSchema = z
  .object({
    name: z.string("name is required").min(1, "name is required"),
    category: z.enum(PLACE_CATEGORIES, `category must be one of: ${PLACE_CATEGORIES.join(", ")}`),
    lat: decimalText("lat"),
    lng: decimalText("lng"),
    price_per_person: integerText("price_per_person"),
    opening_hours: hoursSchema,
    min_group: integerText("min_group"),
    max_group: integerText("max_group"),
    tags: tagsSchema,
    source: z.string("source is required").min(1, "source is required"),
    checked_at: checkedAtSchema,
  })
  .superRefine((row, ctx) => {
    if (!isInsideBox(row.lat, row.lng, DISTRICT_1_BBOX)) {
      const box = DISTRICT_1_BBOX;
      ctx.addIssue({
        code: "custom",
        path: ["lat"],
        message: `lat/lng is outside District 1 (lat ${String(box.southLat)}-${String(box.northLat)}, lng ${String(box.westLng)}-${String(box.eastLng)})`,
      });
    }
    if (row.min_group > row.max_group) {
      ctx.addIssue({
        code: "custom",
        path: ["min_group"],
        message: "min_group must be <= max_group",
      });
    }
  })
  .transform(
    (row): Place => ({
      name: row.name,
      category: row.category,
      lat: row.lat,
      lng: row.lng,
      pricePerPersonVnd: row.price_per_person,
      openingHours: row.opening_hours,
      minGroup: row.min_group,
      maxGroup: row.max_group,
      tags: row.tags,
      source: row.source,
      checkedAt: row.checked_at,
    }),
  );

function checkHeader(header: readonly string[]): PlaceError[] {
  const errors: PlaceError[] = [];
  const known: readonly string[] = REQUIRED_COLUMNS;
  for (const column of REQUIRED_COLUMNS) {
    if (!header.includes(column)) {
      errors.push({ row: 1, column, reason: "required column is missing from the header" });
    }
  }
  for (const column of header) {
    if (known.includes(column)) continue;
    errors.push({
      row: 1,
      column,
      reason:
        column === "needs_review"
          ? "leftover needs_review column: review every row, then remove the column"
          : "unknown column",
    });
  }
  return errors;
}

/** Parses and validates CSV text. Pure: no file or database access. */
export function parsePlacesCsv(csvText: string): ParsePlacesResult {
  let records: string[][];
  try {
    records = parse(csvText, {
      bom: true,
      skip_empty_lines: true,
      relax_column_count: true,
      trim: false,
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "CSV could not be read";
    return { places: [], errors: [{ row: 1, column: "(file)", reason }], invalidRowCount: 0 };
  }
  if (records.length === 0) {
    return {
      places: [],
      errors: [{ row: 1, column: "(file)", reason: "file is empty, header row is required" }],
      invalidRowCount: 0,
    };
  }

  const header = records[0].map((column) => column.trim());
  const headerErrors = checkHeader(header);
  if (headerErrors.length > 0) {
    return { places: [], errors: headerErrors, invalidRowCount: 0 };
  }

  const places: Place[] = [];
  const errors: PlaceError[] = [];
  const seenNames = new Set<string>();
  let invalidRowCount = 0;

  // Row numbers are file line numbers: the header is row 1.
  records.slice(1).forEach((cells, index) => {
    const row = index + 2;
    if (cells.length !== header.length) {
      errors.push({
        row,
        column: "(row)",
        reason: `expected ${String(header.length)} columns but found ${String(cells.length)}`,
      });
      invalidRowCount += 1;
      return;
    }
    const raw: Record<string, string> = {};
    header.forEach((column, cellIndex) => {
      const value = cells[cellIndex].trim();
      if (value !== "") raw[column] = value;
    });

    const result = placeRowSchema.safeParse(raw);
    const rowErrors: PlaceError[] = result.success
      ? []
      : result.error.issues.map((issue) => ({
          row,
          column: String(issue.path[0] ?? "(row)"),
          reason: issue.message,
        }));
    if (result.success) {
      if (seenNames.has(result.data.name)) {
        rowErrors.push({ row, column: "name", reason: `duplicate name "${result.data.name}"` });
      } else {
        seenNames.add(result.data.name);
        places.push(result.data);
      }
    }
    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
      invalidRowCount += 1;
    }
  });

  return { places, errors, invalidRowCount };
}

export type PlacesDb = PostgresJsDatabase<typeof schema>;

export async function findExistingPlaceNames(
  db: PlacesDb,
  names: readonly string[],
): Promise<Set<string>> {
  if (names.length === 0) return new Set();
  const rows = await db
    .select({ name: schema.places.name })
    .from(schema.places)
    .where(inArray(schema.places.name, [...names]));
  return new Set(rows.map((row) => row.name));
}

export async function insertPlaces(db: PlacesDb, places: readonly Place[]): Promise<number> {
  if (places.length === 0) return 0;
  await db.insert(schema.places).values(
    places.map((place) => ({
      name: place.name,
      category: place.category,
      lat: place.lat,
      lng: place.lng,
      pricePerPerson: place.pricePerPersonVnd,
      openingHours: place.openingHours,
      minGroup: place.minGroup,
      maxGroup: place.maxGroup,
      tags: place.tags,
      source: place.source,
      checkedAt: place.checkedAt,
    })),
  );
  return places.length;
}
