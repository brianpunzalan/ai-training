# Lab 07 — LLM-as-Judge Eval Pipeline

**Pairs with:** Module 7 · [LLM-as-Judge](#/lesson/evaluation/llm-as-judge)

## Goal

Build a judge pipeline and — the part most people skip — **check whether the
judge itself can be trusted**:

1. a **golden set** of support-bot replies, each hand-labeled `pass`/`fail`,
2. a **rubric-based judge prompt** that returns a structured verdict,
3. a runner that judges every reply at `temperature=0`,
4. an **agreement report**: confusion matrix + agreement rate between judge
   and human labels.

The golden set includes hard cases on purpose: a polite-but-wrong answer (the
classic judge trap — friendliness is not correctness) and a correct-but-blunt
one. If your judge falls for the polite hallucination, you'll see it in the
matrix — that's the lab working, not failing.

## Setup

Provider setup as in `labs/README.md`. A judge needs a decent
model; with Ollama prefer `qwen2.5` or `llama3.1:8b` over the smallest models.

```bash
python python/starter.py          # from labs/lab-07-llm-as-judge/
npx tsx typescript/starter.ts
```

## The scenario

A support bot for the **Nimbus X200 espresso machine** answers customer
questions. The facts (given in the starter as `PRODUCT_FACTS`): 2-year
warranty, descale every 8 weeks, water tank is hand-wash only, no voice
control. Each golden-set item is a `(question, bot_reply, human_label)`
triple.

## Tasks

### Task 1 — The judge prompt

Write `JUDGE_SYSTEM` with:

- the **rubric**: factually consistent with `PRODUCT_FACTS`; actually answers
  the question; professional tone; no invented features/policies;
- a hard rule that **factual errors mean `fail` regardless of tone** (this is
  the sentence that saves you from the polite-hallucination trap);
- the output contract: JSON only —
  `{"verdict": "pass"|"fail", "reasoning": "<one sentence>"}`. Ask for the
  reasoning *before* the verdict is your call — try both orders and see if it
  changes anything.

### Task 2 — One judgment

`judge_reply(question, reply)`: send the facts + question + bot reply,
`temperature=0`, parse the JSON (strip code fences — reuse the Lab 02 trick),
one retry on malformed output, then give up with a `fail` verdict marked
`"judge_error"`. A judge that crashes on weird output is a judge you can't
put in CI.

### Task 3 — Agreement report

Judge the whole golden set and compare with human labels:

- **agreement rate** — fraction where judge == human;
- **confusion matrix** — human pass/fail × judge pass/fail (four counts);
- every **disagreement**, printed with the judge's reasoning.

Read the disagreements. Judge too lenient (fails it passes)? Too harsh?
The direction of the errors tells you which rubric line to sharpen.

### Task 4 — Tighten the rubric

Pick the worst disagreement, adjust the rubric to address it *specifically*,
re-run, and confirm the fix didn't break agreement elsewhere. Rubric
iteration is prompt iteration (Lab 03) applied to the meta-level.

## Stretch goals

- Run the judge 3× per item; report which items flip verdicts (judge flakiness).
- Add a `confidence: 0-1` field to the verdict and check whether low
  confidence correlates with disagreements.
- Try a weaker judge model (e.g. `llama3.2`) and quantify how much agreement
  drops — "how much judge can I afford?" is a real production question.
- Position-bias probe: also ask the judge to *compare* two replies A/B, then
  swap their order and count contradictions.
