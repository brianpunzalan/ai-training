"""Lab 07 — LLM-as-Judge Eval Pipeline (starter).

Work through the TODOs top to bottom. Run from the lab directory:

    python python/starter.py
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

# TODO: write the judge system prompt. It needs:
#   - the rubric: factually consistent with the facts; actually answers the
#     question (evasive non-answers fail); professional tone; no invented
#     features/policies/numbers
#   - the HARD RULE: factual errors mean fail REGARDLESS of tone — and a blunt
#     but correct answer is a pass. (This sentence is what defeats the
#     polite-hallucination trap in the golden set.)
#   - the output contract: ONLY a JSON object like
#       {"reasoning": "<one sentence>", "verdict": "pass" or "fail"}
JUDGE_SYSTEM = """\
"""


def strip_fences(text: str) -> str:
    match = re.search(r"```(?:json)?\s*(.*?)\s*```", text, re.DOTALL)
    return match.group(1) if match else text.strip()


# ---------------------------------------------------------------------------
# Task 2 — One judgment
# ---------------------------------------------------------------------------

def judge_reply(question: str, reply: str) -> dict:
    """TODO:
    1. Build the user message: PRODUCT_FACTS + the customer question + the
       bot reply to evaluate.
    2. chat(..., system=JUDGE_SYSTEM, temperature=0.0)
    3. strip_fences() + json.loads(); accept only verdict in {"pass","fail"}.
    4. On malformed output: retry ONCE (append the bad output + a correction
       request to the messages), then give up with
       {"verdict": "fail", "reasoning": "judge_error: ..."} —
       a judge that crashes on weird output can't go in CI.
    """
    raise NotImplementedError("Task 2: implement judge_reply()")


# ---------------------------------------------------------------------------
# Task 3 — Agreement report
# ---------------------------------------------------------------------------

def run_pipeline() -> None:
    """TODO:
    1. judge_reply() every GOLDEN_SET item; record judge verdict + reasoning
       and whether it agrees with the human label.
    2. Print the agreement rate (agreements / total).
    3. Print the 2x2 confusion matrix: human pass/fail x judge pass/fail.
       (top-right = judge too harsh, bottom-left = judge too lenient)
    4. Print every disagreement with the judge's reasoning — then READ them.
       The direction of the errors tells you which rubric line to sharpen
       (that's Task 4).
    """
    raise NotImplementedError("Task 3: implement run_pipeline()")


if __name__ == "__main__":
    print(f"judging {len(GOLDEN_SET)} golden-set items at temperature 0 ...\n")
    run_pipeline()

    # Task 4: pick the worst disagreement above, sharpen ONE rubric line in
    # JUDGE_SYSTEM to address it specifically, re-run, and check you didn't
    # lose agreement elsewhere.
