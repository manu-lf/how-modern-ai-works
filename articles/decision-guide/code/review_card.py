# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
"""
review_card.py  (The Decision Guide)

Turns answers to the leader questions into a one-page review card in Markdown
for any AI system, and flags missing or weak answers. No model calls; the
checks are simple rules you can read and change.
Standard library only.

    python review_card.py                          # the claims workflow example
    python review_card.py my_system.json           # your own answers
    python review_card.py --template > my_system.json
    python review_card.py claims_workflow.json --out card.md
"""

import json
import re
import sys
from pathlib import Path

QUESTIONS = [  # (key, question, core?, what a good answer names)
    ("touch", "What can it touch?", True, "data, systems and actions, and whether it can change things"),
    ("checks", "Who checks it?", True, "which actions need a person, and which rules live in code"),
    ("works", "How do you know it works?", True, "eval set size, critical cases and the latest score"),
    ("model_change", "What happens when the model changes?", True, "pinned version, release gate and tested rollback"),
    ("trace", "Can you show me a trace?", True, "a real request, end to end, including tool calls"),
    ("owner", "Who owns it?", True, "one person, by name"),
    ("worst_action", "What is the worst single action it could take, and what stops it?", False, "the action and the control"),
    ("identity", "Whose identity does it use when it calls other systems?", False, "the user's identity or a narrowly scoped account"),
    ("cost", "What does it cost per task, on average and in the worst case?", False, "two numbers"),
]

PLACEHOLDERS = re.compile(r"^\s*(tbd|todo|n/?a|unknown|none|-|\?)\s*\.?\s*$", re.I)
VAGUE = re.compile(r"\b(should|probably|we trust|the model (handles|knows|decides)|usually|hopefully|best effort)\b", re.I)
RULES = {  # extra checks for specific questions: (pattern that must appear, message if missing)
    "works": (re.compile(r"\d"), "no numbers: how many cases, and what score?"),
    "cost": (re.compile(r"\d"), "no numbers: give an average and a worst case"),
    "owner": (re.compile(r"\b[A-Z][a-z]+ [A-Z][a-z]+"), "no named person: a team is not an owner"),
    "model_change": (re.compile(r"pin|version", re.I), "does not say whether the model version is pinned"),
    "checks": (re.compile(r"\bcode\b|\bperson\b|\breview|approv|adjuster|human", re.I), "does not say what a person or code checks"),
}
LONG_WORDS = 80  # "A long answer to any of them is a finding."


def review(answers):
    """Return a list of (key, question, answer, status, notes)."""
    rows = []
    for key, question, core, good in QUESTIONS:
        answer = (answers.get(key) or "").strip()
        notes = []
        if not answer or PLACEHOLDERS.match(answer):
            status = "MISSING"
            notes.append(f"a good answer names {good}")
        else:
            m = VAGUE.search(answer)
            if m:
                notes.append(f'vague: "{m.group(0)}"')
            if "in the prompt" in answer.lower() and "not in the prompt" not in answer.lower():
                notes.append("a rule in the prompt is a suggestion; enforce it in code")
            if key in RULES and not RULES[key][0].search(answer):
                notes.append(RULES[key][1])
            if len(answer.split()) > LONG_WORDS:
                notes.append(f"long answer ({len(answer.split())} words); ask for the short version")
            status = "WEAK" if notes else "OK"
        rows.append((key, question, answer, status, notes, core))
    return rows


def card(data, rows):
    a = data.get("answers", {})
    ok = sum(1 for r in rows if r[3] == "OK")
    core_gaps = [r for r in rows if r[5] and r[3] != "OK"]
    lines = [f"# AI system review: {data.get('system', 'Unnamed system')}", ""]
    lines += [f"* **Owner team** - {data.get('owner_team', 'not given')}",
              f"* **Pattern** - {data.get('pattern', 'not given')}",
              f"* **Reviewed** - {data.get('reviewed', 'not given')}",
              f"* **Result** - {ok} of {len(rows)} answers OK, {len(core_gaps)} {'gap' if len(core_gaps) == 1 else 'gaps'} in the six core questions", ""]
    for section, core in (("Core questions", True), ("For systems that act on their own or face customers", False)):
        lines += [f"## {section}", ""]
        for key, question, answer, status, notes, c in rows:
            if c != core:
                continue
            lines += [f"**{question}** `{status}`", "", f"> {answer or '(no answer)'}", ""]
            for n in notes:
                lines.append(f"* {n}")
            if notes:
                lines.append("")
    lines += ["## Follow-ups", ""]
    follow = [r for r in rows if r[3] != "OK"]
    if not follow:
        lines.append("None. Review again after the next model or prompt change.")
    for key, question, answer, status, notes, c in follow:
        lines.append(f"* **{question}** - {status.lower()}: {'; '.join(notes)}")
    return "\n".join(lines) + "\n"


def main(argv):
    if "--template" in argv:
        print(json.dumps({"system": "", "owner_team": "", "reviewed": "", "pattern": "",
                          "answers": {k: "" for k, *_ in QUESTIONS}}, indent=2))
        return 0
    out = None
    if "--out" in argv:
        i = argv.index("--out")
        out = argv[i + 1]
        argv = argv[:i] + argv[i + 2:]
    files = [x for x in argv if not x.startswith("--")]
    path = Path(files[0]) if files else Path(__file__).with_name("claims_workflow.json")
    data = json.loads(path.read_text(encoding="utf-8"))
    rows = review(data.get("answers", {}))
    text = card(data, rows)
    if out:
        Path(out).write_text(text, encoding="utf-8")
        print(f"Wrote {out}")
    else:
        print(text)
    core_gaps = sum(1 for r in rows if r[5] and r[3] == "MISSING")
    return 1 if core_gaps else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
