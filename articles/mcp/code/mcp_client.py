# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
"""
mcp_client.py  (MCP)

Starts mcp_server.py as a subprocess and talks to it over stdio, printing
every message. With --live, a model decides which tool to call, and the
client forwards the call to the server: the whole chain from the article.

    python mcp_client.py                  # discover, list, call, plus two errors
    OPENAI_API_KEY=sk-... python mcp_client.py --live "What is on my calendar on Friday?"
"""

import json
import os
import subprocess
import sys

from common import MODEL, banner, send

VERSION = "2026-07-28"
SERVER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "mcp_server.py")


class StdioClient:
    def __init__(self, command):
        self.proc = subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
        self.next_id = 0

    def request(self, method, params=None, version=VERSION, show=True):
        self.next_id += 1
        params = dict(params or {})
        params["_meta"] = {
            "io.modelcontextprotocol/protocolVersion": version,
            "io.modelcontextprotocol/clientInfo": {"name": "article6-client", "version": "1.0"},
            "io.modelcontextprotocol/clientCapabilities": {},
        }
        msg = {"jsonrpc": "2.0", "id": self.next_id, "method": method, "params": params}
        self.proc.stdin.write(json.dumps(msg) + "\n")
        self.proc.stdin.flush()
        reply = json.loads(self.proc.stdout.readline())
        if show:
            print("->", json.dumps({k: v for k, v in msg.items()}, indent=None)[:200])
            print("<-", json.dumps(reply, indent=2)[:900], "\n")
        return reply

    def close(self):
        self.proc.stdin.close()
        self.proc.wait(timeout=5)


def demo(client):
    banner("server/discover")
    client.request("server/discover")
    banner("tools/list")
    client.request("tools/list")
    banner("tools/call list_events Friday")
    client.request("tools/call", {"name": "list_events", "arguments": {"day": "Friday"}})
    banner("A tool error (isError: true, still a result)")
    client.request("tools/call", {"name": "list_events", "arguments": {"day": "Sunday"}})
    banner("A protocol error (old version)")
    client.request("tools/list", version="2025-06-18")


def live(client, question):
    tools = client.request("tools/list", show=False)["result"]["tools"]
    # The host turns MCP tools into ordinary tool definitions. The model never sees MCP.
    defs = [{"type": "function", "function": {"name": "calendar__" + t["name"], "description": t["description"],
                                              "parameters": t["inputSchema"]}} for t in tools]
    messages = [{"role": "user", "content": question}]
    for _ in range(4):
        reply = send({"model": MODEL, "messages": messages, "tools": defs})["choices"][0]
        msg = reply["message"]
        if reply["finish_reason"] != "tool_calls":
            banner("Answer")
            print(msg["content"])
            return
        messages.append(msg)
        for call in msg["tool_calls"]:
            name = call["function"]["name"].split("__", 1)[1]
            args = json.loads(call["function"]["arguments"])
            print(f"model asked for {name}{args}; forwarding as tools/call")
            res = client.request("tools/call", {"name": name, "arguments": args}, show=False)
            text = res["result"]["content"][0]["text"] if "result" in res else json.dumps(res["error"])
            messages.append({"role": "tool", "tool_call_id": call["id"], "content": text})


def main():
    client = StdioClient([sys.executable, SERVER])
    try:
        if "--live" in sys.argv:
            words = [a for a in sys.argv[1:] if not a.startswith("--")]
            live(client, words[0] if words else "What is on my calendar on Friday?")
        else:
            demo(client)
    finally:
        client.close()


if __name__ == "__main__":
    main()
