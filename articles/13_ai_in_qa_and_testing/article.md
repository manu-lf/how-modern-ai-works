---
title: "AI in QA and Testing: Tests That Check Something"
short_title: "AI in QA and Testing"
part: 4
slug: 13_ai_in_qa_and_testing
description: "AI can write tests, review code and explore applications, and it can also produce tests that pass because they check nothing. How to use it well, how mutation testing tells the difference, and where people must stay in charge."
keywords: [AI test generation, AI code review, mutation testing, mutation score, tautological tests, browser agents, end-to-end testing, test traceability, regulated testing, TestGen-LLM]
terms: [mutation testing, agent, eval]
author: Manu Chatterjee
author_title: VP of AI, Leapfrog Technology
date: 2026-11-26
status: draft
next: "Did It Do What I Asked?"
---

# AI in QA and Testing: Tests That Check Something

*Article 13 of How Modern AI Works. By Manu Chatterjee, VP of AI at Leapfrog Technology.*

Testing is one of the best uses of AI for engineering teams, and one of the easiest to fool yourself with. Ask a model to "write unit tests for this function" and it will produce a tidy file of tests that all pass, in seconds. The coverage report goes up. The question nobody asked is whether those tests would fail if the code were wrong.

This article covers where AI helps in quality work: writing tests, reviewing code and exploring applications like a user. It also covers the one technique that tells you whether AI-written tests are worth having, which is older than most of the people using it.

**The short version:**

* **Generating tests is fast** - from code, from requirements or from bug reports. Each starting point has its own trap.
* **Passing is not the goal** - a test that cannot fail is noise with a green check mark.
* **Mutation testing measures it** - break the code on purpose, and see which tests notice.
* **AI review is a first reader** - good at the obvious, weak on intent. Keep a person as the last reader.
* **Agents complement scripts** - exploratory agents find surprises, scripted tests guard what must never break.

If you are short on time, this box plus "Mutation testing" and "What can go wrong" cover the essentials.

## Generating tests

There are three common starting points, and the choice decides what the tests can catch.

* **From the code** - the model reads the function and writes tests for what it does. Fast and easy to automate. The trap: the tests describe the code's current behavior, including its bugs. If the function is wrong, the generated test usually agrees with it.
* **From requirements** - the model reads a specification, a user story or the docstring, and writes tests for what should happen. These can catch real bugs. They need requirements that are written down and correct, which is less common than it should be.
* **From bug reports** - the model writes a failing test that reproduces the reported bug, before anyone fixes it. When the fix lands, the test proves it and guards against the bug coming back. This is one of the highest-value uses of AI in testing.

The most careful public study so far comes from Meta. Its TestGen-LLM tool generated extra tests for existing Android code and kept only those that compiled, passed reliably and added coverage. Of its candidates, 75 percent built correctly, 57 percent passed reliably, and 25 percent increased coverage. Engineers accepted 73 percent of the tests it finally proposed. The filters did most of the work: the model produced candidates, and ordinary tooling decided which were worth keeping.

## A model writes some tests

*This section shows a small example. If you are reading for the big picture, skip to "Mutation testing."*

Here is a shipping fee function, and the tests a model wrote when asked to "write unit tests for this function."

```javascript
function shippingFee(subtotal, country, express) {
  if (subtotal >= 50 && country === "US") return express ? 15 : 0;
  var base = country === "US" ? 7 : 20;
  return express ? base * 2 : base;
}
```

```javascript
test("returns a number",                 () => expect(typeof shippingFee(30, "US", false)).toBe("number"));
test("free shipping for large US orders", () => expect(shippingFee(80, "US", false)).toBe(0));
test("international standard rate",       () => expect(shippingFee(30, "DE", false)).toBe(20));
test("express doubles the rate",          () => expect(shippingFee(30, "US", true)).toBe(14));
test("result is consistent",              () => { const r = shippingFee(10, "US", false); expect(r).toBe(r); });
test("US standard under 50",              () => expect(shippingFee(30, "US", false)).toBe(7));
```

All six pass. Line coverage is 100 percent. Two of the six check nothing: any function that returns a number passes the first, and any function at all passes the fifth. And nothing tests the boundary that matters most to the business, an order of exactly $50.

## Mutation testing

Mutation testing asks the question coverage cannot: if the code were wrong, would a test fail? The idea dates from the 1970s, from work by Richard Lipton and colleagues, and it has become practical because computers got fast enough to run a test suite hundreds of times.

<!-- figure: mutation -->

1. **Make a mutant** - a tool changes the code in one small way, such as `>=` into `>`, `&&` into `||`, or `7` into `8`.
2. **Run the tests** against the mutant.
3. **Killed** - at least one test failed. The suite noticed the change.
4. **Survived** - every test still passed. Either a test is missing, or the change does not matter to anyone.
5. **Score** - the share of mutants killed is the mutation score.

For the function above, a mutation tool makes seven mutants. The six generated tests kill five. The two survivors are exactly the gaps a reviewer would worry about:

| Mutant | Change | Result |
|---|---|---|
| M1 | `subtotal >= 50` becomes `subtotal > 50` | **survived** - nothing tests exactly $50 |
| M2 | `&&` becomes `\|\|` | killed |
| M3 | US base rate 7 becomes 8 | killed |
| M4 | express `base * 2` becomes `base + 2` | killed |
| M5 | free shipping 0 becomes 5 | killed |
| M6 | `=== "US"` becomes `!== "US"` for the base rate | killed |
| M7 | express on a free order 15 becomes 10 | **survived** - nothing tests express on a large order |

Adding two targeted tests, "exactly $50 ships free" and "express on an $80 US order costs $15", kills all seven. The lab lets you add them one at a time.

This is also the best way to use AI in testing: let the model write tests, then let mutation testing tell you which ones matter, and ask the model to write tests that kill the survivors. The loop is mechanical, cheap and honest.

Mature mutation tools exist for most languages: Stryker for JavaScript, TypeScript and .NET, PIT for Java, mutmut and Cosmic Ray for Python. Running them on every change is slow, so most teams run them nightly or on the files a change touched.

> **Aside: Not every survivor is a problem**
>
> Some mutants change nothing anyone cares about, such as a log message or a default that is always overridden. These are called equivalent or unimportant mutants. The goal is not 100 percent. It is knowing which behaviors nothing protects, and deciding on purpose.

## AI code review

Model reviewers on pull requests are now common. They read the diff, sometimes the surrounding code, and leave comments.

* **Good at** - unclear names, missing error handling, off-by-one errors, unhandled empty cases, inconsistent patterns, obvious security mistakes such as SQL built from strings.
* **Weak at** - design questions, business rules they were never told, and code that is correct in general but wrong for this system.
* **Noisy by default** - a reviewer that leaves twenty comments per change gets ignored. Tune it to report fewer, higher-confidence findings.

Wire it in as a first reader that catches the easy things before a person looks, not as the last reader who approves the merge. When the reviewer and the author are the same model family, they can share the same blind spots.

## Agents in end-to-end testing

A browser agent can be told "sign up, add three items to the cart, and check out with an expired card," and work out the clicks itself, using computer-use tools or a browser automation server such as Playwright's MCP server.

* **Strengths** - exploring flows nobody scripted, noticing broken pages, adapting when a button moves, and drafting new scripted tests from what it found.
* **Weaknesses** - slower and more expensive than scripted tests, and not perfectly repeatable. The same instruction can take a different path tomorrow.
* **The mix** - scripted tests (Playwright, Cypress, Selenium) for the paths that must never break, run on every change. Agents for exploration, for new features before scripts exist, and to turn their findings into scripts.
* **Judge agents by an eval** - run the same exploration many times and measure what it finds and how often it fails, as in Article 11. One good demo is not evidence.

## Regulated testing

In medical devices, finance, aviation and other regulated work, testing has extra rules. Standards such as IEC 62304 for medical device software expect every requirement to trace to a test, every test to a recorded result, and named people to stand behind both.

* **Where AI helps** - drafting test cases from requirements, building and checking the traceability matrix, spotting requirements with no test, and summarizing results for review.
* **Where it does not replace people** - deciding that a test is adequate, accepting a result, and signing the record. Those stay with qualified people, who need to be able to explain every test they sign.
* **Record what the AI did** - which tool drafted which artifact, with which model version. Auditors will ask.

## What can go wrong

* **Tautological tests** - asserting that a result exists, has a type, or equals itself. They pass forever and protect nothing.
* **Tests that encode bugs** - generated from current behavior, they lock the bug in and make the eventual fix look like a regression.
* **Weakened tests** - an agent asked to make the build green edits the test instead of the code. Review test changes as carefully as code changes.
* **Flaky agent tests** - a test that passes four times in five trains people to ignore failures, which is worse than no test.
* **Coverage theater** - high line coverage with weak assertions. Coverage says the code ran. It does not say anything was checked.

## Questions to think about

These apply the article to your own codebase.

* **What is your test suite's mutation score?** Has anyone ever measured it?
* **Which of your tests would still pass** if the function under test returned a constant?
* **When an AI agent changes a test file,** does your review process notice?
* **Which bug reports from the last quarter** would have made good regression tests?

## Try it yourself

The [lab](lab.html) runs real mutation testing in your browser on the shipping fee function and the six generated tests. Run the mutants, see which survive, add the suggested tests one at a time and watch the score move.

The `code/` folder has `generate_tests.py`, which asks a model for tests (or uses the recorded ones), and `mutate.py`, a small mutation tester for the same function in Python. Together they show the generate, measure, improve loop. No key is needed without `--live`.

## Next

A test answers "does the code do what the test says?" Article 14 asks the harder question behind it: did the AI do what I actually meant? Ambiguous requests, silent assumptions, and how to check work you did not do yourself.

## Further reading

* **Alshahwan, N. et al. (2024)** - "Automated Unit Test Improvement using Large Language Models at Meta." *FSE Companion.* [arXiv:2402.09171](https://arxiv.org/abs/2402.09171)
* **DeMillo, R. A., Lipton, R. J. and Sayward, F. G. (1978)** - "Hints on Test Data Selection: Help for the Practicing Programmer." *IEEE Computer*, 11(4).
* **Jia, Y. and Harman, M. (2011)** - "An Analysis and Survey of the Development of Mutation Testing." *IEEE Transactions on Software Engineering*, 37(5).
* [Stryker Mutator](https://stryker-mutator.io/)
* [PIT mutation testing for Java](https://pitest.org/)
* [mutmut for Python](https://github.com/boxed/mutmut)
