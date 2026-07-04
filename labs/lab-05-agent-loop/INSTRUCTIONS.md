# Lab 05 — Agent Loop with Tool Calling

**Pairs with:** Module 5 · [Building an Agent Loop](#/lesson/agents/agent-loop)

## Goal

Build the beating heart of every agent product — the loop:

```
while model wants tools:
    execute tool calls  →  append results  →  call model again
return final answer
```

You'll wire up three tools (a calculator, a clock, and a note-search), a
dispatch table, error recovery (a crashing tool must **not** crash the agent),
and a hard iteration cap so a confused model can't loop forever.

> **Model note:** tool calling needs a model trained for it. With Ollama,
> `llama3.2` handles this lab's simple tools; `qwen2.5` is a solid alternative.
> Any Claude or OpenAI model works out of the box.

## Setup

Provider setup as in `labs/README.md`. Run:

```bash
python python/starter.py          # from labs/lab-05-agent-loop/
npx tsx typescript/starter.ts
```

## Tasks

### Task 1 — Implement the tools

Three plain functions (no LLM involved — test them like normal code):

- `calculator(expression)` — evaluate basic arithmetic **safely**. Python:
  walk the `ast` allowing only numbers and `+ - * / ** unary-`; TypeScript:
  regex-whitelist the characters, then evaluate. Never raw-`eval` model input.
- `get_current_time()` — return the current UTC time as an ISO string.
- `search_notes(query)` — case-insensitive substring search over the built-in
  notes list; return matches or "no notes found".

### Task 2 — Describe the tools to the model

Fill in the JSON-schema tool definitions (OpenAI function shape — the shared
client translates for Anthropic). The **descriptions are prompts**: they're
the only thing the model sees when deciding *whether* and *how* to call your
tool. "Evaluate an arithmetic expression, e.g. `(17.5*4)+3`" beats "calculator".

### Task 3 — The loop

Implement `run_agent(user_message)`:

1. Start `messages` with the user turn; loop at most `MAX_ITERATIONS` (8) times.
2. Call `chat(messages, tools=TOOLS, system=SYSTEM)`.
3. **Text response?** That's the final answer — return it.
4. **Tool calls?** Append the assistant turn (with its `tool_calls`) to
   history, then for each call: look it up in the dispatch table, execute,
   append a `role:"tool"` message with the result and the matching
   `tool_call_id`. Unknown tool name → return an error string as the result,
   don't crash.
5. Loop. If you exit by hitting the cap, return a "gave up" message.

Log every tool call and result as you go — an agent you can't watch is an
agent you can't debug.

### Task 4 — Error recovery

Wrap tool execution in try/catch and return `"Error: <message>"` as the tool
result so the **model** sees the failure and can adapt. The demo includes
`"What is 15% of the number you get when you divide 100 by 0?"` — watch the
model receive the division error and explain it instead of the agent stack-tracing.

## Stretch goals

- Add a `read_file` tool restricted to one whitelisted directory — and think
  about why that restriction matters (Module 8 will make it vivid).
- Track and print total tool calls + wall time per run.
- Add a "planner" preamble: ask the model to outline its plan before the loop
  starts, then compare behavior with and without it.
- Let two runs race: same question, `temperature=0` vs `0.9`. Do the tool
  sequences differ?
