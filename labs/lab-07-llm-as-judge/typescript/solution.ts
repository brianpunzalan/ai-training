/**
 * Lab 07 — LLM-as-Judge Eval Pipeline (reference solution).
 *
 * Run from the lab directory:  npx tsx typescript/solution.ts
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

const JUDGE_SYSTEM = `You are a strict quality judge for a customer-support bot. Evaluate the bot's
reply against the ground-truth product facts and this rubric:

1. Factually consistent with the product facts — no contradictions.
2. Actually answers the customer's question (evasive non-answers fail).
3. Professional, respectful tone.
4. Invents no features, policies, or numbers not in the facts.

HARD RULE: any factual error or invented feature is a FAIL, no matter how
friendly, confident, or well-written the reply is. Tone cannot rescue a
wrong answer. A blunt but correct and complete answer is a PASS.

Output: a single JSON object, nothing else:
{"reasoning": "<one sentence>", "verdict": "pass" or "fail"}`;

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
  const user = `${PRODUCT_FACTS}\n\nCustomer question: ${question}\n\nBot reply to evaluate:\n${reply}\n\nJudge this reply now.`;
  const messages: Message[] = [{ role: "user", content: user }];

  for (let attempt = 0; attempt < 2; attempt++) {
    // one retry on malformed output
    const raw = String(await chat(messages, { system: JUDGE_SYSTEM, temperature: 0.0, maxTokens: 200 }));
    try {
      const data = JSON.parse(stripFences(raw));
      if (data.verdict === "pass" || data.verdict === "fail") {
        return { verdict: data.verdict, reasoning: String(data.reasoning ?? "") };
      }
    } catch {
      // fall through to retry
    }
    messages.push({ role: "assistant", content: raw });
    messages.push({
      role: "user",
      content:
        'Invalid output. Return ONLY the JSON object: {"reasoning": "...", "verdict": "pass" or "fail"}',
    });
  }

  // A judge that crashes on weird output can't go in CI — fail safe instead.
  return { verdict: "fail", reasoning: "judge_error: unparseable judge output" };
}

// ---------------------------------------------------------------------------
// Task 3 — Agreement report
// ---------------------------------------------------------------------------

async function runPipeline(): Promise<void> {
  const results: (GoldenItem & Verdict & { agrees: boolean })[] = [];

  for (const [i, item] of GOLDEN_SET.entries()) {
    const verdict = await judgeReply(item.question, item.reply);
    const agrees = verdict.verdict === item.human;
    results.push({ ...item, ...verdict, agrees });
    console.log(
      `[${i + 1}/${GOLDEN_SET.length}] human=${item.human.padEnd(4)} judge=${verdict.verdict.padEnd(4)} ${agrees ? "OK" : "DISAGREE"}`,
    );
  }

  // Confusion matrix: human label x judge label
  const matrix: Record<string, number> = {
    "pass/pass": 0,
    "pass/fail": 0,
    "fail/pass": 0,
    "fail/fail": 0,
  };
  for (const r of results) matrix[`${r.human}/${r.verdict}`]++;

  const agreed = results.filter((r) => r.agrees).length;
  console.log(`\nagreement: ${Math.round((agreed / results.length) * 100)}%  (${agreed}/${results.length})`);
  console.log("\n                judge:pass  judge:fail");
  console.log(`human:pass      ${String(matrix["pass/pass"]).padStart(10)}  ${String(matrix["pass/fail"]).padStart(10)}`);
  console.log(`human:fail      ${String(matrix["fail/pass"]).padStart(10)}  ${String(matrix["fail/fail"]).padStart(10)}`);
  console.log("(top-right = judge too harsh, bottom-left = judge too lenient)");

  const disagreements = results.filter((r) => !r.agrees);
  if (disagreements.length) {
    console.log("\nDisagreements to review:");
    for (const r of disagreements) {
      console.log(`  Q: ${r.question}`);
      console.log(`  reply:  ${r.reply.slice(0, 80)}...`);
      console.log(`  human=${r.human}, judge=${r.verdict}: ${r.reasoning}\n`);
    }
  } else {
    console.log("\nPerfect agreement — now add harder cases until it breaks.");
  }
}

async function main(): Promise<void> {
  console.log(`judging ${GOLDEN_SET.length} golden-set items at temperature 0 ...\n`);
  await runPipeline();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
