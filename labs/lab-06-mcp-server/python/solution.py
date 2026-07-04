"""Lab 06 — Build a Tiny MCP Server (reference solution).

A Model Context Protocol server over stdio, from scratch: JSON-RPC 2.0,
one message per line. No SDK, no LLM client — pure protocol.

Test it:  see INSTRUCTIONS.md Task 4 for a copy-paste pipe test.
"""

from __future__ import annotations

import json
import random
import sys
from datetime import datetime, timezone
from typing import Any

PROTOCOL_VERSION = "2025-06-18"
SERVER_INFO = {"name": "tiny-mcp", "version": "0.1.0"}


# ---------------------------------------------------------------------------
# The tools themselves — plain functions
# ---------------------------------------------------------------------------

def roll_dice(sides: int, count: int) -> str:
    if sides < 1 or count < 1 or count > 100:
        raise ValueError("sides must be >= 1 and 1 <= count <= 100")
    rolls = [random.randint(1, sides) for _ in range(count)]
    return f"rolled {count}d{sides}: {rolls} (total {sum(rolls)})"


def word_count(text: str) -> str:
    return json.dumps({
        "words": len(text.split()),
        "characters": len(text),
        "lines": text.count("\n") + 1 if text else 0,
    })


def get_time() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


TOOL_DEFS = [
    {
        "name": "roll_dice",
        "description": "Roll dice and return the individual rolls and their total.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "sides": {"type": "integer", "description": "Number of sides per die."},
                "count": {"type": "integer", "description": "How many dice to roll."},
            },
            "required": ["sides", "count"],
        },
    },
    {
        "name": "word_count",
        "description": "Count words, characters, and lines in a text.",
        "inputSchema": {
            "type": "object",
            "properties": {"text": {"type": "string", "description": "The text to analyze."}},
            "required": ["text"],
        },
    },
    {
        "name": "get_time",
        "description": "Get the current date and time in UTC (ISO-8601).",
        "inputSchema": {"type": "object", "properties": {}},
    },
]

DISPATCH = {
    "roll_dice": lambda args: roll_dice(int(args["sides"]), int(args["count"])),
    "word_count": lambda args: word_count(str(args["text"])),
    "get_time": lambda args: get_time(),
}


# ---------------------------------------------------------------------------
# JSON-RPC plumbing
# ---------------------------------------------------------------------------

def send(message: dict[str, Any]) -> None:
    """One message per line on stdout; stdout belongs to the protocol."""
    sys.stdout.write(json.dumps(message) + "\n")
    sys.stdout.flush()


def reply(request_id: Any, result: dict[str, Any]) -> None:
    send({"jsonrpc": "2.0", "id": request_id, "result": result})


def reply_error(request_id: Any, code: int, message: str) -> None:
    send({"jsonrpc": "2.0", "id": request_id, "error": {"code": code, "message": message}})


def log(*args: Any) -> None:
    """Debug output goes to STDERR — never pollute the protocol stream."""
    print("[tiny-mcp]", *args, file=sys.stderr)


# ---------------------------------------------------------------------------
# Method handlers
# ---------------------------------------------------------------------------

def handle_initialize(request_id: Any, params: dict[str, Any]) -> None:
    log("initialize from", params.get("clientInfo", {}).get("name", "unknown client"))
    reply(request_id, {
        "protocolVersion": PROTOCOL_VERSION,
        "capabilities": {"tools": {}},
        "serverInfo": SERVER_INFO,
    })


def handle_tools_list(request_id: Any) -> None:
    reply(request_id, {"tools": TOOL_DEFS})


def handle_tools_call(request_id: Any, params: dict[str, Any]) -> None:
    name = params.get("name", "")
    arguments = params.get("arguments", {}) or {}

    handler = DISPATCH.get(name)
    if handler is None:
        # The CLIENT asked for something that doesn't exist -> protocol error.
        reply_error(request_id, -32602, f"unknown tool: {name}")
        return

    try:
        text = handler(arguments)
        result: dict[str, Any] = {"content": [{"type": "text", "text": text}]}
    except Exception as exc:
        # The tool ran and failed -> a RESULT the model can read, not an error.
        result = {"content": [{"type": "text", "text": f"Error: {exc}"}], "isError": True}
    reply(request_id, result)


# ---------------------------------------------------------------------------
# The read-parse-respond loop
# ---------------------------------------------------------------------------

def main() -> None:
    log("server started, waiting on stdin")
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            message = json.loads(line)
        except json.JSONDecodeError:
            send({"jsonrpc": "2.0", "id": None,
                  "error": {"code": -32700, "message": "parse error"}})
            continue

        method = message.get("method", "")
        request_id = message.get("id")
        params = message.get("params", {}) or {}
        is_notification = "id" not in message

        if is_notification:
            # Notifications (e.g. notifications/initialized) NEVER get a reply.
            log("notification:", method)
            continue

        if method == "initialize":
            handle_initialize(request_id, params)
        elif method == "tools/list":
            handle_tools_list(request_id)
        elif method == "tools/call":
            handle_tools_call(request_id, params)
        elif method == "ping":
            reply(request_id, {})
        else:
            reply_error(request_id, -32601, "method not found")

    log("stdin closed, shutting down")


if __name__ == "__main__":
    main()
