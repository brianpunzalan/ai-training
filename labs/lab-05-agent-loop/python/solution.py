"""Lab 05 — Agent Loop with Tool Calling (reference solution).

Run from the lab directory:  python python/solution.py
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

_OPS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.Pow: operator.pow,
    ast.USub: operator.neg,
}


def calculator(expression: str) -> str:
    """Safely evaluate arithmetic by walking the AST — never eval() model input."""
    def evaluate(node: ast.AST) -> float:
        if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):
            return node.value
        if isinstance(node, ast.BinOp) and type(node.op) in _OPS:
            return _OPS[type(node.op)](evaluate(node.left), evaluate(node.right))
        if isinstance(node, ast.UnaryOp) and type(node.op) in _OPS:
            return _OPS[type(node.op)](evaluate(node.operand))
        raise ValueError(f"unsupported syntax: {type(node).__name__}")

    result = evaluate(ast.parse(expression, mode="eval").body)
    return str(result)


def get_current_time() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def search_notes(query: str) -> str:
    matches = [n for n in NOTES if query.lower() in n.lower()]
    return "\n".join(matches) if matches else "no notes found"


# ---------------------------------------------------------------------------
# Task 2 — Tool definitions (the descriptions ARE prompts — write them well)
# ---------------------------------------------------------------------------

TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "calculator",
            "description": "Evaluate an arithmetic expression with + - * / ** and parentheses, e.g. '(17.5*4)+3'.",
            "parameters": {
                "type": "object",
                "properties": {
                    "expression": {"type": "string", "description": "The expression to evaluate."},
                },
                "required": ["expression"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_current_time",
            "description": "Get the current date and time in UTC as an ISO-8601 string.",
            "parameters": {"type": "object", "properties": {}},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "search_notes",
            "description": "Search the user's personal notes for a keyword (case-insensitive substring match).",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "Keyword to search for, e.g. 'birthday'."},
                },
                "required": ["query"],
            },
        },
    },
]

DISPATCH = {
    "calculator": lambda args: calculator(args["expression"]),
    "get_current_time": lambda args: get_current_time(),
    "search_notes": lambda args: search_notes(args["query"]),
}


# ---------------------------------------------------------------------------
# Tasks 3 & 4 — The loop, with error recovery
# ---------------------------------------------------------------------------

def run_agent(user_message: str) -> str:
    print(f"\nUSER: {user_message}")
    messages: list[dict] = [{"role": "user", "content": user_message}]

    for iteration in range(1, MAX_ITERATIONS + 1):
        response = chat(messages, system=SYSTEM, tools=TOOLS, temperature=0.2)

        # Plain text -> the agent is done.
        if isinstance(response, str):
            print(f"AGENT ({iteration} iteration(s)): {response.strip()}")
            return response

        # Tool calls -> execute each one and feed the results back.
        messages.append({
            "role": "assistant",
            "content": response["content"],
            "tool_calls": response["tool_calls"],
        })
        for call in response["tool_calls"]:
            handler = DISPATCH.get(call["name"])
            if handler is None:
                result = f"Error: unknown tool '{call['name']}'"
            else:
                try:
                    result = handler(call["arguments"])
                except Exception as exc:  # Task 4: the MODEL sees the failure
                    result = f"Error: {exc}"
            print(f"  tool {call['name']}({call['arguments']}) -> {result!r}")
            messages.append({
                "role": "tool",
                "content": result,
                "tool_call_id": call["id"],
            })

    return "Gave up: hit the iteration cap without a final answer."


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
