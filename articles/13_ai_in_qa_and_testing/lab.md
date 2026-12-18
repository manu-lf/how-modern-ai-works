---
title: "Lab: Do the Tests Catch Anything?"
description: "Interactive lab for Article 13 of How Modern AI Works. Run real mutation testing in the browser on a pricing function and a set of AI-generated tests, find the test that checks nothing, and add a test that kills the surviving mutants."
keywords: [mutation testing demo, AI generated tests, tautological test, mutation score, test quality]
---

# Lab: Do the Tests Catch Anything?

This lab goes with [Article 13: AI in QA and Testing](index.html). Models write unit tests quickly, and the tests usually pass. Passing is not the question. The question is whether the tests would fail if the code were wrong. Mutation testing answers it: make small deliberate bugs, called mutants, and see whether any test notices.

**What you will do:**

* **Run real mutation testing on a small function** - and see which bugs the generated tests miss.
* **Add stronger tests** - and watch the score climb.

The tests and mutants run for real in your browser. The tests are the kind a model writes when asked to "write unit tests for this function." Nothing is sent anywhere.

## 1. The function and its tests

The function works out a shipping fee from the order total, the country and whether express shipping was chosen. Six generated tests sit beside it, and all six pass on the real code.

To use it:

1. **Press Run the mutants** - each of seven mutants is one small change to the function, such as `>=` becoming `>`.
2. **Read the table** - a row per test, a column per mutant. A caught mutant means some test failed on the buggy code, which is what you want. A surviving mutant is a bug nothing would catch.
3. **Click a mutant's name** - in the table header, to see exactly what changed in the code.
4. **Press Add** - to add a suggested test, then run the mutants again.

<!-- lab: mutate -->

What to notice:

* **Two tests catch nothing** - "returns a number" and "result is consistent" pass whatever the function does. They raise the test count, not the protection.
* **The survivors are at the edges** - an order of exactly 50, and express shipping on a free order. Edge cases are where real bugs live.
* **The suggested tests are specific** - each checks one exact value at one boundary.

The point is not a perfect score. It is knowing which behaviors nothing protects.
