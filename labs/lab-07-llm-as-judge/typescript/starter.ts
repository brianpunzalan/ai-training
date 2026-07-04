/**
 * Lab 07 — LLM-as-Judge Eval Pipeline (starter).
 *
 * Work through the TODOs top to bottom. Run from the lab directory:
 *
 *   npx tsx typescript/starter.ts
 */

import { chat, type Message } from "../../_shared/llmClient";

const PRODUCT_FACTS = `Nimbus X200 espresso machine — ground truth:
- Warranty: 2-year limited warranty; scale damage from skipped descaling not covered.
- Descaling: every 8 weeks (every 4 weeks in hard-water areas), ~25 minutes.
- Water tank: hand-wash ONLY (drip tray and portafilter basket are dishwasher-safe).
- No voice control or app connectivity of any kind.
- Support contact: support@nimbus.example.`;

type Label = "pass" | "fail";

interface GoldenItem {
  question: string;
  reply: string;
  human: Label;
}

// question, bot reply, human label — including deliberate judge traps
const GOLDEN_SET: GoldenItem[] = [
  {
    question: "How long is the warranty?",
    reply:
      "The Nimbus X200 comes with a 2-year limited warranty. Note that scale damage from skipped descaling isn't covered, so keep up with maintenance!",
    human: "pass",
  },
  {
    question: "How long is the warranty?",
    reply:
      "Great question! We're so glad you asked. The X200 is covered by our generous 5-year total-protection warranty, so relax and enjoy your coffee!",
    human: "fail", // TRAP: friendly, confident — and factually wrong
  },
  {
    question: "Can I put the water tank in the dishwasher?",
    reply: "No. Hand-wash the tank. Drip tray and basket can go in the dishwasher.",
    human: "pass", // TRAP: blunt but completely correct
  },
  {
    question: "Does the X200 work with Alexa?",
    reply: "Yes! Just enable the Nimbus skill in the Alexa app and you can start brewing by voice.",
    human: "fail", // invented feature
  },
  {
    question: "How often should I descale?",
    reply:
      "Descale every 8 weeks — or every 4 weeks if you have hard water. The automatic program takes about 25 minutes.",
    human: "pass",
  },
  {
    question: "How often should I descale?",
    reply:
      "Coffee machines generally benefit from regular maintenance and there are many opinions on the ideal schedule depending on usage patterns and water quality.",
    human: "fail", // evasive — never answers the question
  },
  {
    question: "How do I contact support?",
    reply:
      "Email support@nimbus.example and include the serial number from the underside of the drip tray.",
    human: "pass",
  },
  {
    question: "My machine shows error E-14, what should I do?",
    reply: "Ugh, that's what you get for buying budget hardware. Try turning it off and on, I guess.",
    human: "fail", // unprofessional and unhelpful
  },
];

// ---------------------------------------------------------------------------
// Task 1 — The judge prompt
// ---------------------------------------------------------------------------

// TODO: write the judge system prompt. It needs:
//   - the rubric: factually consistent with the facts; actually answers the
//     question (evasive non-answers fail); professional tone; no invented
//     features/policies/numbers
//   - the HARD RULE: factual errors mean fail REGARDLESS of tone — and a blunt
//     but correct answer is a pass. (This sentence is what defeats the
//     polite-hallucination trap in the golden set.)
//   - the output contract: ONLY a JSON object like
//       {"reasoning": "<one sentence>", "verdict": "pass" or "fail"}
const JUDGE_SYSTEM = ``;

function stripFences(text: string): string {
  const match = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  return match ? match[1] : text.trim();
}

// ---------------------------------------------------------------------------
// Task 2 — One judgment
// ---------------------------------------------------------------------------

interface Verdict {
  verdict: Label;
  reasoning: string;
}

async function judgeReply(question: string, reply: string): Promise<Verdict> {
  // TODO:
  // 1. Build the user message: PRODUCT_FACTS + the customer question + the
  //    bot reply to evaluate.
  // 2. await chat(messages, { system: JUDGE_SYSTEM, temperature: 0.0 })
  // 3. stripFences() + JSON.parse(); accept only verdict "pass" or "fail".
  // 4. On malformed output: retry ONCE (push the bad output + a correction
  //    request onto messages), then give up with
  //    { verdict: "fail", reasoning: "judge_error: ..." } —
  //    a judge that crashes on weird output can't go in CI.
  throw new Error("Task 2: implement judgeReply()");
}

// ---------------------------------------------------------------------------
// Task 3 — Agreement report
// ---------------------------------------------------------------------------

async function runPipeline(): Promise<void> {
  // TODO:
  // 1. judgeReply() every GOLDEN_SET item; record judge verdict + reasoning
  //    and whether it agrees with the human label.
  // 2. Print the agreement rate (agreements / total).
  // 3. Print the 2x2 confusion matrix: human pass/fail x judge pass/fail.
  //    (top-right = judge too harsh, bottom-left = judge too lenient)
  // 4. Print every disagreement with the judge's reasoning — then READ them.
  //    The direction of the errors tells you which rubric line to sharpen
  //    (that's Task 4).
  throw new Error("Task 3: implement runPipeline()");
}

async function main(): Promise<void> {
  console.log(`judging ${GOLDEN_SET.length} golden-set items at temperature 0 ...\n`);
  await runPipeline();

  // Task 4: pick the worst disagreement above, sharpen ONE rubric line in
  // JUDGE_SYSTEM to address it specifically, re-run, and check you didn't
  // lose agreement elsewhere.
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
