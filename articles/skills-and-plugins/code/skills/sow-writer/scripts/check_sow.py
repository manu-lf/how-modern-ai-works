# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
"""Check that a draft SOW has every v7 section heading. Usage: python check_sow.py draft.md"""
import sys

SECTIONS = ["Background", "Objectives", "Scope of work", "Out of scope",
            "Deliverables and acceptance", "Timeline and milestones", "Assumptions", "Fees and payment terms"]

text = open(sys.argv[1], encoding="utf-8").read() if len(sys.argv) > 1 else ""
missing = [s for s in SECTIONS if s.lower() not in text.lower()]
print("OK: all sections present" if not missing else "Missing sections: " + ", ".join(missing))
