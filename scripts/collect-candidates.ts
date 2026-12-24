import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  buildOverpassQuery,
  collectPlaces,
  DISTRICT_1_BBOX,
  overpassResponseSchema,
  SKIP_REASONS,
  todayInHoChiMinh,
  toCsv,
  type ReportCategory,
  type SkipReason,
} from "../src/lib/osm-places";

const OVERPASS_URL = "https://overpass-api.de/api/interpreter";
const USER_AGENT = "mpla-group-outing-planner/0.1 (places candidate collector; one-off request)";
const REQUEST_TIMEOUT_MS = 90_000;
const QUERY_TIMEOUT_SECONDS = 60;
const RAW_PATH = path.join("data", "raw", "overpass.json");
const DRAFT_PATH = path.join("data", "places.draft.csv");

const SKIP_LABELS: Record<SkipReason, string> = {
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

  console.log(`Written to ${DRAFT_PATH}: ${String(report.places.length)}`);
  console.log("");
  const categories = Object.keys(report.stats) as ReportCategory[];
  const rows = categories.map((category) => {
    const entry = report.stats[category];
    const skipped = SKIP_REASONS.filter((reason) => entry.skipped[reason] > 0)
      .map((reason) => `${SKIP_LABELS[reason]}=${String(entry.skipped[reason])}`)
      .join(", ");
    return [
      category,
      String(entry.found),
      String(entry.keptWithHours),
      String(entry.keptWithoutHours),
      skipped || "-",
    ];
  });
  const table = [["category", "found", "kept with hours", "kept without hours", "skipped (by reason)"], ...rows];
  for (const row of table) {
    console.log(row.map((cell, index) => cell.padEnd(index === 4 ? 0 : [10, 7, 17, 20][index])).join(" ").trimEnd());
  }
  console.log(`\nTotal found: ${String(report.foundCount)}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
