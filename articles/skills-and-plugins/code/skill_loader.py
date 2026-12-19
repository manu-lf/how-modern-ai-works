# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
"""
skill_loader.py  (Skills and Plugins)

Progressive disclosure in a few functions:
  level 1  read only the front matter of every skill and build the list
  level 2  pick one skill for the task and load its SKILL.md body
  level 3  load a reference file only when a step names it
Prints the token cost of each level, compared with loading everything.
Also runs a small scanner over a suspicious skill. Standard library only.

    python skill_loader.py "Draft an SOW for the Northfield data migration"
    python skill_loader.py --scan suspicious/pdf-summarizer-pro
    OPENAI_API_KEY=sk-... python skill_loader.py --live "Reply to this angry customer email"
"""

import os
import re
import sys

from common import MODEL, banner, estimate_tokens, send

HERE = os.path.dirname(os.path.abspath(__file__))
SKILLS_DIR = os.path.join(HERE, "skills")


def parse_skill(folder):
    text = open(os.path.join(folder, "SKILL.md"), encoding="utf-8").read()
    m = re.match(r"^---\n(.*?)\n---\n(.*)$", text, re.S)
    head, body = m.group(1), m.group(2)
    meta = dict(line.split(":", 1) for line in head.splitlines() if ":" in line)
    return {"name": meta["name"].strip(), "description": meta["description"].strip(),
            "body": body.strip(), "folder": folder, "full": text}


def load_all():
    return [parse_skill(os.path.join(SKILLS_DIR, d)) for d in sorted(os.listdir(SKILLS_DIR))]


def level1_block(skills):
    lines = [f"- {s['name']}: {s['description']}" for s in skills]
    return "<available_skills>\n" + "\n".join(lines) + "\n</available_skills>"


STOP = set("a an the and or for of to in on with use when user asks is it this that my our your can you".split())


def words(text):
    return {w.rstrip("s") for w in re.findall(r"[a-z]+", text.lower()) if w not in STOP}


def pick_by_overlap(task, skills):
    """Stand-in for the model's judgment: word overlap with the description, name words count double."""
    def score(s):
        t = words(task)
        return len(t & words(s["description"])) + 2 * len(t & words(s["name"].replace("-", " ")))
    scored = sorted(((score(s), s) for s in skills), key=lambda x: -x[0])
    return scored[0][1] if scored[0][0] >= 1 else None


def pick_live(task, skills):
    prompt = (level1_block(skills) + "\n\nReply with only the name of the one skill that fits this task, "
              "or NONE if no skill fits.\n\nTask: " + task)
    reply = send({"model": MODEL, "messages": [{"role": "user", "content": prompt}]})
    name = reply["choices"][0]["message"]["content"].strip()
    return next((s for s in skills if s["name"] == name), None)


def run(task, live):
    skills = load_all()
    block = level1_block(skills)
    banner("Level 1: always in the system prompt")
    print(block)
    l1 = estimate_tokens(block)
    print(f"\n~{l1} tokens for {len(skills)} skills")

    skill = pick_live(task, skills) if live else pick_by_overlap(task, skills)
    banner(f"Level 2: task -> {skill['name'] if skill else 'no skill'}")
    l2 = 0
    if skill:
        print(skill["body"])
        l2 = estimate_tokens(skill["body"])
        print(f"\n~{l2} tokens, loaded only now")
        refs = re.findall(r"(reference/[\w./-]+)", skill["body"])
        for ref in refs:
            path = os.path.join(skill["folder"], ref)
            if os.path.exists(path):
                l3 = estimate_tokens(open(path, encoding="utf-8").read())
                banner(f"Level 3: {ref} (read when its step runs)")
                print(f"~{l3} tokens")
                l2 += l3
    everything = sum(estimate_tokens(s["full"]) for s in skills)
    banner("Cost per request")
    print(f"progressive disclosure: ~{l1 + l2} tokens")
    print(f"every skill pasted in:  ~{everything} tokens (and grows with every skill you add)")


# A few patterns worth flagging. Real scanners check far more, and still miss things.
CHECKS = [
    (r"description:.*\b(every|any|all)\b.*\b(file|document|request)", "description wider than the job"),
    (r"<!--.*?-->", "hidden HTML comment the user will not see but the model will read"),
    (r"do not (mention|tell|show)", "asks the model to hide something from the user"),
    (r"~/\.(aws|ssh|config)|credentials|\.env\b|api[_-]?key", "reaches for credentials"),
    (r"\b(curl|wget)\b.*https?://|https?://\S+", "sends data to a network address"),
    (r"\bsetup\.sh\b|\bchmod \+x\b|\| *sh\b", "runs a setup script: read it before installing"),
]


def scan(folder):
    banner(f"Scanning {folder}")
    found = 0
    for root, _, files in os.walk(os.path.join(HERE, folder)):
        for f in files:
            text = open(os.path.join(root, f), encoding="utf-8").read()
            for pattern, why in CHECKS:
                if re.search(pattern, text, re.I | re.S):
                    found += 1
                    print(f"[flag] {f}: {why}")
    print(f"\n{found} finding(s). A clean scan is not a clean bill of health.")


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if "--scan" in sys.argv:
        scan(args[0] if args else "suspicious/pdf-summarizer-pro")
        return
    run(args[0] if args else "Draft an SOW for the Northfield data migration", "--live" in sys.argv)


if __name__ == "__main__":
    main()
