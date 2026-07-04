"""Lab 01 — Your First API Call & Sampling Params (starter).

Work through the TODOs top to bottom. Run from the lab directory:

    python python/starter.py

Peek at solution.py only when stuck.
"""

from __future__ import annotations

import sys
from pathlib import Path

import requests  # you'll need this for Task 2

sys.path.append(str(Path(__file__).resolve().parents[2] / "_shared"))
from llm_client import API_KEY, BASE_URL, MODEL, PROVIDER, chat  # noqa: E402


# ---------------------------------------------------------------------------
# Task 1 — Hello, model
# ---------------------------------------------------------------------------

def task1_hello() -> None:
    print("=== Task 1: hello, model ===")
    # TODO: call chat() with a single user message, e.g.
    #   [{"role": "user", "content": "In one sentence, what is a large language model?"}]
    # and print the reply.
    ...


# ---------------------------------------------------------------------------
# Task 2 — Raw request: usage & finish reason
# ---------------------------------------------------------------------------

def raw_chat(prompt: str, *, temperature: float = 0.7, max_tokens: int = 200):
    """Return (text, usage_dict, finish_reason) using a raw HTTP request.

    TODO: build the request yourself with `requests.post`.

    OpenAI-compatible (PROVIDER != "anthropic"):
      POST {BASE_URL}/chat/completions
      headers: Content-Type; Authorization: Bearer {API_KEY} (if set)
      body:    {"model": MODEL, "messages": [...], "temperature": ..., "max_tokens": ...}
      extract: choices[0].message.content, usage, choices[0].finish_reason

    Anthropic (PROVIDER == "anthropic"):
      POST {BASE_URL}/v1/messages
      headers: Content-Type; x-api-key: {API_KEY}; anthropic-version: 2023-06-01
      body:    same fields (max_tokens is REQUIRED here)
      extract: the "text" content blocks, usage, stop_reason
    """
    raise NotImplementedError("Task 2: implement raw_chat")


def task2_usage() -> None:
    print("=== Task 2: usage & finish reason ===")
    text, usage, finish = raw_chat("Give me a two-sentence fun fact about octopuses.")
    print(f"reply:         {text.strip()}")
    print(f"usage:         {usage}")
    print(f"finish reason: {finish}\n")


# ---------------------------------------------------------------------------
# Task 3 — Temperature, empirically
# ---------------------------------------------------------------------------

def task3_temperature(runs: int = 5) -> None:
    print("=== Task 3: temperature experiment ===")
    prompt = "Name one animal. Reply with only the animal name."
    # TODO: for temperature in (0.0, 1.0):
    #   - call chat() `runs` times with that temperature (max_tokens=20 is plenty)
    #   - normalize each answer (strip whitespace, lowercase, drop trailing '.')
    #   - print the list of answers and how many DISTINCT ones you got
    # Expected: temp 0 -> ~1 distinct answer, temp 1 -> several.
    ...


# ---------------------------------------------------------------------------
# Task 4 — Truncation on purpose
# ---------------------------------------------------------------------------

def task4_truncation() -> None:
    print("=== Task 4: truncation ===")
    # TODO: use your raw_chat() to request a long story with max_tokens=30,
    # then print the (cut-off) text and the finish reason.
    # It should be "length" (OpenAI-shaped) or "max_tokens" (Anthropic).
    ...


if __name__ == "__main__":
    print(f"provider={PROVIDER} base={BASE_URL} model={MODEL}\n")
    task1_hello()
    task2_usage()
    task3_temperature()
    task4_truncation()
