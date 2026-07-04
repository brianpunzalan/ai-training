/**
 * Lab 06 — Build a Tiny MCP Server (reference solution).
 *
 * A Model Context Protocol server over stdio, from scratch: JSON-RPC 2.0,
 * one message per line. No SDK, no LLM client — pure protocol.
 *
 * Test it:  see INSTRUCTIONS.md Task 4 for a copy-paste pipe test
 * (use `npx tsx typescript/solution.ts` as the piped-to command).
 */

import * as readline from "node:readline";

const PROTOCOL_VERSION = "2025-06-18";
const SERVER_INFO = { name: "tiny-mcp", version: "0.1.0" };

// ---------------------------------------------------------------------------
// The tools themselves — plain functions
// ---------------------------------------------------------------------------

function rollDice(sides: number, count: number): string {
  if (sides < 1 || count < 1 || count > 100) {
    throw new Error("sides must be >= 1 and 1 <= count <= 100");
  }
  const rolls = Array.from({ length: count }, () => 1 + Math.floor(Math.random() * sides));
  const total = rolls.reduce((a, b) => a + b, 0);
  return `rolled ${count}d${sides}: [${rolls.join(", ")}] (total ${total})`;
}

function wordCount(text: string): string {
  return JSON.stringify({
    words: text.split(/\s+/).filter(Boolean).length,
    characters: text.length,
    lines: text ? text.split("\n").length : 0,
  });
}

function getTime(): string {
  return new Date().toISOString();
}

const TOOL_DEFS = [
  {
    name: "roll_dice",
    description: "Roll dice and return the individual rolls and their total.",
    inputSchema: {
      type: "object",
      properties: {
        sides: { type: "integer", description: "Number of sides per die." },
        count: { type: "integer", description: "How many dice to roll." },
      },
      required: ["sides", "count"],
    },
  },
  {
    name: "word_count",
    description: "Count words, characters, and lines in a text.",
    inputSchema: {
      type: "object",
      properties: { text: { type: "string", description: "The text to analyze." } },
      required: ["text"],
    },
  },
  {
    name: "get_time",
    description: "Get the current date and time in UTC (ISO-8601).",
    inputSchema: { type: "object", properties: {} },
  },
];

const DISPATCH: Record<string, (args: Record<string, unknown>) => string> = {
  roll_dice: (args) => rollDice(Number(args.sides), Number(args.count)),
  word_count: (args) => wordCount(String(args.text)),
  get_time: () => getTime(),
};

// ---------------------------------------------------------------------------
// JSON-RPC plumbing
// ---------------------------------------------------------------------------

type Json = Record<string, unknown>;

function send(message: Json): void {
  // One message per line on stdout; stdout belongs to the protocol.
  process.stdout.write(JSON.stringify(message) + "\n");
}

function reply(id: unknown, result: Json): void {
  send({ jsonrpc: "2.0", id, result });
}

function replyError(id: unknown, code: number, message: string): void {
  send({ jsonrpc: "2.0", id, error: { code, message } });
}

function log(...args: unknown[]): void {
  // Debug output goes to STDERR — never pollute the protocol stream.
  console.error("[tiny-mcp]", ...args);
}

// ---------------------------------------------------------------------------
// Method handlers
// ---------------------------------------------------------------------------

function handleInitialize(id: unknown, params: Json): void {
  const client = (params.clientInfo as Json | undefined)?.name ?? "unknown client";
  log("initialize from", client);
  reply(id, {
    protocolVersion: PROTOCOL_VERSION,
    capabilities: { tools: {} },
    serverInfo: SERVER_INFO,
  });
}

function handleToolsList(id: unknown): void {
  reply(id, { tools: TOOL_DEFS });
}

function handleToolsCall(id: unknown, params: Json): void {
  const name = String(params.name ?? "");
  const args = (params.arguments as Record<string, unknown>) ?? {};

  const handler = DISPATCH[name];
  if (!handler) {
    // The CLIENT asked for something that doesn't exist -> protocol error.
    replyError(id, -32602, `unknown tool: ${name}`);
    return;
  }

  try {
    const text = handler(args);
    reply(id, { content: [{ type: "text", text }] });
  } catch (exc) {
    // The tool ran and failed -> a RESULT the model can read, not an error.
    reply(id, {
      content: [{ type: "text", text: `Error: ${(exc as Error).message}` }],
      isError: true,
    });
  }
}

// ---------------------------------------------------------------------------
// The read-parse-respond loop
// ---------------------------------------------------------------------------

function main(): void {
  log("server started, waiting on stdin");
  const rl = readline.createInterface({ input: process.stdin, terminal: false });

  rl.on("line", (line) => {
    line = line.trim();
    if (!line) return;

    let message: Json;
    try {
      message = JSON.parse(line);
    } catch {
      send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "parse error" } });
      return;
    }

    const method = String(message.method ?? "");
    const id = message.id;
    const params = (message.params as Json) ?? {};
    const isNotification = !("id" in message);

    if (isNotification) {
      // Notifications (e.g. notifications/initialized) NEVER get a reply.
      log("notification:", method);
      return;
    }

    switch (method) {
      case "initialize":
        handleInitialize(id, params);
        break;
      case "tools/list":
        handleToolsList(id);
        break;
      case "tools/call":
        handleToolsCall(id, params);
        break;
      case "ping":
        reply(id, {});
        break;
      default:
        replyError(id, -32601, "method not found");
    }
  });

  rl.on("close", () => log("stdin closed, shutting down"));
}

main();
