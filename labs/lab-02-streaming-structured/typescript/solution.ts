/**
 * Lab 02 — Streaming + Structured JSON Output (reference solution).
 *
 * Run from the lab directory:  npx tsx typescript/solution.ts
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
  const start = performance.now();
  let firstTokenAt: number | null = null;

  const stream = chatStream(
    [{ role: "user", content: "In two short paragraphs, explain why the sky is blue." }],
    { maxTokens: 400 },
  );
  for await (const chunk of stream) {
    if (firstTokenAt === null) firstTokenAt = performance.now();
    process.stdout.write(chunk);
  }
  const total = (performance.now() - start) / 1000;
  const ttft = ((firstTokenAt ?? performance.now()) - start) / 1000;

  console.log(`\n\ntime to first token: ${ttft.toFixed(2)}s`);
  console.log(`total time:          ${total.toFixed(2)}s`);
  console.log(`-> the user saw output after ${Math.round((ttft / total) * 100)}% of the wait\n`);
}

// ---------------------------------------------------------------------------
// Task 2 — Write the validator
// ---------------------------------------------------------------------------

const ALLOWED_SENTIMENTS = ["positive", "neutral", "negative"];
const REQUIRED_KEYS: Record<string, "string" | "array"> = {
  customer_name: "string",
  product: "string",
  sentiment: "string",
  issues: "array",
};

interface Ticket {
  customer_name: string;
  product: string;
  sentiment: string;
  issues: string[];
}

function validate(data: unknown): string[] {
  const errors: string[] = [];
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return [`top-level value must be a JSON object, got ${Array.isArray(data) ? "array" : typeof data}`];
  }
  const obj = data as Record<string, unknown>;

  for (const [key, kind] of Object.entries(REQUIRED_KEYS)) {
    if (!(key in obj)) {
      errors.push(`missing required key '${key}'`);
    } else if (kind === "string" && typeof obj[key] !== "string") {
      errors.push(`'${key}' must be a string, got ${typeof obj[key]}`);
    } else if (kind === "array" && !Array.isArray(obj[key])) {
      errors.push(`'${key}' must be an array, got ${typeof obj[key]}`);
    }
  }

  for (const key of Object.keys(obj)) {
    if (!(key in REQUIRED_KEYS)) errors.push(`unexpected key '${key}'`);
  }

  if (typeof obj.sentiment === "string" && !ALLOWED_SENTIMENTS.includes(obj.sentiment)) {
    errors.push(`'sentiment' must be one of ${JSON.stringify(ALLOWED_SENTIMENTS)}, got '${obj.sentiment}'`);
  }

  if (Array.isArray(obj.issues)) {
    if (obj.issues.length === 0) errors.push("'issues' must contain at least one item");
    else if (!obj.issues.every((i) => typeof i === "string"))
      errors.push("every item in 'issues' must be a string");
  }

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
  const messages: Message[] = [
    { role: "user", content: EXTRACT_PROMPT.replace("{email}", email) },
  ];

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const raw = String(await chat(messages, { temperature: 0.0, maxTokens: 400 }));
    const cleaned = stripFences(raw);

    let data: unknown = null;
    let errors: string[];
    try {
      data = JSON.parse(cleaned);
      errors = validate(data);
    } catch (exc) {
      errors = [`output was not valid JSON: ${(exc as Error).message}`];
    }

    if (errors.length === 0) {
      console.log(`valid JSON on attempt ${attempt}`);
      return data as Ticket;
    }

    console.log(`attempt ${attempt} failed validation: ${JSON.stringify(errors)}`);
    messages.push({ role: "assistant", content: raw });
    messages.push({
      role: "user",
      content:
        "Your previous JSON had these problems:\n- " +
        errors.join("\n- ") +
        "\nReturn the corrected JSON object only.",
    });
  }

  throw new Error(`no valid JSON after ${maxAttempts} attempts`);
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
