# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
"""
traced_agent.py  (Governance and Observability)

A short agent run that emits OpenTelemetry-style spans, using the generative
AI semantic conventions for names and attributes. Content recording is off by
default. When it is on, prompt and response go on a separate event, and a
redaction filter runs first. Spans are written as JSON lines and printed as a
waterfall. Standard library only, no SDK, so every field is visible.

    python traced_agent.py                       # spans only, no content
    python traced_agent.py --record-content      # adds the opt-in content event, redacted
    python traced_agent.py --record-content --no-redact
    python traced_agent.py --fail-once           # the SMS tool times out once
"""

import json
import os
import random
import re
import secrets
import sys
import time
from contextlib import contextmanager

MODEL = "gpt-4o-2024-08-06"
RECORD = "--record-content" in sys.argv
REDACT = "--no-redact" not in sys.argv
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "spans.jsonl")
PII = re.compile(r"\bMaria Lopez\b|\d{3}-\d{4}|[\w.]+@[\w.]+")  # use a real PII detector in production


class Tracer:
    def __init__(self):
        self.trace_id = secrets.token_hex(16)
        self.stack, self.spans, self.events = [], [], []
        self.t0 = time.time()

    @contextmanager
    def span(self, name, kind="INTERNAL", **attrs):
        sid = secrets.token_hex(8)
        rec = {"trace_id": self.trace_id, "span_id": sid, "parent_span_id": self.stack[-1] if self.stack else None,
               "name": name, "kind": kind, "start": time.time() - self.t0, "attributes": dict(attrs), "status": "OK"}
        self.stack.append(sid)
        try:
            yield rec
        except Exception as exc:
            rec["status"] = "ERROR"
            rec["attributes"]["error.type"] = type(exc).__name__
            raise
        finally:
            self.stack.pop()
            rec["end"] = time.time() - self.t0
            self.spans.append(rec)

    def content_event(self, span, inputs, outputs):
        if not RECORD:
            return
        clean = (lambda m: json.loads(PII.sub("[REDACTED]", json.dumps(m)))) if REDACT else (lambda m: m)
        self.events.append({"name": "gen_ai.client.inference.operation.details", "trace_id": self.trace_id,
                            "span_id": span["span_id"], "attributes": {"gen_ai.input.messages": clean(inputs),
                                                                       "gen_ai.output.messages": clean(outputs)}})

    def traceparent(self):
        return f"00-{self.trace_id}-{self.stack[-1]}-01"


# ---------------------------------------------------------------- a short recorded run
STEPS = [("lookup_policy", {"policy": "RENT-0912"}, 0.15), ("ask_claimant", {"question": "Date and store?"}, 0.3),
         ("route_claim", {"queue": "liability"}, 0.05)]
_failed = False


def model_call(tr, messages, in_tok, out_tok, finish, reply):
    with tr.span(f"chat {MODEL}", "CLIENT", **{
            "gen_ai.operation.name": "chat", "gen_ai.provider.name": "openai", "gen_ai.request.model": MODEL}) as s:
        time.sleep(random.uniform(0.2, 0.4))
        s["attributes"].update({"gen_ai.response.model": MODEL, "gen_ai.usage.input_tokens": in_tok,
                                "gen_ai.usage.output_tokens": out_tok, "gen_ai.response.finish_reasons": [finish]})
        tr.content_event(s, messages, [{"role": "assistant", "parts": [{"type": "text", "content": reply}], "finish_reason": finish}])


def tool_call(tr, name, args, secs):
    global _failed
    with tr.span(f"execute_tool {name}", "INTERNAL", **{"gen_ai.operation.name": "execute_tool", "gen_ai.tool.name": name,
                                                       "gen_ai.tool.call.id": "call_" + secrets.token_hex(3)}) as s:
        if name == "lookup_policy":  # an MCP hop: trace context travels in params._meta
            with tr.span("tools/call lookup_policy", "CLIENT", **{"mcp.method.name": "tools/call", "mcp.protocol.version": "2026-07-28",
                                                                 "gen_ai.tool.name": name, "server.address": "policy-mcp.internal"}):
                request_meta = {"traceparent": tr.traceparent()}
                time.sleep(secs)
                s["attributes"]["note"] = f"sent _meta {request_meta}"
        else:
            time.sleep(secs)
        if name == "ask_claimant" and "--fail-once" in sys.argv and not _failed:
            _failed = True
            raise TimeoutError("SMS gateway did not answer")
        if name == "route_claim":
            s["attributes"].update({"policy.decision": "allow", "policy.rule": "adjuster may route own queue"})


def run():
    tr = Tracer()
    messages = [{"role": "user", "parts": [{"type": "text", "content": "Claimant Maria Lopez (555-0142, maria.lopez@example.org) slipped at Harbor Lane Market and cracked her phone."}]}]
    with tr.span("invoke_agent claims-agent", "INTERNAL", **{"gen_ai.operation.name": "invoke_agent", "gen_ai.agent.name": "claims-agent",
                                                            "gen_ai.agent.id": "claims-agent@3.2.0"}):
        tokens = 1320
        for name, args, secs in STEPS:
            model_call(tr, messages, tokens, 70, "tool_calls", f"I will call {name} for Maria Lopez.")
            for attempt in (1, 2):
                try:
                    tool_call(tr, name, args, secs)
                    break
                except TimeoutError:
                    model_call(tr, messages, tokens + 200, 40, "tool_calls", "The SMS timed out. Retrying.")
            tokens += 400
        model_call(tr, messages, tokens, 120, "stop", "Routed to liability.")
    return tr


def waterfall(tr):
    total = max(s["end"] for s in tr.spans)
    depth = {}
    for s in sorted(tr.spans, key=lambda s: s["start"]):
        depth[s["span_id"]] = depth.get(s["parent_span_id"], -1) + 1
    print(f"trace {tr.trace_id}\n")
    for s in sorted(tr.spans, key=lambda s: s["start"]):
        a = int(s["start"] / total * 40)
        b = max(1, int((s["end"] - s["start"]) / total * 40))
        bar = " " * a + ("x" if s["status"] == "ERROR" else "#") * b
        print(f"{'  ' * depth[s['span_id']] + s['name']:<44} |{bar:<41}| {int((s['end'] - s['start']) * 1000):>5} ms {s['status']}")
    model = [s for s in tr.spans if s["attributes"].get("gen_ai.operation.name") == "chat"]
    print(f"\n{len(model)} model calls, {sum(s['attributes']['gen_ai.usage.input_tokens'] for s in model):,} input tokens, "
          f"{sum(s['status'] == 'ERROR' for s in tr.spans)} failed span(s), {len(tr.events)} content event(s)")


def main():
    tr = run()
    with open(OUT, "w") as f:
        for rec in tr.spans + tr.events:
            f.write(json.dumps(rec) + "\n")
    waterfall(tr)
    if tr.events:
        print("\nFirst content event:\n" + json.dumps(tr.events[0], indent=2)[:700])
    print(f"\nWrote {len(tr.spans)} spans and {len(tr.events)} events to {os.path.basename(OUT)}")


if __name__ == "__main__":
    main()
