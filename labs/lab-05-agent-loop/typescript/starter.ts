/**
 * Lab 05 — Agent Loop with Tool Calling (starter).
 *
 * Work through the TODOs top to bottom. Run from the lab directory:
 *
 *   npx tsx typescript/starter.ts
 */

import {
  chat,
  isToolCallResponse,
  type Message,
  type ToolDef,
} from "../../_shared/llmClient";

const MAX_ITERATIONS = 8;

const SYSTEM = `You are a helpful assistant with tools. Use tools whenever they can answer
part of the question — do not do arithmetic in your head. When you have
everything you need, answer the user concisely.`;

const NOTES = [
  "2026-05-02: Dentist appointment moved to May 9th at 14:00.",
  "2026-05-10: Landlord confirmed rent stays the same until January.",
  "2026-06-01: Gym membership renews on the 3rd of every month, 29.99.",
  "2026-06-14: Sarah's birthday party is on July 12th, bring board games.",
];

// ---------------------------------------------------------------------------
// Task 1 — The tools (plain functions; test them like normal code)
// ---------------------------------------------------------------------------

function calculator(expression: string): string {
  // TODO: evaluate arithmetic SAFELY — never eval raw model input.
  // 1. Whitelist the characters with a regex: only digits, whitespace,
  //    + - * / ( ) . — throw on anything else.
  // 2. Evaluate with Function(`"use strict"; return (${expression});`)()
  // 3. Throw if the result is not a finite number (hint: 100/0 === Infinity).
  throw new Error("Task 1: implement calculator()");
}

function getCurrentTime(): string {
  // TODO: return the current UTC time as an ISO-8601 string.
  throw new Error("Task 1: implement getCurrentTime()");
}

function searchNotes(query: string): string {
  // TODO: case-insensitive substring search over NOTES.
  // Return matching lines joined by newlines, or "no notes found".
  throw new Error("Task 1: implement searchNotes()");
}

// ---------------------------------------------------------------------------
// Task 2 — Tool definitions (the descriptions ARE prompts — write them well)
// ---------------------------------------------------------------------------

// TODO: fill in description + parameters for each tool. OpenAI function shape:
// {
//   type: "function",
//   function: {
//     name: "...",
//     description: "...",   // this is what the model reads. Be concrete;
//                           // include an example input if it helps.
//     parameters: {         // JSON Schema for the arguments
//       type: "object",
//       properties: { expression: { type: "string", description: "..." } },
//       required: ["expression"],
//     },
//   },
// }
const TOOLS: ToolDef[] = [
  // calculator ...
  // get_current_time (takes no parameters: parameters: { type: "object", properties: {} })
  // search_notes ...
];

// Dispatch table: tool name -> function taking the parsed arguments object.
const DISPATCH: Record<string, (args: Record<string, unknown>) => string> = {
  calculator: (args) => calculator(String(args.expression)),
  get_current_time: () => getCurrentTime(),
  search_notes: (args) => searchNotes(String(args.query)),
};

// ---------------------------------------------------------------------------
// Tasks 3 & 4 — The loop, with error recovery
// ---------------------------------------------------------------------------

async function runAgent(userMessage: string): Promise<string> {
  // TODO: the agent loop.
  //
  // 1. const messages: Message[] = [{ role: "user", content: userMessage }]
  // 2. Loop at most MAX_ITERATIONS times:
  //    a. const response = await chat(messages, { system: SYSTEM, tools: TOOLS, temperature: 0.2 })
  //    b. If !isToolCallResponse(response) -> final answer: print and return it.
  //    c. Otherwise:
  //       - push the assistant turn, KEEPING its tool calls:
  //           { role: "assistant", content: response.content, tool_calls: response.toolCalls }
  //       - for each call of response.toolCalls:
  //           * look up call.name in DISPATCH (unknown name -> result is an
  //             error string, do NOT crash)
  //           * execute inside try/catch; on exception the result is
  //             `Error: ${message}` — the MODEL should see failures (Task 4)
  //           * log the call + result (watchability = debuggability)
  //           * push { role: "tool", content: result, tool_call_id: call.id }
  // 3. If the loop ends without a text answer, return a "gave up" message.
  throw new Error("Task 3: implement runAgent()");
}

async function main(): Promise<void> {
  // Tool self-tests — no LLM needed for these:
  if (calculator("(17.5*4)+3") !== "73") throw new Error("calculator arithmetic failed");
  let threw = false;
  try {
    calculator("process.exit(1)");
  } catch {
    threw = true;
  }
  if (!threw) throw new Error("calculator must reject non-arithmetic input");
  if (!searchNotes("birthday").toLowerCase().includes("birthday"))
    throw new Error("searchNotes failed");
  console.log("tool self-tests passed");

  await runAgent("What is (17.5 * 4) + 3? And what time is it right now in UTC?");
  await runAgent("When is Sarah's birthday party, and how many days is that after July 1st?");
  // Task 4 demo — the division error goes back to the model, not up the stack:
  await runAgent("What is 15% of the number you get when you divide 100 by 0?");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
