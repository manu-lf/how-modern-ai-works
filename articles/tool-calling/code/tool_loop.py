# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
"""
tool_loop.py  (Tool Calling)

The whole tool loop in one file: send tools with the question, read the
model's tool call, validate the arguments, run the function, send the
result back, print the answer. Standard library only.

    python tool_loop.py                         # recorded responses, no key needed
    python tool_loop.py "Where are orders 4417 and 5120?"
    python tool_loop.py --fail-once             # the order system times out once
    OPENAI_API_KEY=sk-... python tool_loop.py --live "Where is order 4417?"
"""

import json
import re
import sys

from common import MODEL, banner, send

# ---------------------------------------------------------------- the real side
ORDERS = {
    "4417": {"status": "shipped", "carrier": "UPS", "eta": "Thursday"},
    "5120": {"status": "packing", "carrier": None, "eta": "Monday"},
}

TOOLS = [{
    "type": "function",
    "function": {
        "name": "get_order_status",
        "description": ("Look up the shipping status of one customer order by its order number. "
                        "Use this when the customer asks where an order is or when it will arrive."),
        "parameters": {
            "type": "object",
            "properties": {"order_id": {"type": "string", "pattern": "^[0-9]{4,8}$"}},
            "required": ["order_id"],
            "additionalProperties": False,
        },
    },
}]
SCHEMAS = {t["function"]["name"]: t["function"]["parameters"] for t in TOOLS}

FAIL_ONCE = "--fail-once" in sys.argv
_failed = False


def get_order_status(order_id):
    global _failed
    if FAIL_ONCE and not _failed:
        _failed = True
        raise TimeoutError("order service timed out")
    order = ORDERS.get(order_id)
    if not order:
        return {"error": f"order {order_id} not found"}
    return {"order_id": order_id, **order}


FUNCTIONS = {"get_order_status": get_order_status}


# ---------------------------------------------------------------- the middleware
def validate(schema, args):
    """The small subset of JSON Schema these tools use."""
    if not isinstance(args, dict):
        return ["arguments must be a JSON object"]
    errors = [f'missing required field "{k}"' for k in schema.get("required", []) if k not in args]
    for key, value in args.items():
        prop = schema["properties"].get(key)
        if prop is None:
            if schema.get("additionalProperties") is False:
                errors.append(f'unexpected field "{key}"')
            continue
        if prop.get("type") == "string" and not isinstance(value, str):
            errors.append(f'"{key}" must be a string')
        elif "pattern" in prop and not re.search(prop["pattern"], value):
            errors.append(f'"{key}" does not match {prop["pattern"]}')
    return errors


def run_tool_call(call):
    """Parse, validate, run, and always return a string for the tool message."""
    name = call["function"]["name"]
    if name not in FUNCTIONS:
        return json.dumps({"error": f"unknown tool {name}"})
    try:
        args = json.loads(call["function"]["arguments"])
    except json.JSONDecodeError:
        return json.dumps({"error": "arguments were not valid JSON"})
    errors = validate(SCHEMAS[name], args)
    if errors:
        return json.dumps({"error": "; ".join(errors)})
    try:
        return json.dumps(FUNCTIONS[name](**args))
    except TimeoutError as exc:
        return json.dumps({"error": str(exc)})  # short and honest, no stack trace


# ---------------------------------------------------------------- recorded model
def recorded_model(body):
    """Stand-in for the model: asks for one call per order number it sees, then answers."""
    msgs = body["messages"]
    question = next(m["content"] for m in msgs if m["role"] == "user")
    results = [json.loads(m["content"]) for m in msgs if m["role"] == "tool"]
    ids = re.findall(r"\b\d{4,8}\b", question)
    if not results or any("timed out" in r.get("error", "") for r in results[-len(ids):]):
        round_no = sum(1 for m in msgs if m["role"] == "assistant")
        calls = [{"id": f"call_{round_no}{i}", "type": "function",
                  "function": {"name": "get_order_status", "arguments": json.dumps({"order_id": o})}}
                 for i, o in enumerate(ids)]
        return {"choices": [{"message": {"role": "assistant", "content": None, "tool_calls": calls},
                             "finish_reason": "tool_calls"}]}
    parts = []
    for r in results[-len(ids):]:
        if "error" in r:
            parts.append(f"I could not look that order up ({r['error']}).")
        elif r["status"] == "shipped":
            parts.append(f"Order {r['order_id']} has shipped with {r['carrier']} and should arrive {r['eta']}.")
        else:
            parts.append(f"Order {r['order_id']} is still being packed and should ship by {r['eta']}.")
    return {"choices": [{"message": {"role": "assistant", "content": " ".join(parts)}, "finish_reason": "stop"}]}


# ---------------------------------------------------------------- the loop
def main():
    live = "--live" in sys.argv
    words = [a for a in sys.argv[1:] if not a.startswith("--")]
    question = words[0] if words else "Where is order 4417?"
    model = send if live else recorded_model

    messages = [
        {"role": "system", "content": "You are the support assistant for an online store. Use tools for order facts."},
        {"role": "user", "content": question},
    ]
    max_rounds = 4
    for round_no in range(1, max_rounds + 1):
        body = {"model": MODEL, "messages": messages, "tools": TOOLS, "tool_choice": "auto"}
        banner(f"Request {round_no}: {len(messages)} messages, {len(TOOLS)} tool(s)")
        reply = model(body)["choices"][0]
        msg = reply["message"]
        print("finish_reason:", reply["finish_reason"])
        if reply["finish_reason"] != "tool_calls":
            banner("Answer")
            print(msg["content"])
            return
        messages.append(msg)  # the assistant's tool call goes back in unchanged
        for call in msg["tool_calls"]:
            print(f'  tool call {call["id"]}: {call["function"]["name"]}({call["function"]["arguments"]})')
            result = run_tool_call(call)
            print(f"  result: {result}")
            messages.append({"role": "tool", "tool_call_id": call["id"], "content": result})
    print(f"Stopped after {max_rounds} rounds. A real system would log this and hand off to a person.")


if __name__ == "__main__":
    main()
