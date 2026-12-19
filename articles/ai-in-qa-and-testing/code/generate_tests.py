# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
"""
generate_tests.py  (AI in QA and Testing)

Step 1 of the generate, measure, improve loop. Asks a model for unit tests
for shipping.py and writes them to a file. Without --live it copies the
recorded tests (generated_tests.py). Then run mutate.py on the result, and
use --improve to ask for tests that kill the survivors.

    python generate_tests.py                     # recorded: prints generated_tests.py
    OPENAI_API_KEY=sk-... python generate_tests.py --live > my_tests.py
    OPENAI_API_KEY=sk-... python generate_tests.py --live --improve "M1,M7" > more_tests.py
"""

import os
import re
import sys

from common import MODEL, send

HERE = os.path.dirname(os.path.abspath(__file__))
SOURCE = open(os.path.join(HERE, "shipping.py")).read()


def main():
    if "--live" not in sys.argv:
        print(open(os.path.join(HERE, "generated_tests.py")).read())
        return
    prompt = ("Write pytest unit tests for this function. Import it with `from shipping import shipping_fee`. "
              "Reply with only Python code.\n\n" + SOURCE)
    if "--improve" in sys.argv:
        survivors = sys.argv[sys.argv.index("--improve") + 1]
        prompt += (f"\n\nThe existing tests let these mutants survive: {survivors} "
                   "(see mutate.py for what each changes). Write the smallest set of tests that would fail for each.")
    reply = send({"model": MODEL, "messages": [{"role": "user", "content": prompt}]})["choices"][0]["message"]["content"]
    print(re.sub(r"^```(python)?\n|```$", "", reply.strip(), flags=re.M))


if __name__ == "__main__":
    main()
