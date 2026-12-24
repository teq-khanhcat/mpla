import { access, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { canWriteFile } from "../src/lib/file-guard";
import { finalizeReview } from "../src/lib/places-finalize";

const REVIEW_PATH = path.join("data", "places.review.csv");
const OUTPUT_PATH = path.join("data", "places.csv");

async function exists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function main(): Promise<number> {
  const isForced = process.argv.includes("--force");

  let reviewText: string;
  try {
    reviewText = await readFile(REVIEW_PATH, "utf8");
  } catch {
    console.error(`${REVIEW_PATH} does not exist. Nothing was written.`);
    return 1;
  }

  const result = finalizeReview(reviewText);
  for (const error of result.errors) {
    console.log(`  row ${String(error.row)}, ${error.column}: ${error.reason}`);
  }
  console.log(`Kept (approved): ${String(result.keptCount)}`);
  console.log(`Skipped (not approved): ${String(result.skippedCount)}`);
  console.log(`Rejected (missing required fields): ${String(result.rejectedCount)}`);

  const hasHeaderError = result.errors.some((error) => error.row === 1);
  if (hasHeaderError) {
    console.error("The review file header is invalid. Nothing was written.");
    return 1;
  }
  if (!canWriteFile(await exists(OUTPUT_PATH), isForced)) {
    console.error(`${OUTPUT_PATH} already exists. Nothing was written. Pass --force to overwrite it.`);
    return 1;
  }
  await writeFile(OUTPUT_PATH, result.csvText, "utf8");
  console.log(`Written to ${OUTPUT_PATH}`);
  return result.rejectedCount > 0 ? 1 : 0;
}

main()
  .then((code) => {
    process.exitCode = code;
  })
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
