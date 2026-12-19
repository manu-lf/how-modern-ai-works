# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
"""
claim_pipeline.py  (Deterministic Workflows)

The insurance claim workflow from the article, on a tiny durable engine.
The path is code. Model steps return schema-checked output. Routing is rules.
Each step's result is written to a journal file, so a crashed run resumes
where it stopped instead of re-running (and re-paying for) earlier steps.
Standard library only.

    python claim_pipeline.py CLM-1003
    python claim_pipeline.py CLM-1001 --crash-after classify   # dies mid-run
    python claim_pipeline.py CLM-1001                          # resumes from the journal
    python claim_pipeline.py --all --threshold 0.6             # test a threshold on every claim
    OPENAI_API_KEY=sk-... python claim_pipeline.py CLM-1002 --live
"""

import json
import os
import sys
import time

from common import MODEL, banner, send

HERE = os.path.dirname(os.path.abspath(__file__))
JOURNALS = os.path.join(HERE, "journals")

POLICIES = {
    "AUTO-5521": {"active": True, "limit": 25000},
    "HOME-2210": {"active": True, "limit": 50000},
    "RENT-0912": {"active": True, "limit": 10000, "excludes": ["phone", "laptop"]},
}
# The documents, plus what a schema-checked model step returned for each (recorded mode).
CLAIMS = {
    "CLM-1001": {"text": "Policy AUTO-5521. 2026-11-18. Rear-ended at a red light on Main St. Bumper and trunk damage. Police report 26-4471. Estimate $2,400.",
                 "extract": {"policy": "AUTO-5521", "date": "2026-11-18", "amount": 2400, "description": "Rear-ended at a red light. Bumper and trunk damage."},
                 "classify": {"type": "auto", "confidence": 0.97, "reason": "Vehicle collision with police report."}},
    "CLM-1002": {"text": "Policy HOME-2210. 2026-11-20. Pipe under the sink burst overnight. Kitchen floor and cabinets damaged. Contractor quote $18,500.",
                 "extract": {"policy": "HOME-2210", "date": "2026-11-20", "amount": 18500, "description": "Burst pipe, kitchen floor and cabinets damaged."},
                 "classify": {"type": "home", "confidence": 0.91, "reason": "Water damage to a dwelling."}},
    "CLM-1003": {"text": "pol RENT-0912 slipped in the store, phone screen and back cracked, store said to file. about 1150",
                 "extract": {"policy": "RENT-0912", "date": None, "amount": 1150, "description": "slipped in the store, phone screen and back cracked"},
                 "classify": {"type": "renters", "confidence": 0.62, "reason": "Personal property damage, may be store liability. Date missing."}},
}

EXTRACT_SCHEMA = {"type": "object", "additionalProperties": False, "required": ["policy", "date", "amount", "description"],
                  "properties": {"policy": {"type": "string"}, "date": {"type": ["string", "null"]},
                                 "amount": {"type": "number"}, "description": {"type": "string"}}}
CLASSIFY_SCHEMA = {"type": "object", "additionalProperties": False, "required": ["type", "confidence", "reason"],
                   "properties": {"type": {"type": "string", "enum": ["auto", "home", "renters", "other"]},
                                  "confidence": {"type": "number"}, "reason": {"type": "string"}}}


# ---------------------------------------------------------------- a tiny durable engine
class Run:
    """Journal every step's result. On restart, replay finished steps instead of running them."""

    def __init__(self, claim_id, crash_after=None):
        os.makedirs(JOURNALS, exist_ok=True)
        self.path = os.path.join(JOURNALS, claim_id + ".json")
        self.journal = json.load(open(self.path)) if os.path.exists(self.path) else {}
        self.crash_after = crash_after

    def step(self, name, fn, *args, retries=3):
        if name in self.journal:
            print(f"  {name:<14} replayed from journal")
            return self.journal[name]
        for attempt in range(1, retries + 1):
            try:
                t0 = time.time()
                result = fn(*args)
                print(f"  {name:<14} ran in {int((time.time() - t0) * 1000)} ms -> {json.dumps(result)[:90]}")
                break
            except Exception as exc:  # retry the step, not the run
                print(f"  {name:<14} attempt {attempt} failed: {exc}")
                if attempt == retries:
                    raise
                time.sleep(0.2 * 2 ** attempt)
        self.journal[name] = result
        json.dump(self.journal, open(self.path, "w"), indent=2)
        if name == self.crash_after:
            raise SystemExit(f"\n  ** simulated crash after '{name}'. Run the same command again to resume. **")
        return result

    def finish(self):
        os.remove(self.path)


# ---------------------------------------------------------------- the steps
LIVE = "--live" in sys.argv


def model_step(name, schema, system, text, recorded):
    if not LIVE:
        return recorded
    body = {"model": MODEL, "messages": [{"role": "system", "content": system}, {"role": "user", "content": text}],
            "response_format": {"type": "json_schema", "json_schema": {"name": name, "strict": True, "schema": schema}}}
    return json.loads(send(body)["choices"][0]["message"]["content"])


def extract(claim_id):
    c = CLAIMS[claim_id]
    return model_step("claim_fields", EXTRACT_SCHEMA, "Extract the claim fields. Use null for anything missing.", c["text"], c["extract"])


def classify(claim_id, fields):
    return model_step("claim_class", CLASSIFY_SCHEMA, "Classify the insurance claim. If unsure, lower the confidence and say why.",
                      fields["description"], CLAIMS[claim_id]["classify"])


def check_policy(fields):
    pol = POLICIES.get(fields["policy"])
    problems = []
    if not pol or not pol["active"]:
        problems.append("policy not active")
    elif fields["amount"] > pol["limit"]:
        problems.append("amount over policy limit")
    if not fields["date"]:
        problems.append("date of loss missing")
    if pol and any(w in fields["description"].lower() for w in pol.get("excludes", [])):
        problems.append("item may be excluded")
    return {"ok": not problems, "problems": problems}


def route(label, fields, policy, threshold, limit):
    reasons = []
    if label["confidence"] < threshold:
        reasons.append(f"confidence {label['confidence']} below {threshold}")
    if fields["amount"] > limit:
        reasons.append(f"amount {fields['amount']} over auto-approve limit {limit}")
    reasons += policy["problems"]
    return {"route": "human review" if reasons else "fast track", "because": reasons or ["all checks passed"]}


def run_claim(claim_id, threshold, limit, crash_after=None):
    banner(f"{claim_id}  (threshold {threshold}, auto-approve limit {limit})")
    run = Run(claim_id, crash_after)
    fields = run.step("extract", extract, claim_id)
    label = run.step("classify", classify, claim_id, fields)
    policy = run.step("check_policy", check_policy, fields)
    decision = run.step("route", route, label, fields, policy, threshold, limit)
    run.finish()
    print(f"  => {decision['route'].upper()}: {'; '.join(decision['because'])}")
    return decision


def arg(name, default):
    return type(default)(sys.argv[sys.argv.index(name) + 1]) if name in sys.argv else default


def main():
    threshold, limit = arg("--threshold", 0.8), arg("--limit", 5000)
    if "--all" in sys.argv:
        for cid in CLAIMS:
            run_claim(cid, threshold, limit)
        return
    ids = [a for a in sys.argv[1:] if a.startswith("CLM-")]
    run_claim(ids[0] if ids else "CLM-1003", threshold, limit, arg("--crash-after", ""))


if __name__ == "__main__":
    main()
