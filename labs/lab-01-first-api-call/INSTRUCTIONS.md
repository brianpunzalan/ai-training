# Lab 01 — Your First API Call & Sampling Params

**Pairs with:** Module 1 · [Your First API Call](#/lesson/foundations/first-api-call)

## Goal

Build a small CLI that talks to a real model and makes the invisible visible:

1. Send your first chat request and print the reply.
2. Make a **raw HTTP request** (no client library) and inspect the full response —
   token usage and the finish/stop reason.
3. Demonstrate **temperature empirically**: run the same prompt many times at
   `temperature=0` and at a high temperature and compare the spread of outputs.
4. Trigger a **truncated response** on purpose with a tiny `max_tokens` and
   observe how the finish reason changes.

By the end you should be able to answer: *what exactly comes back from a chat
completion request, and which knobs changed what?*

## Setup

Follow the provider setup in `labs/README.md` (Ollama is the
free, no-key option). Smoke-test first:

```bash
# Python
python ../_shared/llm_client.py

# TypeScript
npx tsx --eval 'import("../_shared/llmClient.ts").then(async m => console.log(await m.chat([{role:"user",content:"say hi"}])))'
```

## Files

```
python/starter.py       ← work here
python/solution.py      ← reference — peek only when stuck
typescript/starter.ts
typescript/solution.ts
```

Run with:

```bash
python python/starter.py          # from labs/lab-01-first-api-call/
npx tsx typescript/starter.ts
```

## Tasks

### Task 1 — Hello, model

Use the shared client's `chat()` to send a single user message and print the
reply. Confirm your environment variables are picked up (the client prints
nothing on its own — if you get text back, you're wired up).

### Task 2 — Raw request: usage & finish reason

The shared client hides the response envelope, so this task goes underneath it:
build the HTTP request yourself with `requests` (Python) or `fetch` (TypeScript).

- For OpenAI-compatible providers: `POST {base}/chat/completions`. Pull out
  `choices[0].message.content`, `usage` (`prompt_tokens`, `completion_tokens`)
  and `choices[0].finish_reason`.
- For Anthropic: `POST {base}/v1/messages` with the `x-api-key` and
  `anthropic-version` headers. Pull out the text blocks, `usage`
  (`input_tokens`, `output_tokens`) and `stop_reason`.

Print all three. Note how many tokens your short prompt actually cost —
system-less requests still carry overhead.

### Task 3 — Temperature, empirically

Ask the model something with many valid answers, e.g.
*"Name one animal. Reply with only the animal name."*

- Run it **5 times at `temperature=0.0`** and **5 times at `temperature=1.0`**.
- Collect the answers and print the number of *distinct* answers per setting.

Expected: temp 0 collapses to (nearly) one answer; temp 1 spreads out.
(Local models may still vary a little at temp 0 — that's normal; note it.)

### Task 4 — Truncation on purpose

Ask for a long story with `max_tokens=30` using your raw request from Task 2.
Check the finish reason: it should be `length` (OpenAI-shaped) or `max_tokens`
(Anthropic) instead of `stop` / `end_turn`. This is the signal production code
must check — a truncated answer looks complete to the eye.

## Stretch goals

- Add a `--prompt` CLI argument so you can experiment freely.
- Plot answer diversity vs temperature at 0.0, 0.5, 1.0, 1.5 (10 runs each).
- Measure wall-clock latency per call and estimate tokens/second from `usage`.
