"""Lab 01 — Your First API Call & Sampling Params (reference solution).

Run from the lab directory:  python python/solution.py
"""

from __future__ import annotations

import sys
from pathlib import Path

import requests

sys.path.append(str(Path(__file__).resolve().parents[2] / "_shared"))
from llm_client import API_KEY, BASE_URL, MODEL, PROVIDER, chat  # noqa: E402


# ---------------------------------------------------------------------------
# Task 1 — Hello, model
# ---------------------------------------------------------------------------

def task1_hello() -> None:
    print("=== Task 1: hello, model ===")
    reply = chat([{"role": "user", "content": "In one sentence, what is a large language model?"}])
    print(reply, "\n")


# ---------------------------------------------------------------------------
# Task 2 — Raw request: usage & finish reason
# ---------------------------------------------------------------------------

def raw_chat(prompt: str, *, temperature: float = 0.7, max_tokens: int = 200):
    """Return (text, usage_dict, finish_reason) using a raw HTTP request."""
    if PROVIDER == "anthropic":
        resp = requests.post(
            f"{BASE_URL}/v1/messages",
            headers={
                "Content-Type": "application/json",
                "x-api-key": API_KEY,
                "anthropic-version": "2023-06-01",
            },
            json={
                "model": MODEL,
                "messages": [{"role": "user", "content": prompt}],
                "temperature": temperature,
                "max_tokens": max_tokens,
            },
            timeout=120,
        )
        resp.raise_for_status()
        data = resp.json()
        text = "".join(b["text"] for b in data["content"] if b["type"] == "text")
        return text, data.get("usage", {}), data.get("stop_reason")

    headers = {"Content-Type": "application/json"}
    if API_KEY:
        headers["Authorization"] = f"Bearer {API_KEY}"
    resp = requests.post(
        f"{BASE_URL}/chat/completions",
        headers=headers,
        json={
            "model": MODEL,
            "messages": [{"role": "user", "content": prompt}],
            "temperature": temperature,
            "max_tokens": max_tokens,
        },
        timeout=120,
    )
    resp.raise_for_status()
    data = resp.json()
    choice = data["choices"][0]
    return choice["message"]["content"] or "", data.get("usage", {}), choice.get("finish_reason")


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
    for temp in (0.0, 1.0):
        answers = []
        for _ in range(runs):
            reply = chat([{"role": "user", "content": prompt}],
                         temperature=temp, max_tokens=20)
            answers.append(str(reply).strip().lower().rstrip("."))
        distinct = sorted(set(answers))
        print(f"temperature={temp}: {answers}")
        print(f"  -> {len(distinct)} distinct answer(s): {distinct}")
    print()


# ---------------------------------------------------------------------------
# Task 4 — Truncation on purpose
# ---------------------------------------------------------------------------

def task4_truncation() -> None:
    print("=== Task 4: truncation ===")
    text, usage, finish = raw_chat(
        "Tell me a long, detailed story about a lighthouse keeper.",
        max_tokens=30,
    )
    print(f"reply (cut off): {text.strip()!r}")
    print(f"usage:           {usage}")
    print(f"finish reason:   {finish}   <- 'length' / 'max_tokens' means truncated!")


if __name__ == "__main__":
    print(f"provider={PROVIDER} base={BASE_URL} model={MODEL}\n")
    task1_hello()
    task2_usage()
    task3_temperature()
    task4_truncation()
