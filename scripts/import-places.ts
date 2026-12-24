import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  findExistingPlaceNames,
  insertPlaces,
  parsePlacesCsv,
  type PlacesDb,
} from "../src/lib/places";

const DEFAULT_CSV_PATH = path.join("data", "places.csv");

async function loadDb(): Promise<PlacesDb> {
  const { db } = await import("../src/db/client");
  return db;
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const isApply = args.includes("--apply");
  const csvPath = args.find((arg) => !arg.startsWith("--")) ?? DEFAULT_CSV_PATH;

  let csvText: string;
  try {
    csvText = await readFile(csvPath, "utf8");
  } catch {
    console.error(`${csvPath} does not exist. Create it first (see docs/places-data.md); nothing was validated or imported.`);
    return 1;
  }

  const { places, errors, invalidRowCount } = parsePlacesCsv(csvText);

  if (errors.length > 0) {
    console.log("Errors (row, column, reason):");
    for (const error of errors) {
      console.log(`  row ${String(error.row)}, ${error.column}: ${error.reason}`);
    }
  }

  const hasDatabase = isApply || Boolean(process.env.DATABASE_URL);
  let existingCount: number | null = null;
  let insertedCount: number | null = null;
  if (hasDatabase) {
    const db = await loadDb();
    const existingNames = await findExistingPlaceNames(
      db,
      places.map((place) => place.name),
    );
    existingCount = existingNames.size;
    if (isApply) {
      insertedCount = await insertPlaces(
        db,
        places.filter((place) => !existingNames.has(place.name)),
      );
    }
  }

  console.log("");
  console.log(`File: ${csvPath}`);
  console.log(`Valid rows: ${String(places.length)}`);
  console.log(`Invalid rows: ${String(invalidRowCount)}`);
  console.log(
    `Already in database (skipped): ${existingCount === null ? "not checked (DATABASE_URL is not set)" : String(existingCount)}`,
  );
  console.log(
    `Newly inserted: ${insertedCount === null ? "0 (dry run, use --apply to write)" : String(insertedCount)}`,
  );
  return errors.length > 0 ? 1 : 0;
}

main()
  .then((code) => {
    // The shared database client keeps its connection open, so exit explicitly.
    process.exit(code);
  })
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
