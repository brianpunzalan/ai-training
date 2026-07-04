/**
 * Lab 06 — Build a Tiny MCP Server (starter).
 *
 * A Model Context Protocol server over stdio, from scratch: JSON-RPC 2.0,
 * one message per line. No SDK, no LLM client — pure protocol.
 *
 * Work through the TODOs, then test with the pipe command in INSTRUCTIONS.md
 * (use `npx tsx typescript/starter.ts` as the piped-to command).
 */

import * as readline from "node:readline";

const PROTOCOL_VERSION = "2025-06-18";
const SERVER_INFO = { name: "tiny-mcp", version: "0.1.0" };

// ---------------------------------------------------------------------------
// The tools themselves — plain functions (provided; the protocol is the lab)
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

// ---------------------------------------------------------------------------
// Task 2 (part 1) — Tool catalog
// ---------------------------------------------------------------------------

// TODO: describe all three tools. MCP tool definition shape:
// {
//   name: "roll_dice",
//   description: "...",
//   inputSchema: {              // JSON Schema (note: camelCase key!)
//     type: "object",
//     properties: { sides: { type: "integer", description: "..." },
//                   count: { type: "integer", description: "..." } },
//     required: ["sides", "count"],
//   },
// }
// get_time takes no arguments: inputSchema: { type: "object", properties: {} }
const TOOL_DEFS: Record<string, unknown>[] = [];

const DISPATCH: Record<string, (args: Record<string, unknown>) => string> = {
  roll_dice: (args) => rollDice(Number(args.sides), Number(args.count)),
  word_count: (args) => wordCount(String(args.text)),
  get_time: () => getTime(),
};

// ---------------------------------------------------------------------------
// JSON-RPC plumbing (provided)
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
// Task 2 (part 2) + Task 3 — Method handlers
// ---------------------------------------------------------------------------

function handleInitialize(id: unknown, params: Json): void {
  // TODO: reply() with:
  //   { protocolVersion: PROTOCOL_VERSION,
  //     capabilities: { tools: {} },
  //     serverInfo: SERVER_INFO }
  throw new Error("implement handleInitialize");
}

function handleToolsList(id: unknown): void {
  // TODO: reply() with { tools: TOOL_DEFS }
  throw new Error("implement handleToolsList");
}

function handleToolsCall(id: unknown, params: Json): void {
  // TODO: params has "name" and "arguments".
  //
  // - Unknown tool name -> replyError(id, -32602, ...)
  //   (the CLIENT did something wrong -> protocol-level error)
  // - Otherwise run DISPATCH[name](arguments) in try/catch:
  //     success -> reply() with { content: [{ type: "text", text: result }] }
  //     threw   -> reply() with { content: [{ type: "text", text: "Error: ..." }],
  //                               isError: true }
  //   (the tool ran and failed -> a RESULT the model can read, not an error)
  throw new Error("implement handleToolsCall");
}

// ---------------------------------------------------------------------------
// Task 1 — The read-parse-respond loop
// ---------------------------------------------------------------------------

function main(): void {
  log("server started, waiting on stdin");
  const rl = readline.createInterface({ input: process.stdin, terminal: false });

  rl.on("line", (line) => {
    // TODO: for each line:
    //
    // 1. Skip blank lines; JSON.parse() the rest. On a parse error, send
    //    { jsonrpc: "2.0", id: null, error: { code: -32700, message: "parse error" } }
    //    and return.
    // 2. Pull out method, id, params.
    //    NOTIFICATION = the "id" key is ABSENT (!("id" in message)) -> log it
    //    to stderr and send NOTHING back, ever.
    //    ("notifications/initialized" arrives this way.)
    // 3. Dispatch requests:
    //      "initialize"  -> handleInitialize
    //      "tools/list"  -> handleToolsList
    //      "tools/call"  -> handleToolsCall
    //      "ping"        -> reply(id, {})
    //      anything else -> replyError(id, -32601, "method not found")
  });

  rl.on("close", () => log("stdin closed, shutting down"));
}

main();
