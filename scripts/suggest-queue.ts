import { access, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { canWriteFile } from "../src/lib/file-guard";
import {
  DEFAULT_QUOTA_TEXT,
  DEFAULT_SEED,
  excludedPlaceNames,
  parseQuota,
  queueToText,
  suggestQueue,
} from "../src/lib/research-queue";
import { overpassResponseSchema } from "../src/lib/osm-places";

const DRAFT_PATH = path.join("data", "places.draft.csv");
const RAW_PATH = path.join("data", "raw", "overpass.json");
const QUEUE_PATH = path.join("data", "research-queue.txt");

function readOption(args: readonly string[], name: string): string | undefined {
  const index = args.indexOf(name);
  return index < 0 ? undefined : args.at(index + 1);
}

async function exists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function readExcludedNames(): Promise<Set<string>> {
  let rawText: string;
  try {
    rawText = await readFile(RAW_PATH, "utf8");
  } catch (error) {
    throw new Error(
      `${RAW_PATH} could not be read. Run pnpm places:collect first. ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  let rawJson: unknown;
  try {
    rawJson = JSON.parse(rawText);
  } catch {
    throw new Error(`${RAW_PATH} is not valid JSON.`);
  }
  const parsed = overpassResponseSchema.safeParse(rawJson);
  if (!parsed.success) {
    throw new Error(`Unexpected ${RAW_PATH} shape: ${parsed.error.message}`);
  }
  return excludedPlaceNames(parsed.data.elements);
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const isForced = args.includes("--force");
  const isExcludingChains = args.includes("--exclude-chains");
  const isPreferringHours = args.includes("--prefer-hours");

  const seedText = readOption(args, "--seed") ?? String(DEFAULT_SEED);
  if (!/^\d+$/.test(seedText)) {
    console.error(`--seed must be a whole number, got "${seedText}".`);
    return 1;
  }
  const quotaText = readOption(args, "--quota") ?? DEFAULT_QUOTA_TEXT;
  const quotaResult = parseQuota(quotaText);
  if (!quotaResult.isValid) {
    console.error(`--quota: ${quotaResult.reason}`);
    return 1;
  }

  // Check first so an existing queue is never replaced by accident.
  if (!canWriteFile(await exists(QUEUE_PATH), isForced)) {
    console.error(`${QUEUE_PATH} already exists. Nothing was written. Pass --force to overwrite it.`);
    return 1;
  }

  let draftText: string;
  try {
    draftText = await readFile(DRAFT_PATH, "utf8");
  } catch {
    console.error(`${DRAFT_PATH} does not exist. Run the OSM collector first.`);
    return 1;
  }

  const seed = Number(seedText);
  const result = suggestQueue(draftText, {
    seed,
    quota: quotaResult.quota,
    isExcludingChains,
    excludedNames: await readExcludedNames(),
    preferHours: isPreferringHours,
  });

  console.log(`Seed: ${String(seed)}`);
  console.log(`Quota: ${quotaText}`);
  console.log(`Exclude chains: ${isExcludingChains ? "yes" : "no"}`);
  console.log(`Prefer hours: ${isPreferringHours ? "yes" : "no"}`);
  if (isExcludingChains) {
    console.log(`Excluded chain names (3+ rows): ${result.excludedChainNames.join(", ") || "none"}`);
  }
  console.log("");
  for (const entry of result.categories) {
    console.log(
      `${entry.category}: quota ${String(entry.quota)}, draft rows ${String(entry.draftRowCount)}, ` +
        `excluded ${String(entry.excludedRowCount)}, eligible pool ${String(entry.poolCount)}, ` +
        `eligible rows with hours ${String(entry.poolRowsWithHours)}`,
    );
    for (const name of entry.names) console.log(`  - ${name}`);
    if (entry.shortfall > 0) {
      console.log(`  ! shortfall: wanted ${String(entry.quota)}, only ${String(entry.names.length)} available`);
    }
  }

  const queueText = queueToText(result);
  await writeFile(QUEUE_PATH, queueText, { encoding: "utf8", flag: isForced ? "w" : "wx" });
  const selectedCount = result.categories.reduce((total, entry) => total + entry.names.length, 0);
  console.log(`\nWritten ${String(selectedCount)} names to ${QUEUE_PATH}. The owner must approve it before any research.`);
  return 0;
}

main()
  .then((code) => {
    process.exitCode = code;
  })
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
