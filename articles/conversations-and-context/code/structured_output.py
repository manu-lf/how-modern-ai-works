# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
"""
structured_output.py  (Conversations and Context)

Asks for action items with a JSON Schema (structured output), then validates
the answer the way application code should: shape first, then the values.

  python structured_output.py            # example response, no key needed
  OPENAI_API_KEY=sk-... python structured_output.py --live
"""

import datetime
import json
import sys

from common import MODEL, banner, send

NOTES = ("Priya will send the revised budget to the client by December 5. Sam owns the API access "
         "question and will check with their IT team. Jordan drafts the test plan before the next "
         "review on December 12.")

SCHEMA = {
    "type": "object",
    "properties": {
        "items": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "owner": {"type": "string"},
                    "task": {"type": "string"},
                    "due_date": {"type": ["string", "null"], "description": "YYYY-MM-DD or null"},
                },
                "required": ["owner", "task", "due_date"],
                "additionalProperties": False,
            },
        }
    },
    "required": ["items"],
    "additionalProperties": False,
}

EXAMPLE_ANSWER = json.dumps({"items": [
    {"owner": "Priya", "task": "Send the revised budget to the client", "due_date": "2026-12-05"},
    {"owner": "Sam", "task": "Check API access with the client's IT team", "due_date": None},
    {"owner": "Jordan", "task": "Draft the test plan", "due_date": "2026-12-12"},
]})


def validate(text):
    """Return a list of problems. An empty list means the answer is safe to use."""
    try:
        data = json.loads(text)
    except json.JSONDecodeError as e:
        return [f"not JSON: {e}"]
    problems = []
    for i, item in enumerate(data.get("items", []), start=1):
        if set(item) != {"owner", "task", "due_date"}:
            problems.append(f"item {i} has fields {sorted(item)}")
            continue
        # The schema can only say "string". Whether it is a real date is the application's job.
        if item["due_date"] is not None:
            try:
                datetime.date.fromisoformat(item["due_date"])
            except ValueError:
                problems.append(f"item {i}: {item['due_date']!r} is not a date")
    return problems


def main():
    body = {
        "model": MODEL,
        "messages": [
            {"role": "system", "content": "Extract action items from the meeting notes. Dates are in 2026."},
            {"role": "user", "content": f"Notes: {NOTES}"},
        ],
        "response_format": {"type": "json_schema",
                            "json_schema": {"name": "action_items", "strict": True, "schema": SCHEMA}},
    }
    banner("The request")
    print(json.dumps(body, indent=2))

    if "--live" in sys.argv:
        resp = send(body)
        choice = resp["choices"][0]
        if choice["finish_reason"] == "length":
            raise SystemExit("The answer was cut off, so the JSON is incomplete.")
        text = choice["message"]["content"]
    else:
        text = EXAMPLE_ANSWER

    banner("The answer")
    print(text)

    banner("Checks")
    problems = validate(text)
    print("\n".join(problems) if problems else "All checks passed. Safe to create tickets.")


if __name__ == "__main__":
    main()
