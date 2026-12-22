import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  buildOverpassQuery,
  collectPlaces,
  overpassResponseSchema,
  SKIP_REASONS,
  todayInHoChiMinh,
  toCsv,
  type BoundingBox,
  type SkipReason,
} from "../src/lib/osm-places";

// Edit these four numbers to change the search area (decimal degrees).
const DISTRICT_1_BBOX: BoundingBox = {
  southLat: 10.76,
  westLng: 106.683,
  northLat: 10.795,
  eastLng: 106.715,
};

const OVERPASS_URL = "https://overpass-api.de/api/interpreter";
const USER_AGENT = "mpla-group-outing-planner/0.1 (places candidate collector; one-off request)";
const REQUEST_TIMEOUT_MS = 90_000;
const QUERY_TIMEOUT_SECONDS = 60;
const RAW_PATH = path.join("data", "raw", "overpass.json");
const DRAFT_PATH = path.join("data", "places.draft.csv");

const SKIP_LABELS: Record<SkipReason, string> = {
  unconvertibleHours: "opening_hours cannot be converted safely",
  duplicateName: "duplicate name",
  outsideBbox: "outside bbox (or no coordinates)",
  missingName: "missing name",
  unsupportedCategory: "unsupported category",
};

async function fetchRaw(): Promise<string> {
  const query = buildOverpassQuery(DISTRICT_1_BBOX, QUERY_TIMEOUT_SECONDS);
  let response: Response;
  try {
    response = await fetch(OVERPASS_URL, {
      method: "POST",
      headers: {
        "User-Agent": USER_AGENT,
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: new URLSearchParams({ data: query }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new Error(`Overpass did not answer within ${String(REQUEST_TIMEOUT_MS / 1000)}s. Try again later.`);
    }
    throw new Error(`Could not reach Overpass: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (response.status === 429 || response.status === 504) {
    throw new Error(`Overpass is busy (HTTP ${String(response.status)}). Wait a few minutes and retry.`);
  }
  if (!response.ok) {
    throw new Error(`Overpass returned HTTP ${String(response.status)} ${response.statusText}.`);
  }
  return response.text();
}

async function main(): Promise<void> {
  const isOffline = process.argv.includes("--offline");
  let rawText: string;
  if (isOffline) {
    try {
      rawText = await readFile(RAW_PATH, "utf8");
    } catch {
      throw new Error(`--offline needs ${RAW_PATH}. Run once without --offline first.`);
    }
  } else {
    rawText = await fetchRaw();
    await mkdir(path.dirname(RAW_PATH), { recursive: true });
    await writeFile(RAW_PATH, rawText, "utf8");
    console.log(`Saved raw response to ${RAW_PATH}`);
  }

  let json: unknown;
  try {
    json = JSON.parse(rawText);
  } catch {
    throw new Error("Overpass response is not valid JSON.");
  }
  const parsed = overpassResponseSchema.safeParse(json);
  if (!parsed.success) {
    throw new Error(`Unexpected Overpass response shape: ${parsed.error.message}`);
  }

  const report = collectPlaces(parsed.data.elements, DISTRICT_1_BBOX, todayInHoChiMinh(new Date()));
  await mkdir(path.dirname(DRAFT_PATH), { recursive: true });
  await writeFile(DRAFT_PATH, toCsv(report.places), "utf8");

  console.log(`Found: ${String(report.foundCount)}`);
  console.log(`Written to ${DRAFT_PATH}: ${String(report.places.length)}`);
  console.log("Skipped:");
  for (const reason of SKIP_REASONS) {
    console.log(`  ${SKIP_LABELS[reason]}: ${String(report.skipped[reason])}`);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
