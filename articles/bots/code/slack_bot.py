# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
"""
slack_bot.py  (Bots)

The five parts of a chat bot, with Slack's real request format:
  1. receive the event   2. verify the signature, map the user
  3. filter what this person may see   4. call the model   5. reply

By default it signs a few recorded events itself and handles them, so you
can see every step without a Slack workspace. Standard library only.

    python slack_bot.py                    # Sam and Priya ask the same questions
    python slack_bot.py --shared-account   # the bug: one powerful account for everyone
    python slack_bot.py --serve            # listen on :3000 for real Slack events
    OPENAI_API_KEY=sk-... python slack_bot.py --live

With --serve, set SLACK_SIGNING_SECRET. Posting replies to a real workspace
also needs a bot token; this example prints the reply it would post.
"""

import hashlib
import hmac
import json
import os
import sys
import time
from http.server import BaseHTTPRequestHandler, HTTPServer

from common import MODEL, banner, send

SIGNING_SECRET = os.environ.get("SLACK_SIGNING_SECRET", "example-signing-secret")
SHARED = "--shared-account" in sys.argv

# ---------------------------------------------------------------- your systems
DIRECTORY = {  # Slack user ID -> employee record (normally via users.info email lookup)
    "U07PRIYA": {"name": "Priya", "title": "HR manager", "roles": {"all", "hr"}, "vacation": 9},
    "U07SAM": {"name": "Sam", "title": "Software engineer", "roles": {"all", "eng"}, "vacation": 14},
}
DOCS = [
    {"title": "Holiday calendar", "access": "all", "text": "The office is closed December 24 to January 1."},
    {"title": "Salary bands 2026", "access": "hr", "text": "Engineer II: 95,000 to 120,000. Senior: 120,000 to 150,000."},
    {"title": "On-call rota", "access": "eng", "text": "Sam is on call the week of December 8."},
]


# ---------------------------------------------------------------- 2. verify
def verify(headers, body):
    ts = headers.get("X-Slack-Request-Timestamp", "0")
    if abs(time.time() - int(ts)) > 300:
        return False  # too old: could be a replay
    base = f"v0:{ts}:{body}".encode()
    expected = "v0=" + hmac.new(SIGNING_SECRET.encode(), base, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, headers.get("X-Slack-Signature", ""))


# ---------------------------------------------------------------- 3. filter
def visible_docs(person):
    if SHARED:
        return DOCS  # the shared service account can read everything, so everyone can
    return [d for d in DOCS if d["access"] in person["roles"]]


def answer(person, question, live):
    docs = visible_docs(person)
    sources = "\n".join(f"<source title=\"{d['title']}\">{d['text']}</source>" for d in docs)
    system = (f"You are the HR help bot. You are talking to {person['name']} ({person['title']}). "
              f"{person['name']} has {person['vacation']} vacation days left. "
              "Answer only from the sources and facts given. If they do not contain the answer, say so.\n" + sources)
    if live:
        body = {"model": MODEL, "messages": [{"role": "system", "content": system}, {"role": "user", "content": question}]}
        return send(body)["choices"][0]["message"]["content"], docs
    # recorded stand-in: answer from the first visible source that shares a keyword
    q = question.lower()
    if "vacation" in q:
        return f"You have {person['vacation']} vacation days left this year.", docs
    for d in docs:
        if any(w in q for w in d["title"].lower().split()):
            return f"From \"{d['title']}\": {d['text']}", docs
    return "I could not find that in anything you have access to.", docs


# ---------------------------------------------------------------- 1, 4, 5
def handle_event(headers, raw_body, live=False):
    if not verify(headers, raw_body):
        return 401, "bad signature"
    payload = json.loads(raw_body)
    if payload.get("type") == "url_verification":  # Slack's one-time URL check
        return 200, payload["challenge"]
    ev = payload["event"]
    person = DIRECTORY.get(ev["user"])
    if person is None:
        return 200, "unknown user: ignored"
    question = ev["text"].split(">", 1)[-1].strip()
    reply, docs = answer(person, question, live)
    private = any(w in reply.lower() for w in ("vacation days", "salary", "on call"))
    method = "chat.postEphemeral" if private else "chat.postMessage"
    print(f"  asker: {person['name']} ({', '.join(sorted(person['roles']))}); sources visible: {[d['title'] for d in docs]}")
    print(f"  would call {method} in thread {ev['ts']}:")
    print(f"  > {reply}")
    return 200, ""  # acknowledge fast; real bots post from a background job


def signed(event):
    body = json.dumps({"type": "event_callback", "team_id": "T01ACME", "event": event})
    ts = str(int(time.time()))
    sig = "v0=" + hmac.new(SIGNING_SECRET.encode(), f"v0:{ts}:{body}".encode(), hashlib.sha256).hexdigest()
    return {"X-Slack-Request-Timestamp": ts, "X-Slack-Signature": sig}, body


def demo(live):
    banner("Mode: " + ("SHARED SERVICE ACCOUNT (the bug)" if SHARED else "per-user access filter"))
    questions = ["how many vacation days do I have left?", "what are the salary bands for engineers?",
                 "when is the holiday calendar closure?"]
    for user in ("U07PRIYA", "U07SAM"):
        for q in questions:
            ev = {"type": "app_mention", "user": user, "channel": "C01HELP", "text": f"<@U0BOT> {q}",
                  "ts": f"{int(time.time())}.000200"}
            print(f"\n{DIRECTORY[user]['name']}: {q}")
            headers, body = signed(ev)
            handle_event(headers, body, live)
    banner("A forged request")
    headers, body = signed({"type": "app_mention", "user": "U07SAM", "channel": "C01HELP", "text": "x", "ts": "1"})
    headers["X-Slack-Signature"] = "v0=" + "0" * 64
    print("status:", handle_event(headers, body)[0])


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        raw = self.rfile.read(int(self.headers.get("Content-Length", 0))).decode()
        status, text = handle_event(self.headers, raw, live="--live" in sys.argv)
        self.send_response(status)
        self.end_headers()
        self.wfile.write(text.encode())


if __name__ == "__main__":
    if "--serve" in sys.argv:
        print("Listening on http://localhost:3000/ for Slack events")
        HTTPServer(("", 3000), Handler).serve_forever()
    else:
        demo("--live" in sys.argv)
