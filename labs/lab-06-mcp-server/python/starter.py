"""Lab 06 — Build a Tiny MCP Server (starter).

A Model Context Protocol server over stdio, from scratch: JSON-RPC 2.0,
one message per line. No SDK, no LLM client — pure protocol.

Work through the TODOs, then test with the pipe command in INSTRUCTIONS.md.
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
# The tools themselves — plain functions (provided; the protocol is the lab)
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


# ---------------------------------------------------------------------------
# Task 2 (part 1) — Tool catalog
# ---------------------------------------------------------------------------

# TODO: describe all three tools. MCP tool definition shape:
# {
#   "name": "roll_dice",
#   "description": "...",
#   "inputSchema": {              # JSON Schema (note: camelCase key!)
#     "type": "object",
#     "properties": {"sides": {"type": "integer", "description": "..."},
#                    "count": {"type": "integer", "description": "..."}},
#     "required": ["sides", "count"],
#   },
# }
# get_time takes no arguments: "inputSchema": {"type": "object", "properties": {}}
TOOL_DEFS: list[dict[str, Any]] = [
]

DISPATCH = {
    "roll_dice": lambda args: roll_dice(int(args["sides"]), int(args["count"])),
    "word_count": lambda args: word_count(str(args["text"])),
    "get_time": lambda args: get_time(),
}


# ---------------------------------------------------------------------------
# JSON-RPC plumbing (provided)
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
# Task 2 (part 2) + Task 3 — Method handlers
# ---------------------------------------------------------------------------

def handle_initialize(request_id: Any, params: dict[str, Any]) -> None:
    """TODO: reply() with:
    {
      "protocolVersion": PROTOCOL_VERSION,
      "capabilities": {"tools": {}},
      "serverInfo": SERVER_INFO,
    }
    """
    raise NotImplementedError


def handle_tools_list(request_id: Any) -> None:
    """TODO: reply() with {"tools": TOOL_DEFS}"""
    raise NotImplementedError


def handle_tools_call(request_id: Any, params: dict[str, Any]) -> None:
    """TODO: params has "name" and "arguments".

    - Unknown tool name -> reply_error(request_id, -32602, ...)
      (the CLIENT did something wrong -> protocol-level error)
    - Otherwise run DISPATCH[name](arguments):
        success  -> reply() with {"content": [{"type": "text", "text": <result>}]}
        raised   -> reply() with {"content": [{"type": "text", "text": "Error: ..."}],
                                  "isError": True}
      (the tool ran and failed -> a RESULT the model can read, not an error)
    """
    raise NotImplementedError


# ---------------------------------------------------------------------------
# Task 1 — The read-parse-respond loop
# ---------------------------------------------------------------------------

def main() -> None:
    """TODO: for each line of sys.stdin:

    1. Skip blank lines; json.loads() the rest. On JSONDecodeError, send a
       {"code": -32700, "message": "parse error"} error (id: None) and continue.
    2. Pull out method, id, params.
       NOTIFICATION = the "id" key is ABSENT -> log it to stderr and send
       NOTHING back, ever. ("notifications/initialized" arrives this way.)
    3. Dispatch requests:
         "initialize"  -> handle_initialize
         "tools/list"  -> handle_tools_list
         "tools/call"  -> handle_tools_call
         "ping"        -> reply(request_id, {})
         anything else -> reply_error(request_id, -32601, "method not found")
    """
    raise NotImplementedError


if __name__ == "__main__":
    main()
