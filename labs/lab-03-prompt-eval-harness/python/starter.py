"""Lab 03 — Mini Prompt-Eval Harness (starter).

Work through the TODOs top to bottom. Run from the lab directory:

    python python/starter.py
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[2] / "_shared"))
from llm_client import chat  # noqa: E402

LABELS = ("positive", "negative", "neutral")

# ---------------------------------------------------------------------------
# Test set — input review + expected label (feel free to add your own)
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
# Task 2 — Three prompt variants (system prompts). Fill in V2 and V3.
# ---------------------------------------------------------------------------

V1_BARE = "Classify the sentiment of the review."

# TODO: V2 — keep the task, ADD strict output rules:
#   exactly one word, lowercase, from {positive, negative, neutral},
#   no punctuation / explanations / extra words.
V2_CONSTRAINED = """\
Classify the sentiment of the product review.
"""

# TODO: V3 — V2 plus three worked examples (one per label), e.g.
#   Review: "..."
#   Answer: positive
V3_FEW_SHOT = V2_CONSTRAINED + """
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
    """TODO: pass iff the expected label appears in the (lowercased) output
    AND neither of the other two labels does.

    The second condition catches waffling like "mostly positive with some
    negative undertones" — for a classifier, that's a failure.
    """
    raise NotImplementedError("Task 1: implement grade()")


# ---------------------------------------------------------------------------
# Task 3 — The runner
# ---------------------------------------------------------------------------

def run_eval(variants: dict[str, str], cases: list[dict]) -> None:
    """TODO:
    1. For each variant x each case, call:
         chat([{"role": "user", "content": f'Review: "{case["input"]}"'}],
              system=<variant prompt>, temperature=0.0, max_tokens=50)
       and grade the output.
    2. Print a scoreboard: variant | passes | total | pass rate.
    3. Print every FAILURE with its raw output — read them! Failure analysis
       is where prompt improvements come from (that's Task 4).
    """
    raise NotImplementedError("Task 3: implement run_eval()")


if __name__ == "__main__":
    # Sanity-check the grader before spending API calls on it:
    assert grade("positive", "positive")
    assert grade("The sentiment is Negative.", "negative")
    assert not grade("mostly positive with negative undertones", "positive")
    assert not grade("I think it is good", "positive")
    print("grader self-test passed")

    print(f"Running {len(VARIANTS)} variants x {len(TEST_CASES)} cases ...")
    run_eval(VARIANTS, TEST_CASES)

    # Task 4: read the failures above, then add a "V4" variant to VARIANTS
    # that fixes the OBSERVED failure mode, and re-run.
