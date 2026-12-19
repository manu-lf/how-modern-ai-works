# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
"""
mcp_server.py  (MCP)

A tiny calendar MCP server in the stateless 2026-07-28 shape, over stdio.
One JSON-RPC message per line in, one per line out. Standard library only.

There is no initialize handshake. Every request carries its protocol
version and client capabilities in params._meta, and every result carries
a resultType. Run it through mcp_client.py, or type requests by hand:

    python mcp_server.py
    {"jsonrpc":"2.0","id":1,"method":"tools/list","params":{"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28","io.modelcontextprotocol/clientCapabilities":{}}}}
"""

import json
import sys

VERSION = "2026-07-28"
SERVER_INFO = {"name": "calendar-demo", "version": "0.2.0"}
DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]

EVENTS = [
    {"day": "Friday", "time": "09:30", "title": "Design review", "with": "Product team"},
    {"day": "Friday", "time": "14:00", "title": "Client call: Northfield", "with": "Dana, Lee"},
    {"day": "Monday", "time": "10:00", "title": "Sprint planning", "with": "Engineering"},
]

TOOLS = [
    {
        "name": "list_events",
        "title": "List events",
        "description": "List calendar events for one day of the current week.",
        "inputSchema": {"type": "object", "properties": {"day": {"type": "string", "enum": DAYS}}, "required": ["day"]},
        "annotations": {"readOnlyHint": True},
    },
    {
        "name": "create_event",
        "title": "Create event",
        "description": "Add an event to the calendar. Changes the calendar.",
        "inputSchema": {
            "type": "object",
            "properties": {"day": {"type": "string", "enum": DAYS}, "time": {"type": "string"}, "title": {"type": "string"}},
            "required": ["day", "time", "title"],
        },
        "annotations": {"readOnlyHint": False},
    },
]


def ok(msg_id, result):
    body = {"resultType": "complete", **result, "_meta": {"io.modelcontextprotocol/serverInfo": SERVER_INFO}}
    return {"jsonrpc": "2.0", "id": msg_id, "result": body}


def error(msg_id, code, message, data=None):
    err = {"code": code, "message": message}
    if data is not None:
        err["data"] = data
    return {"jsonrpc": "2.0", "id": msg_id, "error": err}


def text_result(text, is_error=False, structured=None):
    out = {"content": [{"type": "text", "text": text}], "isError": is_error}
    if structured is not None:
        out["structuredContent"] = structured
    return out


def call_tool(name, args):
    """Tool failures are results with isError, so the model can read them."""
    if name == "list_events":
        if args["day"] not in DAYS:
            return text_result(f"Unknown day: {args['day']}. Use Monday to Friday.", is_error=True)
        events = [e for e in EVENTS if e["day"] == args["day"]]
        lines = [f"{e['time']} {e['title']} ({e['with']})" for e in events]
        return text_result("\n".join(lines) or "No events.", structured={"events": events})
    if name == "create_event":
        EVENTS.append({**{k: args[k] for k in ("day", "time", "title")}, "with": ""})
        return text_result(f'Created "{args["title"]}" on {args["day"]} at {args["time"]}.')
    raise KeyError(name)


def handle(msg):
    if not isinstance(msg, dict) or msg.get("jsonrpc") != "2.0" or not isinstance(msg.get("method"), str):
        return error(msg.get("id") if isinstance(msg, dict) else None, -32600, "Invalid Request")
    if "id" not in msg:
        return None  # a notification: no reply
    msg_id, method, params = msg["id"], msg["method"], msg.get("params") or {}

    # Stateless: every request must say which version it speaks.
    meta = params.get("_meta") or {}
    version = meta.get("io.modelcontextprotocol/protocolVersion")
    if version is None or "io.modelcontextprotocol/clientCapabilities" not in meta:
        return error(msg_id, -32602, "Invalid params: _meta must carry protocolVersion and clientCapabilities")
    if version != VERSION:
        return error(msg_id, -32022, "Unsupported protocol version", {"supported": [VERSION], "requested": version})

    if method == "server/discover":
        return ok(msg_id, {
            "supportedVersions": [VERSION],
            "capabilities": {"tools": {}},
            "instructions": "Calendar for the current work week. create_event changes the calendar.",
            "ttlMs": 3600000,
            "cacheScope": "public",
        })
    if method == "tools/list":
        return ok(msg_id, {"tools": TOOLS, "ttlMs": 300000, "cacheScope": "public"})
    if method == "tools/call":
        tool = next((t for t in TOOLS if t["name"] == params.get("name")), None)
        if tool is None:
            return error(msg_id, -32602, f"Unknown tool: {params.get('name')}")
        args = params.get("arguments") or {}
        missing = [k for k in tool["inputSchema"]["required"] if k not in args]
        if missing:
            return error(msg_id, -32602, "Missing argument: " + ", ".join(missing))
        return ok(msg_id, call_tool(tool["name"], args))
    return error(msg_id, -32601, f"Method not found: {method}")


def main():
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            reply = handle(json.loads(line))
        except json.JSONDecodeError:
            reply = error(None, -32700, "Parse error")
        if reply is not None:
            sys.stdout.write(json.dumps(reply) + "\n")
            sys.stdout.flush()


if __name__ == "__main__":
    main()
