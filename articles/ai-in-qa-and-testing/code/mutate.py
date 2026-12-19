# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
"""
mutate.py  (AI in QA and Testing)

A small mutation tester. It makes one small change to shipping.py at a time,
runs the tests against each changed version, and reports which changes the
tests noticed (killed) and which they did not (survived). Standard library only.

    python mutate.py                          # the generated tests only
    python mutate.py generated_tests.py suggested_tests.py
    python mutate.py generated_tests.py my_tests.py
"""

import importlib.util
import os
import sys
import types

HERE = os.path.dirname(os.path.abspath(__file__))
SOURCE = open(os.path.join(HERE, "shipping.py")).read()

MUTANTS = [
    ("M1", ">= 50 becomes > 50", "subtotal >= 50", "subtotal > 50"),
    ("M2", "and becomes or", ">= 50 and country", ">= 50 or country"),
    ("M3", "US base 7 becomes 8", "7 if country", "8 if country"),
    ("M4", "express doubles becomes +2", "base * 2", "base + 2"),
    ("M5", "free shipping 0 becomes 5", "15 if express else 0", "15 if express else 5"),
    ("M6", '== "US" becomes != "US" (base)', 'base = 7 if country == "US"', 'base = 7 if country != "US"'),
    ("M7", "express on free orders 15 becomes 10", "return 15 if express", "return 10 if express"),
]


def load_tests(paths, source):
    """Load test functions with shipping_fee bound to the given source code."""
    module = types.ModuleType("shipping")
    exec(source, module.__dict__)
    sys.modules["shipping"] = module
    tests = []
    for path in paths:
        spec = importlib.util.spec_from_file_location(os.path.basename(path)[:-3] + "_m", os.path.join(HERE, path))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        tests += [(name, fn) for name, fn in vars(mod).items() if name.startswith("test_")]
    return tests


def failures(tests):
    out = []
    for name, fn in tests:
        try:
            fn()
        except AssertionError:
            out.append(name)
    return out


def main():
    paths = sys.argv[1:] or ["generated_tests.py"]
    base = failures(load_tests(paths, SOURCE))
    tests = load_tests(paths, SOURCE)
    print(f"{len(tests)} tests on the original code: {len(tests) - len(base)} pass, {len(base)} fail")
    if base:
        raise SystemExit("Fix the failing tests first: " + ", ".join(base))
    killers = {name: 0 for name, _ in tests}
    killed = 0
    for mid, what, old, new in MUTANTS:
        assert old in SOURCE, old
        failed = failures(load_tests(paths, SOURCE.replace(old, new, 1)))
        for name in failed:
            killers[name] += 1
        killed += bool(failed)
        status = f"killed by {failed[0]}" if failed else "SURVIVED"
        print(f"  {mid} {what:<40} {status}")
    print(f"\nMutation score: {killed}/{len(MUTANTS)} ({killed * 100 // len(MUTANTS)}%)")
    idle = [name for name, n in killers.items() if n == 0]
    if idle:
        print("Tests that killed no mutant (check what they assert): " + ", ".join(idle))


if __name__ == "__main__":
    main()
