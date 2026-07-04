# Lab 03 — Mini Prompt-Eval Harness

**Pairs with:** Module 2 · [The Prompt Iteration Workflow](#/lesson/prompting/prompt-iteration)

## Goal

Stop judging prompts by vibes. You'll build a tiny but real eval harness that:

1. defines a **test set** of inputs with expected labels,
2. defines several **prompt variants** for the same task,
3. runs every variant against every case at `temperature=0`,
4. grades outputs automatically and prints a **scoreboard** so the best prompt
   wins on data, not on the last example you happened to try.

The task under test: **sentiment classification** of short product reviews into
`positive` / `negative` / `neutral`. It's deliberately simple so the harness —
not the task — is the star.

## Setup

Provider setup as in `labs/README.md`. Run:

```bash
python python/starter.py          # from labs/lab-03-prompt-eval-harness/
npx tsx typescript/starter.ts
```

## Tasks

### Task 1 — The grader

Model output is messy: `"Positive."`, `"The sentiment is negative"`, or three
paragraphs of hedging. Write `grade(output, expected)` that:

- lowercases the output,
- passes only if the expected label **appears** in the output **and neither of
  the other two labels does** (this catches "mostly positive with negative
  undertones"-style waffling),
- returns `True`/`False`.

Grade the *behavior you want*: a classifier that answers with anything other
than one clear label is failing, even if the "right" word is in there somewhere.

### Task 2 — Three prompt variants

The starter defines the variants as system prompts; fill in their text:

- **V1 bare** — just "Classify the sentiment of the review." (the naive baseline)
- **V2 constrained** — add strict output rules: reply with exactly one word,
  lowercase, from the allowed set; no explanations.
- **V3 few-shot** — V2 plus 3 worked examples (one per label) inside the
  system prompt.

### Task 3 — The runner

Implement `run_eval()`:

- for each variant × each test case: call the model with the variant as
  `system`, the review as the user message, `temperature=0`, small `max_tokens`;
- grade each output, collect pass/fail plus the raw output for failures;
- print a table: variant name, passes, total, pass rate;
- below the table, print each failure with its raw output so you can *read*
  what went wrong — failure analysis is where prompt improvements come from.

Expected shape of result: V1 scores worst (unparseable chatter), V2 and V3 near
the top. With a small local model the few-shot gap is usually visible; with a
frontier model all three may saturate — that's a lesson too (evals must be
harder than the model).

### Task 4 — Iterate

Look at V3's failures (or V2's if V3 is perfect). Write a **V4** that fixes the
observed failure mode — not a hypothetical one. Re-run. This loop —
*run → read failures → tweak → re-run* — is the whole discipline.

## Stretch goals

- Add mixed-sentiment "trap" cases (`"Great screen, terrible battery"`) with
  the label you *decide* is correct — now your prompt must define policy.
- Run each case 3× and report flakiness (cases that don't always agree even
  at temperature 0).
- Persist results to JSON and diff two runs — a one-file regression gate.
