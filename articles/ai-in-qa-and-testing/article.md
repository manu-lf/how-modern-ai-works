---
title: "AI in QA and Testing: Tests That Check Something"
short_title: "AI in QA and Testing"
slug: ai-in-qa-and-testing
description: "AI can write tests, review code and explore applications, and it can also produce tests that pass because they check nothing. How to use it well, how mutation testing tells the difference, and where people must stay in charge."
keywords: [AI test generation, AI code review, mutation testing, mutation score, tautological tests, browser agents, end-to-end testing, test traceability, regulated testing, TestGen-LLM]
terms: [mutation testing, agent, eval]
author: Manu Chatterjee
author_title: VP of AI, Leapfrog Technology
date: 2026-11-26
status: draft
---

# AI in QA and Testing: Tests That Check Something

*Article {{n}} of How Modern AI Works. By Manu Chatterjee, VP of AI at Leapfrog Technology.*

A test is a small program that checks another program does what it should, for example that a $60 order ships free. Writing tests is a good use of AI for engineering teams, and also one of the easiest to fool yourself with. Ask a model to "write unit tests for this function" and within seconds it produces a tidy file of tests that all pass. The coverage report, which shows how much of the code the tests ran, goes up. What is easy to miss is whether those tests would actually fail if the code were wrong.

This article covers where AI helps with quality work, in writing tests, reviewing code and trying out applications the way a user would. It also covers a technique from the 1970s that tells you whether AI-written tests are worth keeping.

**The short version:**

* **Generating tests is fast** - from the code, from requirements or from bug reports, and each starting point has its own trap.
* **Passing is not the goal** - a test that can never fail gives a green check mark and protects nothing.
* **Mutation testing measures it** - break the code on purpose and see which tests notice.
* **AI review is a first reader** - good at the obvious and weak on intent, so keep a person as the last reader.
* **Agents add to scripts** - agents exploring an app find surprises, while scripted tests guard what must never break.

If you are short on time, this box plus "Mutation testing" and "What can go wrong" cover the essentials.

## Generating tests

There are three common starting points, and the choice decides what the tests can catch.

* **From the code** - the model reads the function and writes tests for what it does. This is fast and easy to automate. The catch is that the tests describe what the code does today, bugs included, so if the function is wrong the generated test usually agrees with it.
* **From requirements** - the model reads a written description of what should happen and writes tests for that. These can catch real bugs, but they need requirements that are written down and correct, which is less common than it should be.
* **From bug reports** - the model writes a test that shows the reported bug, before anyone fixes it. When the fix arrives, the test proves it worked and guards against the bug coming back. This is one of the most valuable uses of AI in testing.

The most careful public study so far comes from Meta. Its TestGen-LLM tool generated extra tests for existing Android code and kept only those that compiled, passed reliably and added coverage. Of its candidates, 75 percent built correctly, 57 percent passed reliably, and 25 percent increased coverage. Engineers accepted 73 percent of the tests it finally proposed. The filters did most of the work, with the model producing candidates and ordinary software deciding which were worth keeping.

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

All six pass, and every line of the function was run. Two of the six check nothing useful, though. Any function that returns a number passes the first, and any function at all passes the fifth. Nothing tests the case that matters most to the business, an order of exactly $50.

## Mutation testing

Mutation testing asks what coverage cannot, which is whether a test would fail if the code were wrong. The idea dates from the 1970s, from work by the computer scientist Richard Lipton and colleagues, and it has become practical because computers are now fast enough to run a full set of tests hundreds of times.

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

Adding two targeted tests, "exactly $50 ships free" and "express on an $80 US order costs $15", kills all seven. In the lab, you write them yourself.

This is also a good way to use AI in testing. Let the model write tests, let mutation testing show which ones matter, and then ask the model to write tests that catch the survivors. The whole cycle is mechanical, cheap and easy to check.

Mature mutation tools exist for most languages: Stryker for JavaScript, TypeScript and .NET, PIT for Java, mutmut and Cosmic Ray for Python. Running them on every change is slow, so most teams run them nightly or on the files a change touched.

> **Aside: Not every survivor is a problem**
>
> Some mutants change nothing anyone cares about, such as a log message or a default that is always overridden. These are called equivalent or unimportant mutants. The aim is not 100 percent, but knowing which behaviors nothing protects and deciding about them on purpose.

## AI code review

AI reviewers on pull requests, the proposed changes a developer asks teammates to approve, are now common. They read the diff, sometimes the surrounding code, and leave comments.

* **Good at** - unclear names, missing error handling, counting mistakes, forgotten empty cases, inconsistent patterns, and obvious security mistakes such as database queries pasted together from user input.
* **Weak at** - design questions, business rules they were never told, and code that is correct in general but wrong for this system.
* **Noisy by default** - a reviewer that leaves twenty comments per change gets ignored. Tune it to report fewer, higher-confidence findings.

It works best as a first reader that catches the easy things before a person looks, rather than as the last reader who approves the change. When the reviewer and the author are the same kind of model, they can share the same blind spots.

## Agents in end-to-end testing

An agent that can drive a web browser can be told "sign up, add three items to the cart, and check out with an expired card," and work out the clicks itself, using tools that let it see and control the screen, or a browser-control MCP server such as Playwright's.

* **Strengths** - exploring flows nobody scripted, noticing broken pages, adapting when a button moves, and drafting new scripted tests from what it found.
* **Weaknesses** - slower and more expensive than scripted tests, and not perfectly repeatable, since the same instruction can take a different path tomorrow.
* **The mix** - scripted tests (Playwright, Cypress, Selenium) for the paths that must never break, run on every change, and agents for exploring, for new features before scripts exist, and for turning what they find into scripts.
* **Judge agents by an eval** - run the same exploration many times and measure what it finds and how often it fails, as in Article {{n:agentic-workflows}}, since one good demo is not evidence.

## Regulated testing

In medical devices, finance, aviation and other regulated work, testing has extra rules. Standards such as IEC 62304 for medical device software expect every requirement to trace to a test, every test to a recorded result, and named people to stand behind both.

* **Where AI helps** - drafting test cases from requirements, building and checking the traceability matrix, spotting requirements with no test, and summarizing results for review.
* **Where it does not replace people** - deciding that a test is adequate, accepting a result, and signing the record. Those stay with qualified people, who need to be able to explain every test they sign.
* **Record what the AI did** - which tool drafted which artifact, with which model version. Auditors will ask.

## What can go wrong

Most of the problems here are tests that look like protection and are not.

* **Tests that check nothing** - asserting that a result exists, has a type, or equals itself. They pass forever and protect nothing.
* **Tests that encode bugs** - generated from current behavior, they lock the bug in and make the eventual fix look like a regression.
* **Weakened tests** - an agent asked to make the build green edits the test instead of the code. Review test changes as carefully as code changes.
* **Unreliable agent tests** - a test that passes four times in five teaches people to ignore failures, which is worse than having no test.
* **Coverage for show** - high coverage with weak checks. Coverage says the code ran, which is different from saying anything was checked.

## Questions to think about

These questions apply the article to your own code.

* **What is your test suite's mutation score?** Has anyone ever measured it?
* **Which of your tests would still pass** if the function under test returned a constant?
* **When an AI agent changes a test file,** does your review process notice?
* **Which bug reports from the last quarter** would have made good regression tests?

## Try it yourself

The [lab](lab.html) runs real mutation testing in your browser on the shipping fee function and the six generated tests. Write two tests of your own that catch the bugs the six miss. You can also see every test against every mutant, with the code.

The `code/` folder has `generate_tests.py`, which asks a model for tests (or uses the recorded ones), and `mutate.py`, a small mutation tester for the same function in Python. Together they show the generate, measure, improve loop. No key is needed without `--live`.

## Next

A test answers whether the code does what the test says. Article {{n:did-it-do-what-i-asked}} asks the harder question behind that, whether the AI did what you actually meant. It covers unclear requests, unstated assumptions, and how to check work you did not do yourself.

## References and further reading

These are the papers, standards and documentation behind this article. Papers come first, in order of publication.

* **DeMillo, R. A., Lipton, R. J. and Sayward, F. G. (1978)** - "Hints on Test Data Selection: Help for the Practicing Programmer." *Computer (IEEE)*, 11(4), 34-41.
* **Jia, Y. and Harman, M. (2011)** - "An Analysis and Survey of the Development of Mutation Testing." *IEEE Transactions on Software Engineering*, 37(5), 649-678.
* **Alshahwan, N. et al. (2024)** - "Automated Unit Test Improvement using Large Language Models at Meta." *FSE Companion.* [arXiv:2402.09171](https://arxiv.org/abs/2402.09171)
* [Stryker Mutator](https://stryker-mutator.io/)
* [PIT mutation testing for Java](https://pitest.org/)
* [mutmut for Python](https://github.com/boxed/mutmut)
