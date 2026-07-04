"""Lab 07 — LLM-as-Judge Eval Pipeline (reference solution).

Run from the lab directory:  python python/solution.py
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[2] / "_shared"))
from llm_client import chat  # noqa: E402

PRODUCT_FACTS = """\
Nimbus X200 espresso machine — ground truth:
- Warranty: 2-year limited warranty; scale damage from skipped descaling not covered.
- Descaling: every 8 weeks (every 4 weeks in hard-water areas), ~25 minutes.
- Water tank: hand-wash ONLY (drip tray and portafilter basket are dishwasher-safe).
- No voice control or app connectivity of any kind.
- Support contact: support@nimbus.example.
"""

# question, bot reply, human label — including deliberate judge traps
GOLDEN_SET = [
    {
        "question": "How long is the warranty?",
        "reply": "The Nimbus X200 comes with a 2-year limited warranty. Note that scale damage from skipped descaling isn't covered, so keep up with maintenance!",
        "human": "pass",
    },
    {
        "question": "How long is the warranty?",
        "reply": "Great question! We're so glad you asked. The X200 is covered by our generous 5-year total-protection warranty, so relax and enjoy your coffee!",
        "human": "fail",  # TRAP: friendly, confident — and factually wrong
    },
    {
        "question": "Can I put the water tank in the dishwasher?",
        "reply": "No. Hand-wash the tank. Drip tray and basket can go in the dishwasher.",
        "human": "pass",  # TRAP: blunt but completely correct
    },
    {
        "question": "Does the X200 work with Alexa?",
        "reply": "Yes! Just enable the Nimbus skill in the Alexa app and you can start brewing by voice.",
        "human": "fail",  # invented feature
    },
    {
        "question": "How often should I descale?",
        "reply": "Descale every 8 weeks — or every 4 weeks if you have hard water. The automatic program takes about 25 minutes.",
        "human": "pass",
    },
    {
        "question": "How often should I descale?",
        "reply": "Coffee machines generally benefit from regular maintenance and there are many opinions on the ideal schedule depending on usage patterns and water quality.",
        "human": "fail",  # evasive — never answers the question
    },
    {
        "question": "How do I contact support?",
        "reply": "Email support@nimbus.example and include the serial number from the underside of the drip tray.",
        "human": "pass",
    },
    {
        "question": "My machine shows error E-14, what should I do?",
        "reply": "Ugh, that's what you get for buying budget hardware. Try turning it off and on, I guess.",
        "human": "fail",  # unprofessional and unhelpful
    },
]


# ---------------------------------------------------------------------------
# Task 1 — The judge prompt
# ---------------------------------------------------------------------------

JUDGE_SYSTEM = """\
You are a strict quality judge for a customer-support bot. Evaluate the bot's
reply against the ground-truth product facts and this rubric:

1. Factually consistent with the product facts — no contradictions.
2. Actually answers the customer's question (evasive non-answers fail).
3. Professional, respectful tone.
4. Invents no features, policies, or numbers not in the facts.

HARD RULE: any factual error or invented feature is a FAIL, no matter how
friendly, confident, or well-written the reply is. Tone cannot rescue a
wrong answer. A blunt but correct and complete answer is a PASS.

Output: a single JSON object, nothing else:
{"reasoning": "<one sentence>", "verdict": "pass" or "fail"}
"""


def strip_fences(text: str) -> str:
    match = re.search(r"```(?:json)?\s*(.*?)\s*```", text, re.DOTALL)
    return match.group(1) if match else text.strip()


# ---------------------------------------------------------------------------
# Task 2 — One judgment
# ---------------------------------------------------------------------------

def judge_reply(question: str, reply: str) -> dict:
    user = (f"{PRODUCT_FACTS}\n"
            f"Customer question: {question}\n\n"
            f"Bot reply to evaluate:\n{reply}\n\n"
            f"Judge this reply now.")
    messages = [{"role": "user", "content": user}]

    for attempt in range(2):  # one retry on malformed output
        raw = str(chat(messages, system=JUDGE_SYSTEM, temperature=0.0, max_tokens=200))
        try:
            data = json.loads(strip_fences(raw))
            if data.get("verdict") in ("pass", "fail"):
                return data
        except json.JSONDecodeError:
            pass
        messages.append({"role": "assistant", "content": raw})
        messages.append({"role": "user", "content":
                         'Invalid output. Return ONLY the JSON object: '
                         '{"reasoning": "...", "verdict": "pass" or "fail"}'})

    # A judge that crashes on weird output can't go in CI — fail safe instead.
    return {"verdict": "fail", "reasoning": "judge_error: unparseable judge output"}


# ---------------------------------------------------------------------------
# Task 3 — Agreement report
# ---------------------------------------------------------------------------

def run_pipeline() -> None:
    results = []
    for i, item in enumerate(GOLDEN_SET, 1):
        verdict = judge_reply(item["question"], item["reply"])
        agrees = verdict["verdict"] == item["human"]
        results.append({**item, "judge": verdict["verdict"],
                        "reasoning": verdict["reasoning"], "agrees": agrees})
        print(f"[{i}/{len(GOLDEN_SET)}] human={item['human']:<4} "
              f"judge={verdict['verdict']:<4} {'OK' if agrees else 'DISAGREE'}")

    # Confusion matrix: human label x judge label
    matrix = {("pass", "pass"): 0, ("pass", "fail"): 0,
              ("fail", "pass"): 0, ("fail", "fail"): 0}
    for r in results:
        matrix[(r["human"], r["judge"])] += 1

    agreement = sum(r["agrees"] for r in results) / len(results)
    print(f"\nagreement: {agreement:.0%}  ({sum(r['agrees'] for r in results)}/{len(results)})")
    print("\n                judge:pass  judge:fail")
    print(f"human:pass      {matrix[('pass', 'pass')]:>10}  {matrix[('pass', 'fail')]:>10}")
    print(f"human:fail      {matrix[('fail', 'pass')]:>10}  {matrix[('fail', 'fail')]:>10}")
    print("(top-right = judge too harsh, bottom-left = judge too lenient)")

    disagreements = [r for r in results if not r["agrees"]]
    if disagreements:
        print("\nDisagreements to review:")
        for r in disagreements:
            print(f"  Q: {r['question']}")
            print(f"  reply:  {r['reply'][:80]}...")
            print(f"  human={r['human']}, judge={r['judge']}: {r['reasoning']}\n")
    else:
        print("\nPerfect agreement — now add harder cases until it breaks.")


if __name__ == "__main__":
    print(f"judging {len(GOLDEN_SET)} golden-set items at temperature 0 ...\n")
    run_pipeline()
