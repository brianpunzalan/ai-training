# Lab 06 — Build a Tiny MCP Server

**Pairs with:** Module 5 · [MCP: The Model Context Protocol](#/lesson/agents/mcp)

## Goal

Implement a working **Model Context Protocol server from scratch** — no SDK —
so the protocol stops being magic. MCP's stdio transport is just
**JSON-RPC 2.0, one message per line, over stdin/stdout**. Your server will:

- answer the `initialize` handshake,
- expose three tools via `tools/list`,
- execute them via `tools/call`,
- and behave correctly for notifications, unknown methods, and tool errors.

This is the only lab with **no LLM client at all** — it's pure protocol. When
you're done, you can plug your server into Claude Code (or any MCP client)
and watch a real model call your code.

## Setup

No provider needed. Run the server and it waits silently on stdin:

```bash
python python/starter.py          # from labs/lab-06-mcp-server/
npx tsx typescript/starter.ts
```

## The protocol, in five messages

```jsonc
// client -> you
{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"x","version":"0"}}}
// you -> client
{"jsonrpc":"2.0","id":1,"result":{"protocolVersion":"2025-06-18","capabilities":{"tools":{}},"serverInfo":{"name":"tiny-mcp","version":"0.1.0"}}}
// client -> you (a NOTIFICATION: no id -> you must NOT reply)
{"jsonrpc":"2.0","method":"notifications/initialized"}
// client -> you
{"jsonrpc":"2.0","id":2,"method":"tools/list"}
// client -> you
{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"roll_dice","arguments":{"sides":6,"count":2}}}
```

## Tasks

### Task 1 — The read-parse-respond loop

Read stdin line by line. For each line: parse JSON, dispatch on `method`,
write the JSON response as **one line** on stdout and **flush**. Two iron
rules: a request with an `id` gets exactly one response with the same `id`;
a notification (no `id`) gets **no response ever**. Log debugging output to
**stderr** — stdout belongs to the protocol.

### Task 2 — Handshake + tool catalog

- `initialize` → return `protocolVersion`, `capabilities: {"tools": {}}`, and
  your `serverInfo`.
- `tools/list` → return the three tool definitions with JSON-schema
  `inputSchema`s:
  - `roll_dice` — `{sides: int, count: int}` → random rolls
  - `word_count` — `{text: string}` → words, characters, lines
  - `get_time` — no args → current UTC time
- Unknown method with an `id` → JSON-RPC error `{"code": -32601, "message": "method not found"}`.

### Task 3 — `tools/call`

Execute the named tool and wrap the result the MCP way:
`{"content": [{"type": "text", "text": "..."}]}`. Two failure modes,
handled differently on purpose:

- Unknown **tool name** → protocol-level JSON-RPC error (the *client* did
  something wrong).
- Tool **raised/threw** → normal result with `"isError": true` (the tool ran
  and failed — the *model* should see this and adapt; it's the same lesson as
  Lab 05's error recovery).

### Task 4 — Test it end-to-end

Without a client, pipe a scripted session in and eyeball the responses:

```bash
printf '%s\n' \
  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"test","version":"0"}}}' \
  '{"jsonrpc":"2.0","method":"notifications/initialized"}' \
  '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \
  '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"roll_dice","arguments":{"sides":6,"count":2}}}' \
  '{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"roll_dice","arguments":{"sides":0,"count":1}}}' \
  | python python/starter.py
```

Check: 4 responses (none for the notification), matching `id`s, and the last
one is an `isError: true` result, not a crash.

With Claude Code installed, the real thing:

```bash
claude mcp add tiny-mcp -- python /absolute/path/to/python/solution.py
# then in a session:  "roll 3 six-sided dice"
```

## Stretch goals

- Add a `resources/list` + `resources/read` capability exposing a small text
  file — tools are for *doing*, resources are for *reading*.
- Validate `tools/call` arguments against your own `inputSchema` and return a
  helpful `isError` message on mismatch.
- Write a tiny MCP *client*: spawn your server as a subprocess and drive the
  handshake programmatically.
