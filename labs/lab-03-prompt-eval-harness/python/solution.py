"""Lab 03 — Mini Prompt-Eval Harness (reference solution).

Run from the lab directory:  python python/solution.py
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[2] / "_shared"))
from llm_client import chat  # noqa: E402

LABELS = ("positive", "negative", "neutral")

# ---------------------------------------------------------------------------
# Test set — input review + expected label
# ---------------------------------------------------------------------------

TEST_CASES = [
    {"input": "Absolutely love this keyboard, best purchase I've made all year!", "expected": "positive"},
    {"input": "It broke after two days and support never answered my emails.", "expected": "negative"},
    {"input": "The package arrived on Tuesday. It contains a phone case.", "expected": "neutral"},
    {"input": "Exceeded my expectations — the battery lasts a full week.", "expected": "positive"},
    {"input": "Total waste of money. The screen scratched in my pocket on day one.", "expected": "negative"},
    {"input": "It's a stapler. It staples paper. Does what it says.", "expected": "neutral"},
    {"input": "I was skeptical at first, but honestly, this blender is fantastic.", "expected": "positive"},
    {"input": "Not worth it. Flimsy plastic, misleading photos, slow shipping.", "expected": "negative"},
]

# ---------------------------------------------------------------------------
# Prompt variants (system prompts)
# ---------------------------------------------------------------------------

V1_BARE = "Classify the sentiment of the review."

V2_CONSTRAINED = """\
Classify the sentiment of the product review.

Rules:
- Reply with exactly ONE word: positive, negative, or neutral.
- Lowercase only. No punctuation, no explanations, no extra words.
"""

V3_FEW_SHOT = V2_CONSTRAINED + """
Examples:
Review: "This charger is brilliant, my phone is full in 20 minutes."
Answer: positive

Review: "Arrived cracked and the seller ignored my refund request."
Answer: negative

Review: "The manual is 12 pages long and printed in four languages."
Answer: neutral
"""

VARIANTS = {
    "V1 bare": V1_BARE,
    "V2 constrained": V2_CONSTRAINED,
    "V3 few-shot": V3_FEW_SHOT,
}


# ---------------------------------------------------------------------------
# Task 1 — The grader
# ---------------------------------------------------------------------------

def grade(output: str, expected: str) -> bool:
    """Pass iff the expected label appears and neither other label does."""
    text = output.lower()
    if expected not in text:
        return False
    others = [l for l in LABELS if l != expected]
    return not any(o in text for o in others)


# ---------------------------------------------------------------------------
# Task 3 — The runner
# ---------------------------------------------------------------------------

def run_eval(variants: dict[str, str], cases: list[dict]) -> None:
    results: dict[str, list[dict]] = {}

    for name, system_prompt in variants.items():
        rows = []
        for case in cases:
            output = str(chat(
                [{"role": "user", "content": f'Review: "{case["input"]}"'}],
                system=system_prompt,
                temperature=0.0,
                max_tokens=50,
            )).strip()
            rows.append({
                "input": case["input"],
                "expected": case["expected"],
                "output": output,
                "passed": grade(output, case["expected"]),
            })
        results[name] = rows

    # Scoreboard
    print(f"\n{'variant':<18} {'pass':>4} {'total':>5} {'rate':>7}")
    print("-" * 38)
    for name, rows in results.items():
        passed = sum(r["passed"] for r in rows)
        print(f"{name:<18} {passed:>4} {len(rows):>5} {passed / len(rows):>6.0%}")

    # Failure analysis — this is where the learning happens
    print("\nFailures:")
    any_failures = False
    for name, rows in results.items():
        for r in rows:
            if not r["passed"]:
                any_failures = True
                print(f"  [{name}] expected={r['expected']!r}")
                print(f"    review: {r['input']}")
                print(f"    output: {r['output']!r}")
    if not any_failures:
        print("  none — your evals are too easy for this model. Add harder cases!")


if __name__ == "__main__":
    print(f"Running {len(VARIANTS)} variants x {len(TEST_CASES)} cases "
          f"= {len(VARIANTS) * len(TEST_CASES)} calls at temperature 0 ...")
    run_eval(VARIANTS, TEST_CASES)
