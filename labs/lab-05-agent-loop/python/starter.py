"""Lab 05 — Agent Loop with Tool Calling (starter).

Work through the TODOs top to bottom. Run from the lab directory:

    python python/starter.py
"""

from __future__ import annotations

import ast
import operator
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[2] / "_shared"))
from llm_client import chat  # noqa: E402

MAX_ITERATIONS = 8

SYSTEM = """\
You are a helpful assistant with tools. Use tools whenever they can answer
part of the question — do not do arithmetic in your head. When you have
everything you need, answer the user concisely.
"""

NOTES = [
    "2026-05-02: Dentist appointment moved to May 9th at 14:00.",
    "2026-05-10: Landlord confirmed rent stays the same until January.",
    "2026-06-01: Gym membership renews on the 3rd of every month, 29.99.",
    "2026-06-14: Sarah's birthday party is on July 12th, bring board games.",
]


# ---------------------------------------------------------------------------
# Task 1 — The tools (plain functions; test them like normal code)
# ---------------------------------------------------------------------------

def calculator(expression: str) -> str:
    """TODO: evaluate arithmetic SAFELY — never eval() model input.

    Parse with ast.parse(expression, mode="eval") and walk the tree, allowing
    only: numeric ast.Constant, ast.BinOp with Add/Sub/Mult/Div/Pow, and
    ast.UnaryOp with USub. Raise ValueError on anything else.
    (The operator module maps ast op types to functions nicely.)
    """
    raise NotImplementedError("Task 1: implement calculator()")


def get_current_time() -> str:
    """TODO: return the current UTC time as an ISO-8601 string.
    Hint: datetime.now(timezone.utc).isoformat()"""
    raise NotImplementedError("Task 1: implement get_current_time()")


def search_notes(query: str) -> str:
    """TODO: case-insensitive substring search over NOTES.
    Return matching lines joined by newlines, or 'no notes found'."""
    raise NotImplementedError("Task 1: implement search_notes()")


# ---------------------------------------------------------------------------
# Task 2 — Tool definitions (the descriptions ARE prompts — write them well)
# ---------------------------------------------------------------------------

# TODO: fill in description + parameters for each tool. OpenAI function shape:
# {
#   "type": "function",
#   "function": {
#     "name": "...",
#     "description": "...",   # this is what the model reads. Be concrete;
#                             # include an example input if it helps.
#     "parameters": {         # JSON Schema for the arguments
#       "type": "object",
#       "properties": {"expression": {"type": "string", "description": "..."}},
#       "required": ["expression"],
#     },
#   },
# }
TOOLS = [
    # calculator ...
    # get_current_time (takes no parameters: "parameters": {"type": "object", "properties": {}})
    # search_notes ...
]

# Dispatch table: tool name -> function taking the parsed arguments dict.
DISPATCH = {
    "calculator": lambda args: calculator(args["expression"]),
    "get_current_time": lambda args: get_current_time(),
    "search_notes": lambda args: search_notes(args["query"]),
}


# ---------------------------------------------------------------------------
# Tasks 3 & 4 — The loop, with error recovery
# ---------------------------------------------------------------------------

def run_agent(user_message: str) -> str:
    """TODO: the agent loop.

    1. messages = [{"role": "user", "content": user_message}]
    2. Loop at most MAX_ITERATIONS times:
       a. response = chat(messages, system=SYSTEM, tools=TOOLS, temperature=0.2)
       b. If response is a str -> final answer: print and return it.
       c. Otherwise response is {"tool_calls": [...], "content": str}:
          - append the assistant turn to messages, KEEPING its tool_calls:
              {"role": "assistant", "content": response["content"],
               "tool_calls": response["tool_calls"]}
          - for each call in response["tool_calls"]:
              * look up call["name"] in DISPATCH (unknown name -> result is an
                error string, do NOT crash)
              * execute inside try/except; on exception the result is
                f"Error: {exc}" — the MODEL should see failures (Task 4)
              * print the call + result (watchability = debuggability)
              * append {"role": "tool", "content": result,
                        "tool_call_id": call["id"]}
    3. If the loop ends without a text answer, return a 'gave up' message.
    """
    raise NotImplementedError("Task 3: implement run_agent()")


if __name__ == "__main__":
    # Tool self-tests — no LLM needed for these:
    assert calculator("(17.5*4)+3") == "73.0"
    try:
        calculator("__import__('os')")
        raise AssertionError("calculator must reject non-arithmetic input")
    except (ValueError, SyntaxError):
        pass
    assert "birthday" in search_notes("birthday").lower()
    print("tool self-tests passed")

    run_agent("What is (17.5 * 4) + 3? And what time is it right now in UTC?")
    run_agent("When is Sarah's birthday party, and how many days is that after July 1st?")
    # Task 4 demo — the division error goes back to the model, not up the stack:
    run_agent("What is 15% of the number you get when you divide 100 by 0?")
