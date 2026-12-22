import { summarizeVietnameseText } from "../src/lib/model";

const input = process.argv.slice(2).join(" ").trim();

async function main(): Promise<void> {
  if (!input) {
    console.error('Usage: pnpm try:model "Một câu tiếng Việt"');
    process.exitCode = 1;
    return;
  }

  const result = await summarizeVietnameseText(input);
  console.log(JSON.stringify(result, null, 2));
  if (!result.success) {
    process.exitCode = 1;
  }
}

void main();
