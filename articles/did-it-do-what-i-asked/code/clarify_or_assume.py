# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
"""
clarify_or_assume.py  (Did It Do What I Asked?)

The rule from the article, in code: ask when a wrong guess is expensive or
hard to undo; otherwise assume, and say so. A model finds what the request
leaves out (scope, format, audience, constraints) and rates the cost of a
wrong guess. Code applies the rule. Standard library only.

    python clarify_or_assume.py                      # five recorded requests
    OPENAI_API_KEY=sk-... python clarify_or_assume.py --live "Clean up the old files"
"""

import json
import sys

from common import MODEL, banner, send

SCHEMA = {
    "type": "object", "additionalProperties": False,
    "required": ["missing", "wrong_guess_cost", "reversible", "best_guess", "question"],
    "properties": {
        "missing": {"type": "array", "items": {"type": "string", "enum": ["scope", "format", "audience", "constraints"]}},
        "wrong_guess_cost": {"type": "string", "enum": ["low", "medium", "high"]},
        "reversible": {"type": "boolean"},
        "best_guess": {"type": "string"},
        "question": {"type": "string"},
    },
}

RECORDED = {
    "Summarize this report": {"missing": ["scope", "format", "audience"], "wrong_guess_cost": "low", "reversible": True,
                              "best_guess": "the Q3 board report, three bullets on risks", "question": "Which report, and who is it for?"},
    "Email the client about the delay": {"missing": ["audience", "constraints"], "wrong_guess_cost": "high", "reversible": False,
                                         "best_guess": "a short apology to Northfield with the new date", "question": "Which client, and may I promise a new date?"},
    "Clean up the old files": {"missing": ["scope", "constraints"], "wrong_guess_cost": "high", "reversible": False,
                               "best_guess": "delete files older than a year in Downloads", "question": "Which folder, how old, and may I delete or only archive?"},
    "Make the chart nicer": {"missing": ["format"], "wrong_guess_cost": "low", "reversible": True,
                             "best_guess": "brand colors, labeled axes, no gridlines", "question": "Nicer for a slide or for a report?"},
    "Book a room for the offsite": {"missing": ["scope", "constraints"], "wrong_guess_cost": "medium", "reversible": False,
                                    "best_guess": "a 20-person room next Thursday", "question": "Which date, and how many people?"},
}


def analyze(request, live):
    if not live:
        return RECORDED[request]
    body = {"model": MODEL, "messages": [
        {"role": "system", "content": "Analyze the request. List what it leaves out, rate the cost of a wrong guess, say whether acting on a wrong guess could be undone, give your best guess, and the one short question that would settle it."},
        {"role": "user", "content": request}],
        "response_format": {"type": "json_schema", "json_schema": {"name": "ambiguity", "strict": True, "schema": SCHEMA}}}
    return json.loads(send(body)["choices"][0]["message"]["content"])


def decide(a):
    """The rule lives in code, so it is the same every time and easy to change."""
    if not a["missing"]:
        return "proceed", None
    if a["wrong_guess_cost"] == "high" or not a["reversible"]:
        return "ask", a["question"]
    return "assume", f"I assumed {a['best_guess']}. Say if you meant something else."


def main():
    live = "--live" in sys.argv
    words = [w for w in sys.argv[1:] if not w.startswith("--")]
    requests = words or list(RECORDED)
    for req in requests:
        a = analyze(req, live)
        action, text = decide(a)
        banner(f'"{req}"')
        print(f"  missing: {', '.join(a['missing']) or 'nothing'};  wrong guess costs {a['wrong_guess_cost']};  reversible: {a['reversible']}")
        print(f"  -> {action.upper()}: {text or 'the request is clear'}")


if __name__ == "__main__":
    main()
