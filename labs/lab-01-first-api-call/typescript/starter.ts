/**
 * Lab 01 — Your First API Call & Sampling Params (starter).
 *
 * Work through the TODOs top to bottom. Run from the lab directory:
 *
 *   npx tsx typescript/starter.ts
 *
 * Peek at solution.ts only when stuck.
 */

import { chat } from "../../_shared/llmClient";

// The shared client keeps its config private, so re-derive it for the raw task.
const PROVIDER = process.env.LLM_PROVIDER ?? "openai-compatible";
const API_KEY =
  process.env.LLM_API_KEY ?? process.env.OPENAI_API_KEY ?? process.env.ANTHROPIC_API_KEY ?? "";
const MODEL = process.env.LLM_MODEL ?? "llama3.2";
const DEFAULT_BASE_URLS: Record<string, string> = {
  anthropic: "https://api.anthropic.com",
  openai: "https://api.openai.com/v1",
  "openai-compatible": "http://localhost:11434/v1",
};
const BASE_URL = (
  process.env.LLM_BASE_URL ?? DEFAULT_BASE_URLS[PROVIDER] ?? DEFAULT_BASE_URLS["openai-compatible"]
).replace(/\/$/, "");

// ---------------------------------------------------------------------------
// Task 1 — Hello, model
// ---------------------------------------------------------------------------

async function task1Hello(): Promise<void> {
  console.log("=== Task 1: hello, model ===");
  // TODO: call chat() with a single user message, e.g.
  //   [{ role: "user", content: "In one sentence, what is a large language model?" }]
  // and print the reply.
}

// ---------------------------------------------------------------------------
// Task 2 — Raw request: usage & finish reason
// ---------------------------------------------------------------------------

interface RawResult {
  text: string;
  usage: Record<string, unknown>;
  finishReason: string;
}

async function rawChat(prompt: string, temperature = 0.7, maxTokens = 200): Promise<RawResult> {
  // TODO: build the request yourself with fetch().
  //
  // OpenAI-compatible (PROVIDER !== "anthropic"):
  //   POST `${BASE_URL}/chat/completions`
  //   headers: Content-Type; Authorization: `Bearer ${API_KEY}` (if set)
  //   body:    { model, messages, temperature, max_tokens }
  //   extract: choices[0].message.content, usage, choices[0].finish_reason
  //
  // Anthropic (PROVIDER === "anthropic"):
  //   POST `${BASE_URL}/v1/messages`
  //   headers: Content-Type; x-api-key; anthropic-version: 2023-06-01
  //   body:    same fields (max_tokens is REQUIRED here)
  //   extract: the "text" content blocks, usage, stop_reason
  throw new Error("Task 2: implement rawChat");
}

async function task2Usage(): Promise<void> {
  console.log("=== Task 2: usage & finish reason ===");
  const { text, usage, finishReason } = await rawChat(
    "Give me a two-sentence fun fact about octopuses.",
  );
  console.log(`reply:         ${text.trim()}`);
  console.log(`usage:         ${JSON.stringify(usage)}`);
  console.log(`finish reason: ${finishReason}\n`);
}

// ---------------------------------------------------------------------------
// Task 3 — Temperature, empirically
// ---------------------------------------------------------------------------

async function task3Temperature(runs = 5): Promise<void> {
  console.log("=== Task 3: temperature experiment ===");
  const prompt = "Name one animal. Reply with only the animal name.";
  // TODO: for each temperature of 0.0 and 1.0:
  //   - call chat() `runs` times with { temperature, maxTokens: 20 }
  //   - normalize each answer (trim, lowercase, drop trailing '.')
  //   - print the answers and how many DISTINCT ones you got (use a Set)
  // Expected: temp 0 -> ~1 distinct answer, temp 1 -> several.
}

// ---------------------------------------------------------------------------
// Task 4 — Truncation on purpose
// ---------------------------------------------------------------------------

async function task4Truncation(): Promise<void> {
  console.log("=== Task 4: truncation ===");
  // TODO: use your rawChat() to request a long story with maxTokens=30,
  // then print the (cut-off) text and the finish reason.
  // It should be "length" (OpenAI-shaped) or "max_tokens" (Anthropic).
}

async function main(): Promise<void> {
  console.log(`provider=${PROVIDER} base=${BASE_URL} model=${MODEL}\n`);
  await task1Hello();
  await task2Usage();
  await task3Temperature();
  await task4Truncation();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
