# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
"""
calendar_agent.py  (A2A)

A remote agent in the A2A 1.0 shape (JSON-RPC binding), standard library only.
It serves its agent card, accepts SendMessage, asks one question back
(INPUT_REQUIRED), then completes the task with a booking artifact.
GetTask and CancelTask work too. Streaming is left out to keep it short.

    python calendar_agent.py            # serves on http://localhost:8009
Then, in another terminal:
    python travel_agent.py --remote http://localhost:8009

A real agent would use a model to read the request. This one uses a few
string checks so it runs without a key.
"""

import json
import re
import uuid
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, HTTPServer

PORT = 8009
TOKEN = "demo-token"  # stands in for an OAuth access token

CARD = {
    "name": "Calendar Agent",
    "description": "Finds meeting times across company calendars and books rooms.",
    "supportedInterfaces": [{"url": f"http://localhost:{PORT}/a2a", "protocolBinding": "JSONRPC", "protocolVersion": "1.0"}],
    "provider": {"organization": "Example Corp IT", "url": "https://it.example.com"},
    "version": "1.4.0",
    "capabilities": {"streaming": False, "pushNotifications": False},
    "securitySchemes": {"bearer": {"httpAuthSecurityScheme": {"scheme": "bearer"}}},
    "securityRequirements": [{"schemes": {"bearer": {"list": []}}}],
    "defaultInputModes": ["text/plain"],
    "defaultOutputModes": ["text/plain", "application/json"],
    "skills": [{"id": "find-time", "name": "Find a meeting time",
                "description": "Find a slot when all attendees are free and book a room.",
                "tags": ["calendar", "scheduling"], "examples": ["Find an hour next week for Dana and Lee"]}],
}

TASKS = {}  # task id -> task. Tasks are the state; the protocol itself carries ids.


def now():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def agent_message(task, text):
    return {"messageId": str(uuid.uuid4()), "contextId": task["contextId"], "taskId": task["id"],
            "role": "ROLE_AGENT", "parts": [{"text": text}]}


def set_state(task, state, text=None):
    task["status"] = {"state": "TASK_STATE_" + state, "timestamp": now()}
    if text:
        task["status"]["message"] = agent_message(task, text)


def on_message(msg):
    text = " ".join(p.get("text", "") for p in msg.get("parts", []))
    task = TASKS.get(msg.get("taskId"))
    if task is None:  # a new task
        task = {"id": "task-" + uuid.uuid4().hex[:4], "contextId": msg.get("contextId") or "ctx-" + uuid.uuid4().hex[:4],
                "artifacts": [], "history": []}
        TASKS[task["id"]] = task
        people = [p.rstrip(".") for p in re.findall(r"[\w.]+@[\w.]+", text)]
        task["people"] = people
        if not people:
            set_state(task, "REJECTED", "I need the attendees' email addresses.")
        else:
            set_state(task, "INPUT_REQUIRED", "Two options: Tuesday 9:00 or Thursday 15:00. Morning or afternoon?")
    elif task["status"]["state"] == "TASK_STATE_INPUT_REQUIRED":
        slot = "Tuesday 9:00 to 10:00" if "morning" in text.lower() else "Thursday 15:00 to 16:00"
        task["artifacts"].append({"artifactId": "a-1", "name": "booking", "description": "The booked meeting",
                                  "parts": [{"data": {"slot": slot, "room": "Everest 3", "attendees": task["people"],
                                                      "invite_sent": True}, "mediaType": "application/json"}]})
        set_state(task, "COMPLETED", f"Booked {slot} in Everest 3.")
    task["history"].append(msg)
    return {k: v for k, v in task.items() if k != "people"}


def handle_rpc(req):
    rid, method, params = req.get("id"), req.get("method"), req.get("params") or {}
    if method == "SendMessage":
        return {"jsonrpc": "2.0", "id": rid, "result": {"task": on_message(params["message"])}}
    if method in ("GetTask", "CancelTask"):
        task = TASKS.get(params.get("id"))
        if task is None:
            return {"jsonrpc": "2.0", "id": rid, "error": {"code": -32001, "message": "Task not found"}}
        if method == "CancelTask":
            set_state(task, "CANCELED")
        return {"jsonrpc": "2.0", "id": rid, "result": {k: v for k, v in task.items() if k != "people"}}
    return {"jsonrpc": "2.0", "id": rid, "error": {"code": -32601, "message": f"Method not found: {method}"}}


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def reply(self, status, body):
        data = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path == "/.well-known/agent-card.json":
            return self.reply(200, CARD)
        self.reply(404, {"error": "not found"})

    def do_POST(self):
        if self.headers.get("Authorization") != f"Bearer {TOKEN}":
            return self.reply(401, {"error": "missing or wrong token"})
        if self.headers.get("A2A-Version") != "1.0":
            return self.reply(400, {"error": "this agent speaks A2A 1.0"})
        req = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))))
        self.reply(200, handle_rpc(req))


def serve(port=PORT):
    server = HTTPServer(("127.0.0.1", port), Handler)
    return server


if __name__ == "__main__":
    print(f"Calendar Agent on http://localhost:{PORT}  (card at /.well-known/agent-card.json)")
    serve().serve_forever()
