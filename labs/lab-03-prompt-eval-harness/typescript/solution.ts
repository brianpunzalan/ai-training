/**
 * Lab 03 — Mini Prompt-Eval Harness (reference solution).
 *
 * Run from the lab directory:  npx tsx typescript/solution.ts
 */

import { chat } from "../../_shared/llmClient";

const LABELS = ["positive", "negative", "neutral"] as const;

interface TestCase {
  input: string;
  expected: string;
}

// ---------------------------------------------------------------------------
// Test set
// ---------------------------------------------------------------------------

const TEST_CASES: TestCase[] = [
  { input: "Absolutely love this keyboard, best purchase I've made all year!", expected: "positive" },
  { input: "It broke after two days and support never answered my emails.", expected: "negative" },
  { input: "The package arrived on Tuesday. It contains a phone case.", expected: "neutral" },
  { input: "Exceeded my expectations — the battery lasts a full week.", expected: "positive" },
  { input: "Total waste of money. The screen scratched in my pocket on day one.", expected: "negative" },
  { input: "It's a stapler. It staples paper. Does what it says.", expected: "neutral" },
  { input: "I was skeptical at first, but honestly, this blender is fantastic.", expected: "positive" },
  { input: "Not worth it. Flimsy plastic, misleading photos, slow shipping.", expected: "negative" },
];

// ---------------------------------------------------------------------------
// Prompt variants (system prompts)
// ---------------------------------------------------------------------------

const V1_BARE = "Classify the sentiment of the review.";

const V2_CONSTRAINED = `Classify the sentiment of the product review.

Rules:
- Reply with exactly ONE word: positive, negative, or neutral.
- Lowercase only. No punctuation, no explanations, no extra words.
`;

const V3_FEW_SHOT =
  V2_CONSTRAINED +
  `
Examples:
Review: "This charger is brilliant, my phone is full in 20 minutes."
Answer: positive

Review: "Arrived cracked and the seller ignored my refund request."
Answer: negative

Review: "The manual is 12 pages long and printed in four languages."
Answer: neutral
`;

const VARIANTS: Record<string, string> = {
  "V1 bare": V1_BARE,
  "V2 constrained": V2_CONSTRAINED,
  "V3 few-shot": V3_FEW_SHOT,
};

// ---------------------------------------------------------------------------
// Task 1 — The grader
// ---------------------------------------------------------------------------

function grade(output: string, expected: string): boolean {
  const text = output.toLowerCase();
  if (!text.includes(expected)) return false;
  return !LABELS.filter((l) => l !== expected).some((other) => text.includes(other));
}

// ---------------------------------------------------------------------------
// Task 3 — The runner
// ---------------------------------------------------------------------------

interface Row extends TestCase {
  output: string;
  passed: boolean;
}

async function runEval(variants: Record<string, string>, cases: TestCase[]): Promise<void> {
  const results: Record<string, Row[]> = {};

  for (const [name, systemPrompt] of Object.entries(variants)) {
    const rows: Row[] = [];
    for (const testCase of cases) {
      const output = String(
        await chat([{ role: "user", content: `Review: "${testCase.input}"` }], {
          system: systemPrompt,
          temperature: 0.0,
          maxTokens: 50,
        }),
      ).trim();
      rows.push({ ...testCase, output, passed: grade(output, testCase.expected) });
    }
    results[name] = rows;
  }

  // Scoreboard
  console.log(`\n${"variant".padEnd(18)} ${"pass".padStart(4)} ${"total".padStart(5)} ${"rate".padStart(7)}`);
  console.log("-".repeat(38));
  for (const [name, rows] of Object.entries(results)) {
    const passed = rows.filter((r) => r.passed).length;
    const rate = `${Math.round((passed / rows.length) * 100)}%`;
    console.log(`${name.padEnd(18)} ${String(passed).padStart(4)} ${String(rows.length).padStart(5)} ${rate.padStart(7)}`);
  }

  // Failure analysis — this is where the learning happens
  console.log("\nFailures:");
  let anyFailures = false;
  for (const [name, rows] of Object.entries(results)) {
    for (const r of rows.filter((r) => !r.passed)) {
      anyFailures = true;
      console.log(`  [${name}] expected='${r.expected}'`);
      console.log(`    review: ${r.input}`);
      console.log(`    output: ${JSON.stringify(r.output)}`);
    }
  }
  if (!anyFailures) {
    console.log("  none — your evals are too easy for this model. Add harder cases!");
  }
}

async function main(): Promise<void> {
  const totalCalls = Object.keys(VARIANTS).length * TEST_CASES.length;
  console.log(`Running ${Object.keys(VARIANTS).length} variants x ${TEST_CASES.length} cases = ${totalCalls} calls at temperature 0 ...`);
  await runEval(VARIANTS, TEST_CASES);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
