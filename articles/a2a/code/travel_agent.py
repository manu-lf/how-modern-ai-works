# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
"""
travel_agent.py  (A2A)

The calling agent. It fetches the calendar agent's card, checks it, sends a
task with SendMessage, answers the INPUT_REQUIRED question on the same task,
and prints the artifact. Standard library only.

    python travel_agent.py                     # starts the calendar agent itself
    python travel_agent.py --remote http://localhost:8009
    python travel_agent.py --afternoon
"""

import json
import sys
import threading
import urllib.request
import uuid

from calendar_agent import TOKEN, serve

ALLOWED_HOSTS = ("localhost", "127.0.0.1", ".example.com")  # your registry of approved agents


def banner(title):
    print("\n" + "=" * 70 + "\n" + title + "\n" + "=" * 70)


def get_json(url):
    with urllib.request.urlopen(url, timeout=10) as r:
        return json.loads(r.read())


def check_card(card):
    iface = card["supportedInterfaces"][0]
    host = iface["url"].split("/")[2].split(":")[0]
    checks = {
        "speaks A2A 1.0": iface.get("protocolVersion") == "1.0",
        "host is approved": host in ALLOWED_HOSTS or host.endswith(ALLOWED_HOSTS[-1]),
        "requires authentication": bool(card.get("securityRequirements")),
        "names who runs it": bool(card.get("provider", {}).get("organization")),
        "has a scheduling skill": any("scheduling" in s.get("tags", []) for s in card.get("skills", [])),
    }
    for name, ok in checks.items():
        print(f"  [{'ok' if ok else 'FAIL'}] {name}")
    return all(checks.values()), iface["url"]


class A2AClient:
    def __init__(self, url):
        self.url, self.next_id = url, 0

    def call(self, method, params):
        self.next_id += 1
        body = {"jsonrpc": "2.0", "id": str(self.next_id), "method": method, "params": params}
        print("->", json.dumps(body)[:220])
        req = urllib.request.Request(self.url, data=json.dumps(body).encode(), method="POST", headers={
            "Content-Type": "application/json", "A2A-Version": "1.0", "Authorization": f"Bearer {TOKEN}"})
        with urllib.request.urlopen(req, timeout=30) as r:
            reply = json.loads(r.read())
        print("<-", json.dumps(reply, indent=2)[:1200])
        return reply["result"]

    def send(self, text, task=None):
        msg = {"messageId": str(uuid.uuid4()), "role": "ROLE_USER", "parts": [{"text": text}]}
        if task:
            msg["taskId"], msg["contextId"] = task["id"], task["contextId"]
        return self.call("SendMessage", {"message": msg})["task"]


def main():
    base = None
    if "--remote" in sys.argv:
        base = sys.argv[sys.argv.index("--remote") + 1].rstrip("/")
    else:
        server = serve()
        threading.Thread(target=server.serve_forever, daemon=True).start()
        base = "http://localhost:%d" % server.server_port

    banner("1. Fetch and check the agent card")
    card = get_json(base + "/.well-known/agent-card.json")
    print(f"  {card['name']} {card['version']} by {card['provider']['organization']}")
    ok, url = check_card(card)
    if not ok:
        raise SystemExit("Card failed the checks. Not delegating.")
    client = A2AClient(url)

    banner("2. Send the task")
    task = client.send("Find a 60 minute slot next week for dana@example.com, lee@example.com and pat@example.com.")
    state = task["status"]["state"]

    if state == "TASK_STATE_INPUT_REQUIRED":
        question = task["status"]["message"]["parts"][0]["text"]
        banner(f"3. The calendar agent asks: {question}")
        answer = "Afternoon, please." if "--afternoon" in sys.argv else "Morning, please."
        task = client.send(answer, task)

    banner(f"4. Final state: {task['status']['state']}")
    for art in task.get("artifacts", []):
        for part in art["parts"]:
            print(f"  artifact {art['name']}: {json.dumps(part.get('data') or part.get('text'))}")


if __name__ == "__main__":
    main()
