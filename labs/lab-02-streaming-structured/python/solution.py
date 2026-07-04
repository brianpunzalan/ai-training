"""Lab 02 — Streaming + Structured JSON Output (reference solution).

Run from the lab directory:  python python/solution.py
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
    start = time.perf_counter()
    first_token_at: float | None = None

    stream = chat(
        [{"role": "user", "content": "In two short paragraphs, explain why the sky is blue."}],
        stream=True,
        max_tokens=400,
    )
    for chunk in stream:
        if first_token_at is None:
            first_token_at = time.perf_counter()
        print(chunk, end="", flush=True)
    total = time.perf_counter() - start
    ttft = (first_token_at or time.perf_counter()) - start

    print(f"\n\ntime to first token: {ttft:.2f}s")
    print(f"total time:          {total:.2f}s")
    print(f"-> the user saw output after {ttft / total:.0%} of the wait\n")


# ---------------------------------------------------------------------------
# Task 2 — Write the validator
# ---------------------------------------------------------------------------

ALLOWED_SENTIMENTS = {"positive", "neutral", "negative"}
REQUIRED_KEYS = {"customer_name": str, "product": str, "sentiment": str, "issues": list}


def validate(data: Any) -> list[str]:
    """Return a list of human-readable problems. Empty list = valid."""
    errors: list[str] = []
    if not isinstance(data, dict):
        return [f"top-level value must be a JSON object, got {type(data).__name__}"]

    for key, expected_type in REQUIRED_KEYS.items():
        if key not in data:
            errors.append(f"missing required key '{key}'")
        elif not isinstance(data[key], expected_type):
            errors.append(
                f"'{key}' must be a {expected_type.__name__}, got {type(data[key]).__name__}"
            )

    for key in data:
        if key not in REQUIRED_KEYS:
            errors.append(f"unexpected key '{key}'")

    if isinstance(data.get("sentiment"), str) and data["sentiment"] not in ALLOWED_SENTIMENTS:
        errors.append(f"'sentiment' must be one of {sorted(ALLOWED_SENTIMENTS)}, got '{data['sentiment']}'")

    issues = data.get("issues")
    if isinstance(issues, list):
        if not issues:
            errors.append("'issues' must contain at least one item")
        elif not all(isinstance(i, str) for i in issues):
            errors.append("every item in 'issues' must be a string")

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
    messages = [{"role": "user", "content": EXTRACT_PROMPT.format(email=email)}]

    for attempt in range(1, max_attempts + 1):
        raw = str(chat(messages, temperature=0.0, max_tokens=400))
        cleaned = strip_fences(raw)

        try:
            data = json.loads(cleaned)
            errors = validate(data)
        except json.JSONDecodeError as exc:
            data, errors = None, [f"output was not valid JSON: {exc}"]

        if not errors:
            print(f"valid JSON on attempt {attempt}")
            return data

        print(f"attempt {attempt} failed validation: {errors}")
        messages.append({"role": "assistant", "content": raw})
        messages.append({
            "role": "user",
            "content": "Your previous JSON had these problems:\n- "
                       + "\n- ".join(errors)
                       + "\nReturn the corrected JSON object only.",
        })

    raise RuntimeError(f"no valid JSON after {max_attempts} attempts")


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
    assert any("missing" in e for e in validate({"product": "B"}))
    print("validator self-test passed\n")
    task3_extract()
