/**
 * Lab 02 — Streaming + Structured JSON Output (starter).
 *
 * Work through the TODOs top to bottom. Run from the lab directory:
 *
 *   npx tsx typescript/starter.ts
 */

import { chat, chatStream, type Message } from "../../_shared/llmClient";

const SAMPLE_EMAIL = `Subject: Fed up with my Nimbus X200

Hi, this is Maria Gonzalez. I bought the Nimbus X200 espresso machine six
weeks ago and I'm honestly disappointed. The steam wand leaks water all over
the counter, and since yesterday the display shows error E-14 and it won't
brew at all. I've already descaled it twice, which didn't help. I expected
much better for the price. Please tell me how to get this fixed or refunded.`;

// ---------------------------------------------------------------------------
// Task 1 — Stream and time it
// ---------------------------------------------------------------------------

async function task1Stream(): Promise<void> {
  console.log("=== Task 1: streaming ===");
  // TODO:
  //   1. note the start time (performance.now())
  //   2. call chatStream([...]) — it returns an ASYNC GENERATOR of text chunks
  //   3. for await (const chunk of stream): process.stdout.write(chunk)
  //      and record the time when the FIRST chunk arrives
  //   4. afterwards, print time-to-first-token and total time
}

// ---------------------------------------------------------------------------
// Task 2 — Write the validator
// ---------------------------------------------------------------------------

const ALLOWED_SENTIMENTS = ["positive", "neutral", "negative"];

interface Ticket {
  customer_name: string;
  product: string;
  sentiment: string;
  issues: string[];
}

function validate(data: unknown): string[] {
  // TODO: return a list of human-readable problems (empty = valid). Check:
  //   - data is a plain object (not null, not an array)
  //   - exactly these keys: customer_name (string), product (string),
  //     sentiment (string), issues (array) — report missing AND unexpected keys
  //   - sentiment is one of ALLOWED_SENTIMENTS
  //   - issues is a NON-EMPTY array of strings
  // Write clear messages — they get sent back to the model on retry.
  const errors: string[] = [];
  // ... your checks here ...
  return errors;
}

// ---------------------------------------------------------------------------
// Task 3 — Extract with a retry loop
// ---------------------------------------------------------------------------

const EXTRACT_PROMPT = `Extract a support-ticket summary from the email below.

Return ONLY a JSON object with exactly these keys:
  "customer_name": string
  "product":       string
  "sentiment":     "positive" | "neutral" | "negative"
  "issues":        array of short strings, one per distinct problem

No prose, no Markdown fences — just the JSON object.

Email:
---
{email}
---`;

function stripFences(text: string): string {
  const match = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  return match ? match[1] : text.trim();
}

async function extract(email: string, maxAttempts = 3): Promise<Ticket> {
  // TODO: the extract-validate-retry loop.
  //
  // 1. messages = [user turn: EXTRACT_PROMPT with {email} substituted]
  // 2. for each attempt (up to maxAttempts):
  //    a. const raw = String(await chat(messages, { temperature: 0, maxTokens: 400 }))
  //    b. stripFences(), then JSON.parse() — treat a parse error as a
  //       validation error like any other
  //    c. run validate(); if no errors, return the parsed object
  //    d. otherwise PUSH the assistant's raw reply and a user turn listing
  //       the errors ("Your previous JSON had these problems: ... Return the
  //       corrected JSON object only.") — the model needs to see its own
  //       mistake to fix it
  // 3. throw if all attempts fail
  throw new Error("Task 3: implement extract()");
}

async function main(): Promise<void> {
  await task1Stream();

  console.log("=== Task 2: validator self-test ===");
  const ok = validate({ customer_name: "A", product: "B", sentiment: "negative", issues: ["x"] });
  if (ok.length !== 0) throw new Error("valid object rejected: " + JSON.stringify(ok));
  if (!validate({ customer_name: "A", product: "B", sentiment: "angry", issues: ["x"] }).some((e) => e.includes("sentiment")))
    throw new Error("bad sentiment not caught");
  if (!validate({ product: "B" }).some((e) => e.includes("missing")))
    throw new Error("missing keys not caught");
  console.log("validator self-test passed\n");

  console.log("=== Task 3: structured extraction with retries ===");
  const result = await extract(SAMPLE_EMAIL);
  console.log(JSON.stringify(result, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
