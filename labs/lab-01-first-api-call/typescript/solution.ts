/**
 * Lab 01 — Your First API Call & Sampling Params (reference solution).
 *
 * Run from the lab directory:  npx tsx typescript/solution.ts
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
  const reply = await chat([
    { role: "user", content: "In one sentence, what is a large language model?" },
  ]);
  console.log(reply, "\n");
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
  if (PROVIDER === "anthropic") {
    const res = await fetch(`${BASE_URL}/v1/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: "user", content: prompt }],
        temperature,
        max_tokens: maxTokens,
      }),
    });
    if (!res.ok) throw new Error(`request failed: ${res.status} ${await res.text()}`);
    const data = (await res.json()) as any;
    const text = data.content
      .filter((b: any) => b.type === "text")
      .map((b: any) => b.text)
      .join("");
    return { text, usage: data.usage ?? {}, finishReason: data.stop_reason };
  }

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (API_KEY) headers.Authorization = `Bearer ${API_KEY}`;
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "user", content: prompt }],
      temperature,
      max_tokens: maxTokens,
    }),
  });
  if (!res.ok) throw new Error(`request failed: ${res.status} ${await res.text()}`);
  const data = (await res.json()) as any;
  const choice = data.choices[0];
  return {
    text: choice.message.content ?? "",
    usage: data.usage ?? {},
    finishReason: choice.finish_reason,
  };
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
  for (const temp of [0.0, 1.0]) {
    const answers: string[] = [];
    for (let i = 0; i < runs; i++) {
      const reply = await chat([{ role: "user", content: prompt }], {
        temperature: temp,
        maxTokens: 20,
      });
      answers.push(String(reply).trim().toLowerCase().replace(/\.$/, ""));
    }
    const distinct = [...new Set(answers)].sort();
    console.log(`temperature=${temp}: ${JSON.stringify(answers)}`);
    console.log(`  -> ${distinct.length} distinct answer(s): ${JSON.stringify(distinct)}`);
  }
  console.log();
}

// ---------------------------------------------------------------------------
// Task 4 — Truncation on purpose
// ---------------------------------------------------------------------------

async function task4Truncation(): Promise<void> {
  console.log("=== Task 4: truncation ===");
  const { text, usage, finishReason } = await rawChat(
    "Tell me a long, detailed story about a lighthouse keeper.",
    0.7,
    30,
  );
  console.log(`reply (cut off): ${JSON.stringify(text.trim())}`);
  console.log(`usage:           ${JSON.stringify(usage)}`);
  console.log(`finish reason:   ${finishReason}   <- 'length' / 'max_tokens' means truncated!`);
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
