import { parse } from "csv-parse/sync";
import { PLACE_CATEGORIES, type OverpassElement, type PlaceCategory } from "./osm-places";

export type Quota = Record<PlaceCategory, number>;

export const DEFAULT_SEED = 1;
export const DEFAULT_QUOTA_TEXT = "eat=160,cafe=70,snack=30,shopping=12,walk=28";
const CHAIN_MIN_COUNT = 3;

export type QuotaResult = { isValid: true; quota: Quota } | { isValid: false; reason: string };

/** Parses "eat=7,cafe=4". A category that is not listed gets quota 0. */
export function parseQuota(text: string): QuotaResult {
  const quota: Quota = { eat: 0, cafe: 0, shopping: 0, walk: 0, snack: 0 };
  const seen = new Set<string>();
  for (const part of text.split(",").map((item) => item.trim())) {
    const match = /^([a-z]+)=(\d+)$/.exec(part);
    if (!match) return { isValid: false, reason: `bad quota item "${part}", use category=number` };
    const category = PLACE_CATEGORIES.find((name) => name === match[1]);
    if (category === undefined) {
      return {
        isValid: false,
        reason: `unknown category "${match[1]}", use: ${PLACE_CATEGORIES.join(", ")}`,
      };
    }
    if (seen.has(category)) return { isValid: false, reason: `category "${category}" is listed twice` };
    seen.add(category);
    quota[category] = Number(match[2]);
  }
  return { isValid: true, quota };
}

export interface SuggestOptions {
  seed: number;
  quota: Quota;
  isExcludingChains: boolean;
  excludedNames?: ReadonlySet<string>;
  preferHours?: boolean;
}

export interface CategorySuggestion {
  category: PlaceCategory;
  quota: number;
  draftRowCount: number;
  draftRowsWithHours: number;
  excludedRowCount: number;
  poolCount: number;
  poolRowsWithHours: number;
  names: string[];
  shortfall: number;
}

export interface SuggestResult {
  categories: CategorySuggestion[];
  excludedChainNames: string[];
}

interface DraftRow {
  name: string;
  category: PlaceCategory;
  hasHours: boolean;
}

function normalizeText(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/đ/g, "d");
}

function isExcludedPlace(
  name: string,
  tags: Readonly<Partial<Record<string, string>>>,
): boolean {
  const normalizedName = normalizeText(name);
  const normalizedDetails = normalizeText(`${name} ${tags.cuisine ?? ""}`);
  const amenity = normalizeText(tags.amenity ?? "");
  const shop = normalizeText(tags.shop ?? "");
  const tourism = normalizeText(tags.tourism ?? "");
  const office = normalizeText(tags.office ?? "");
  const building = normalizeText(tags.building ?? "");
  const vegetarianDiet =
    ["yes", "only"].includes(normalizeText(tags["diet:vegetarian"] ?? "")) ||
    ["yes", "only"].includes(normalizeText(tags["diet:vegan"] ?? ""));

  return (
    /(?:chay|vegetarian|vegan|veggie|plant\s+based)/.test(normalizedDetails) ||
    vegetarianDiet ||
    amenity === "marketplace" ||
    shop === "market" ||
    /\b(?:cho|market)\b/.test(normalizedName) ||
    ["convenience", "supermarket", "grocery", "greengrocer"].includes(shop) ||
    /\b(?:tap\s*hoa|grocery|convenience\s*store|supermarket)\b/.test(normalizedName) ||
    amenity === "canteen" ||
    /\b(?:canteen|can(?:g)?\s*tin)\b/.test(normalizedName) ||
    office === "government" ||
    tags.government !== undefined ||
    ["government", "public"].includes(building) ||
    ["townhall", "courthouse"].includes(amenity) ||
    /\b(?:co\s*quan|uy\s*ban|ubnd|government\s*office|people'?s\s*committee)\b/.test(normalizedName) ||
    ["hotel", "motel", "hostel", "guest_house", "apartment"].includes(tourism) ||
    /\b(?:hotel|motel|hostel|guest\s*house|khach\s*san)\b/.test(normalizedName) ||
    shop === "massage" ||
    ["apartments", "residential", "dormitory"].includes(building) ||
    /\bchung\s*cu\b/.test(normalizedName) ||
    amenity === "bus_station" ||
    normalizeText(tags.public_transport ?? "") === "platform" ||
    /\b(?:bus|transport|pick.?up|drop.?off|diem\s*don\s*tra)\b/.test(normalizedName)
  );
}

export function excludedPlaceNames(elements: readonly OverpassElement[]): Set<string> {
  const names = new Set<string>();
  for (const element of elements) {
    const name = element.tags?.name?.trim();
    if (name && isExcludedPlace(name, element.tags ?? {})) names.add(name);
  }
  return names;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function readDraftRows(draftCsvText: string): DraftRow[] {
  const records = parse(draftCsvText, {
    bom: true,
    skip_empty_lines: true,
    relax_column_count: true,
  });
  if (records.length === 0) throw new Error("the draft is empty, header row is required");
  const header = records[0].map((column) => column.trim());
  const nameIndex = header.indexOf("name");
  const categoryIndex = header.indexOf("category");
  const hoursIndex = header.indexOf("opening_hours");
  if (nameIndex < 0 || categoryIndex < 0) {
    throw new Error("the draft needs name and category columns");
  }
  const rows: DraftRow[] = [];
  for (const cells of records.slice(1)) {
    const name = cells.at(nameIndex)?.trim() ?? "";
    const category = PLACE_CATEGORIES.find((item) => item === cells.at(categoryIndex)?.trim());
    if (name === "" || category === undefined) continue;
    const hours = hoursIndex < 0 ? "" : (cells.at(hoursIndex)?.trim() ?? "");
    rows.push({ name, category, hasHours: hours !== "" });
  }
  return rows;
}

/** Pure sampling: the same draft text and options always give the same result. */
export function suggestQueue(draftCsvText: string, options: SuggestOptions): SuggestResult {
  const rows = readDraftRows(draftCsvText);
  const excludedNames = options.excludedNames ?? new Set<string>();

  const nameCounts = new Map<string, number>();
  for (const row of rows) nameCounts.set(row.name, (nameCounts.get(row.name) ?? 0) + 1);
  const excludedChainNames = options.isExcludingChains
    ? [...nameCounts].filter(([, count]) => count >= CHAIN_MIN_COUNT).map(([name]) => name)
    : [];
  const excluded = new Set(excludedChainNames);

  const random = mulberry32(options.seed);
  const takenNames = new Set<string>();
  const categories: CategorySuggestion[] = [];

  for (const category of PLACE_CATEGORIES) {
    const categoryRows = rows.filter((row) => row.category === category);
    const candidateRows = categoryRows.filter((row) => !excludedNames.has(row.name));
    const pool = new Map<string, DraftRow>();
    for (const row of candidateRows) {
      if (excluded.has(row.name) || takenNames.has(row.name)) continue;
      const known = pool.get(row.name);
      if (known === undefined || (!known.hasHours && row.hasHours)) pool.set(row.name, row);
    }
    const candidates = [...pool.values()];
    const ordered = options.preferHours
      ? [
          ...shuffle(candidates.filter((row) => row.hasHours), random),
          ...shuffle(candidates.filter((row) => !row.hasHours), random),
        ]
      : shuffle(candidates, random);
    const names = ordered.slice(0, options.quota[category]).map((row) => row.name);
    for (const name of names) takenNames.add(name);
    const poolRowsWithHours = candidates.filter((row) => row.hasHours);
    categories.push({
      category,
      quota: options.quota[category],
      draftRowCount: categoryRows.length,
      draftRowsWithHours: categoryRows.filter((row) => row.hasHours).length,
      excludedRowCount: categoryRows.filter((row) => excludedNames.has(row.name)).length,
      poolCount: candidates.length,
      poolRowsWithHours: poolRowsWithHours.length,
      names,
      shortfall: Math.max(0, options.quota[category] - names.length),
    });
  }
  return { categories, excludedChainNames };
}

export function queueToText(result: SuggestResult): string {
  const names = result.categories.flatMap((entry) => entry.names);
  return names.length === 0 ? "" : `${names.join("\n")}\n`;
}
