/**
 * Lab 05 — Agent Loop with Tool Calling (reference solution).
 *
 * Run from the lab directory:  npx tsx typescript/solution.ts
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
  // Whitelist characters first, then evaluate — never eval raw model input.
  if (!/^[\d\s+\-*/().]+$/.test(expression)) {
    throw new Error(`unsupported characters in expression: ${expression}`);
  }
  const result = Function(`"use strict"; return (${expression});`)() as number;
  if (typeof result !== "number" || !Number.isFinite(result)) {
    throw new Error(`expression did not produce a finite number: ${result}`);
  }
  return String(result);
}

function getCurrentTime(): string {
  return new Date().toISOString();
}

function searchNotes(query: string): string {
  const matches = NOTES.filter((n) => n.toLowerCase().includes(query.toLowerCase()));
  return matches.length ? matches.join("\n") : "no notes found";
}

// ---------------------------------------------------------------------------
// Task 2 — Tool definitions (the descriptions ARE prompts — write them well)
// ---------------------------------------------------------------------------

const TOOLS: ToolDef[] = [
  {
    type: "function",
    function: {
      name: "calculator",
      description:
        "Evaluate an arithmetic expression with + - * / and parentheses, e.g. '(17.5*4)+3'.",
      parameters: {
        type: "object",
        properties: {
          expression: { type: "string", description: "The expression to evaluate." },
        },
        required: ["expression"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_current_time",
      description: "Get the current date and time in UTC as an ISO-8601 string.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "search_notes",
      description:
        "Search the user's personal notes for a keyword (case-insensitive substring match).",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Keyword to search for, e.g. 'birthday'." },
        },
        required: ["query"],
      },
    },
  },
];

const DISPATCH: Record<string, (args: Record<string, unknown>) => string> = {
  calculator: (args) => calculator(String(args.expression)),
  get_current_time: () => getCurrentTime(),
  search_notes: (args) => searchNotes(String(args.query)),
};

// ---------------------------------------------------------------------------
// Tasks 3 & 4 — The loop, with error recovery
// ---------------------------------------------------------------------------

async function runAgent(userMessage: string): Promise<string> {
  console.log(`\nUSER: ${userMessage}`);
  const messages: Message[] = [{ role: "user", content: userMessage }];

  for (let iteration = 1; iteration <= MAX_ITERATIONS; iteration++) {
    const response = await chat(messages, { system: SYSTEM, tools: TOOLS, temperature: 0.2 });

    // Plain text -> the agent is done.
    if (!isToolCallResponse(response)) {
      console.log(`AGENT (${iteration} iteration(s)): ${response.trim()}`);
      return response;
    }

    // Tool calls -> execute each one and feed the results back.
    messages.push({
      role: "assistant",
      content: response.content,
      tool_calls: response.toolCalls,
    });
    for (const call of response.toolCalls) {
      let result: string;
      const handler = DISPATCH[call.name];
      if (!handler) {
        result = `Error: unknown tool '${call.name}'`;
      } else {
        try {
          result = handler(call.arguments);
        } catch (exc) {
          // Task 4: the MODEL sees the failure and can adapt.
          result = `Error: ${(exc as Error).message}`;
        }
      }
      console.log(`  tool ${call.name}(${JSON.stringify(call.arguments)}) -> ${JSON.stringify(result)}`);
      messages.push({ role: "tool", content: result, tool_call_id: call.id });
    }
  }

  return "Gave up: hit the iteration cap without a final answer.";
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
