---
title: "Lab: Do the Tests Catch Anything?"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Six AI-written tests all pass. Write two more that catch the bugs they miss, using real mutation testing in your browser."
keywords: [mutation testing demo, AI generated tests, tautological test, mutation score, test quality]
---

# Lab: Do the Tests Catch Anything?

This lab goes with [Article {{n}}: AI in QA and Testing](index.html). It has one experiment, about whether tests written by an AI are any good. It takes about three minutes, and you don't need to read code.

**What you will do:**

* **Write two tests** - that catch what six AI-written tests missed.

There is a hint and a worked solution. The tests and the bugs run for real in your browser.

## 1. Write two tests that matter

You will be using *mutation testing*, a method that breaks working code on purpose to see whether the tests notice.

**The problem:** an online store has code that works out shipping fees. An AI wrote six tests for it, and all six pass. That only tells you the tests agree with the code. If someone broke the code tomorrow, would any of them fail?

**What you control:**

* **Two tests of your own** - an order, where it is going, and what shipping should cost.

**What to do:**

1. **Press "Break the code"** before writing anything, and see which bugs would reach customers.
2. **Fill in the two tests**, reading the right fee from the rule.
3. **Test again** until both goals are met.

<!-- lab: write -->

**What it showed:** mistakes like to hide at the edges of a rule. An AI can write a hundred tests in a minute, and someone still has to ask what none of them checked.

### See every test and every bug

This is the same exercise in code. Run the mutants, which are the broken versions, and click one to see what changed. Two of the AI's tests catch nothing at all.

<!-- lab: mutate -->
