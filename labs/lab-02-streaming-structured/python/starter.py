"""Lab 02 — Streaming + Structured JSON Output (starter).

Work through the TODOs top to bottom. Run from the lab directory:

    python python/starter.py
"""

from __future__ import annotations

import json
import re
import sys
import time
from pathlib import Path
from typing import Any

sys.path.append(str(Path(__file__).resolve().parents[2] / "_shared"))
from llm_client import chat  # noqa: E402

SAMPLE_EMAIL = """\
Subject: Fed up with my Nimbus X200

Hi, this is Maria Gonzalez. I bought the Nimbus X200 espresso machine six
weeks ago and I'm honestly disappointed. The steam wand leaks water all over
the counter, and since yesterday the display shows error E-14 and it won't
brew at all. I've already descaled it twice, which didn't help. I expected
much better for the price. Please tell me how to get this fixed or refunded.
"""


# ---------------------------------------------------------------------------
# Task 1 — Stream and time it
# ---------------------------------------------------------------------------

def task1_stream() -> None:
    print("=== Task 1: streaming ===")
    # TODO:
    #   1. note the start time (time.perf_counter())
    #   2. call chat([...], stream=True) — it returns a GENERATOR of text chunks
    #   3. for each chunk: print(chunk, end="", flush=True)
    #      and record the time when the FIRST chunk arrives
    #   4. afterwards, print time-to-first-token and total time
    ...


# ---------------------------------------------------------------------------
# Task 2 — Write the validator
# ---------------------------------------------------------------------------

ALLOWED_SENTIMENTS = {"positive", "neutral", "negative"}


def validate(data: Any) -> list[str]:
    """Return a list of human-readable problems. Empty list = valid.

    TODO: check that `data`
      - is a dict
      - has exactly the keys: customer_name (str), product (str),
        sentiment (str), issues (list) — report missing AND unexpected keys
      - sentiment is one of ALLOWED_SENTIMENTS
      - issues is a NON-EMPTY list of strings

    Write clear messages — they get sent back to the model on retry.
    """
    errors: list[str] = []
    # ... your checks here ...
    return errors


# ---------------------------------------------------------------------------
# Task 3 — Extract with a retry loop
# ---------------------------------------------------------------------------

EXTRACT_PROMPT = """\
Extract a support-ticket summary from the email below.

Return ONLY a JSON object with exactly these keys:
  "customer_name": string
  "product":       string
  "sentiment":     "positive" | "neutral" | "negative"
  "issues":        array of short strings, one per distinct problem

No prose, no Markdown fences — just the JSON object.

Email:
---
{email}
---
"""


def strip_fences(text: str) -> str:
    """Remove ```json ... ``` fences that models love to add."""
    match = re.search(r"```(?:json)?\s*(.*?)\s*```", text, re.DOTALL)
    return match.group(1) if match else text.strip()


def extract(email: str, max_attempts: int = 3) -> dict[str, Any]:
    """TODO: the extract-validate-retry loop.

    1. Start with messages = [user turn containing EXTRACT_PROMPT + email].
    2. For each attempt (up to max_attempts):
       a. call chat(messages, temperature=0.0)
       b. strip_fences(), then json.loads() — treat a JSONDecodeError as a
          validation error like any other
       c. run validate(); if no errors, return the parsed dict
       d. otherwise APPEND the assistant's raw reply and a user turn listing
          the errors ("Your previous JSON had these problems: ... Return the
          corrected JSON object only.") — the model needs to see its own
          mistake to fix it
    3. Raise RuntimeError if all attempts fail.
    """
    raise NotImplementedError("Task 3: implement extract()")


def task3_extract() -> None:
    print("=== Task 3: structured extraction with retries ===")
    result = extract(SAMPLE_EMAIL)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    task1_stream()

    print("=== Task 2: validator self-test ===")
    assert validate({"customer_name": "A", "product": "B", "sentiment": "negative", "issues": ["x"]}) == []
    assert any("sentiment" in e for e in validate(
        {"customer_name": "A", "product": "B", "sentiment": "angry", "issues": ["x"]}))
    assert any("missing" in e.lower() for e in validate({"product": "B"}))
    print("validator self-test passed\n")

    task3_extract()
