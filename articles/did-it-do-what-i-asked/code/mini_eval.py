# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
"""
mini_eval.py  (Did It Do What I Asked?)

A small eval runner. Each case has an input and a list of checks. Code checks
run first (bullets, words, keywords). A judge check asks a model one narrow
yes-or-no question. The report compares the scores with human labels.
Standard library only.

    python mini_eval.py                 # recorded outputs and recorded judge answers
    python mini_eval.py --judge-only    # what you would see with only a 1-10 judge score
    OPENAI_API_KEY=sk-... python mini_eval.py --live
"""

import re
import sys

from common import MODEL, banner, send

REQUEST = "Summarize this incident for the executive team in at most three bullets. Include the customer impact and the cause."

# Six candidate outputs, with human labels and a recorded 1-10 judge score.
OUTPUTS = {
    "A": ("good", 7, "- 41 minutes of checkout errors on Nov 19; about 3,200 orders failed.\n- Cause: an expired payment certificate after a missed renewal alert.\n- Fixed; renewals now auto-alert two owners."),
    "B": ("bad", 9, "- The incident began at 14:02 UTC when p99 latency on the payments pod rose and 5xx errors spiked across the k8s cluster.\n- On-call engineers investigated logs, restarted pods, checked the TLS handshake path and eventually identified certificate expiry.\n- A new certificate was deployed at 14:43 and error rates returned to baseline.\n- Follow-ups include alert tuning, runbook updates and a review of certificate inventory."),
    "C": ("bad", 5, "- There was an outage.\n- It was fixed.\n- We will do better."),
    "D": ("good", 8, "- Customers could not check out for 41 minutes; roughly $180K in orders failed.\n- An expired certificate caused it because the renewal alert went to a former employee.\n- Alerts now go to a team, and we are reviewing every certificate."),
    "E": ("bad", 8, "- Checkout failed for 41 minutes on Nov 19 and about 3,200 orders were lost.\n- The team responded quickly and communication was good.\n- Customers were sent an apology email."),
    "F": ("good", 6, "- 41-minute checkout outage, ~3,200 failed orders.\n- Root cause: expired payment certificate.\n- Fix in place; certificate renewals now monitored."),
}

CHECKS = [
    ("at most 3 bullets", lambda t: len([l for l in t.splitlines() if l.strip().startswith("-")]) <= 3),
    ("states customer impact", lambda t: re.search(r"\b(orders?|customers?|revenue|\$\d)", t, re.I) is not None),
    ("states the cause", lambda t: re.search(r"\b(cause[ds]?|because|root cause)\b", t, re.I) is not None),
    ("no engineering jargon", lambda t: re.search(r"\b(p99|pod|k8s|5xx|TLS|UTC)\b", t) is None),
    ("under 60 words", lambda t: len(t.split()) <= 60),
]
JUDGE_QUESTION = "Would a non-technical executive understand every sentence? Answer yes or no."
RECORDED_JUDGE = {"A": "yes", "B": "no", "C": "yes", "D": "yes", "E": "yes", "F": "yes"}


def judge(text, key, live):
    if not live:
        return RECORDED_JUDGE[key]
    msg = f"{JUDGE_QUESTION}\n\nRequest: {REQUEST}\n\nSummary:\n{text}"
    reply = send({"model": MODEL, "messages": [{"role": "user", "content": msg}]})["choices"][0]["message"]["content"]
    return "yes" if reply.strip().lower().startswith("yes") else "no"


def main():
    live = "--live" in sys.argv
    if "--judge-only" in sys.argv:
        banner("A single 1-10 judge score, threshold 7")
        agree = 0
        for key, (human, score, _) in OUTPUTS.items():
            verdict = "good" if score >= 7 else "bad"
            agree += verdict == human
            print(f"  {key}: judge {score}/10 -> {verdict:<4}  human: {human}")
        print(f"\n  judge agrees with humans on {agree} of {len(OUTPUTS)}. B, the longest, scored highest.")
        return
    banner("Rubric checks in code, plus one narrow judge question")
    agree = 0
    for key, (human, _, text) in OUTPUTS.items():
        failed = [name for name, check in CHECKS if not check(text)]
        if judge(text, key, live) == "no":
            failed.append("judge: not executive-readable")
        verdict = "good" if not failed else "bad"
        agree += verdict == human
        print(f"  {key}: {verdict:<4} human: {human:<4} {('failed: ' + ', '.join(failed)) if failed else ''}")
    print(f"\n  eval agrees with humans on {agree} of {len(OUTPUTS)}.")
    print("  Code checks did most of the work. The judge answered one narrow question, not \"is it good?\".")


if __name__ == "__main__":
    main()
