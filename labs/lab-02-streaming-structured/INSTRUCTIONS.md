# Lab 02 — Streaming + Structured JSON Output

**Pairs with:** Module 3 · [Streaming Responses](#/lesson/structured-outputs/streaming) and [Structured Output Techniques](#/lesson/structured-outputs/structured-output-techniques)

## Goal

Two production skills in one lab:

1. **Streaming** — consume a token stream, print it live, and measure
   *time-to-first-token* vs *total time* to see why streamed UX feels faster.
2. **Structured output** — extract schema-shaped JSON from messy free text,
   **validate it yourself**, and build a **retry loop that feeds validation
   errors back to the model** until the output passes (or you give up).

No validation libraries — you write the validator so you understand exactly
what "valid" means. (In real projects you'd reach for Pydantic/Zod; the logic
is the same.)

## Setup

Provider setup as in `labs/README.md`. Run:

```bash
python python/starter.py          # from labs/lab-02-streaming-structured/
npx tsx typescript/starter.ts
```

## Tasks

### Task 1 — Stream and time it

Stream a ~2 paragraph answer (`stream=True` in Python, `chatStream()` in
TypeScript). As chunks arrive:

- print each chunk immediately (no newline between chunks — it should read
  like typing),
- record the timestamp of the **first** chunk,
- when the stream ends, print **time-to-first-token** and **total time**.

Notice the gap: the first token often arrives in a fraction of the total time.
That gap is exactly what streaming buys you in perceived latency.

### Task 2 — Write the validator

The extraction target is a support-ticket summary with this schema:

```json
{
  "customer_name": "string",
  "product":       "string",
  "sentiment":     "positive | neutral | negative",
  "issues":        ["string", ...]   // at least one
}
```

Write `validate(data)` that returns a **list of human-readable error strings**
(empty list = valid). Check: required keys present, no unexpected keys wrong,
types correct, `sentiment` in the allowed enum, `issues` a non-empty list of
strings. Good error messages matter — they become the retry prompt.

### Task 3 — Extract with a retry loop

Given the sample email in the starter, build `extract()`:

1. Prompt the model (temperature 0) to return **only JSON** matching the schema.
2. Strip Markdown code fences if present, then `JSON.parse` / `json.loads`.
   A parse failure is just another validation error.
3. If `validate()` returns errors, send a follow-up turn: *"Your previous JSON
   had these problems: … Return corrected JSON only."* and try again.
4. Give up after 3 attempts and raise/throw.

Print the attempt count and the final parsed object. Run it a few times — with
small local models you'll actually see the retry path fire.

## Stretch goals

- Stream Task 3's response too and parse when complete (streaming + JSON is
  a real production pattern — you can't validate until the stream ends).
- Add a second, deliberately hostile sample input (missing info, two customers
  mentioned) and see how the schema holds up.
- Port your validator to Pydantic (Python) or Zod (TypeScript) and compare
  error quality.
