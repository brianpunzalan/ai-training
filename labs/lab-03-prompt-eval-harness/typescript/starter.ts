/**
 * Lab 03 — Mini Prompt-Eval Harness (starter).
 *
 * Work through the TODOs top to bottom. Run from the lab directory:
 *
 *   npx tsx typescript/starter.ts
 */

import { chat } from "../../_shared/llmClient";

const LABELS = ["positive", "negative", "neutral"] as const;

interface TestCase {
  input: string;
  expected: string;
}

// ---------------------------------------------------------------------------
// Test set — input review + expected label (feel free to add your own)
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
// Task 2 — Three prompt variants (system prompts). Fill in V2 and V3.
// ---------------------------------------------------------------------------

const V1_BARE = "Classify the sentiment of the review.";

// TODO: V2 — keep the task, ADD strict output rules:
//   exactly one word, lowercase, from {positive, negative, neutral},
//   no punctuation / explanations / extra words.
const V2_CONSTRAINED = `Classify the sentiment of the product review.
`;

// TODO: V3 — V2 plus three worked examples (one per label), e.g.
//   Review: "..."
//   Answer: positive
const V3_FEW_SHOT = V2_CONSTRAINED + `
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
  // TODO: pass iff the expected label appears in the (lowercased) output
  // AND neither of the other two labels does.
  //
  // The second condition catches waffling like "mostly positive with some
  // negative undertones" — for a classifier, that's a failure.
  throw new Error("Task 1: implement grade()");
}

// ---------------------------------------------------------------------------
// Task 3 — The runner
// ---------------------------------------------------------------------------

async function runEval(variants: Record<string, string>, cases: TestCase[]): Promise<void> {
  // TODO:
  // 1. For each variant x each case, call:
  //      chat([{ role: "user", content: `Review: "${testCase.input}"` }],
  //           { system: variantPrompt, temperature: 0.0, maxTokens: 50 })
  //    and grade the output.
  // 2. Print a scoreboard: variant | passes | total | pass rate.
  // 3. Print every FAILURE with its raw output — read them! Failure analysis
  //    is where prompt improvements come from (that's Task 4).
  throw new Error("Task 3: implement runEval()");
}

async function main(): Promise<void> {
  // Sanity-check the grader before spending API calls on it:
  if (!grade("positive", "positive")) throw new Error("grader: exact match failed");
  if (!grade("The sentiment is Negative.", "negative")) throw new Error("grader: case-insensitive failed");
  if (grade("mostly positive with negative undertones", "positive")) throw new Error("grader: waffle not caught");
  if (grade("I think it is good", "positive")) throw new Error("grader: missing label not caught");
  console.log("grader self-test passed");

  console.log(`Running ${Object.keys(VARIANTS).length} variants x ${TEST_CASES.length} cases ...`);
  await runEval(VARIANTS, TEST_CASES);

  // Task 4: read the failures above, then add a "V4" variant to VARIANTS
  // that fixes the OBSERVED failure mode, and re-run.
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
