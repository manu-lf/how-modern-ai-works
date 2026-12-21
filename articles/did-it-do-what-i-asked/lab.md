---
title: "Lab: Ambiguity, Rubrics and Judges"
description: "Interactive lab for Article {{n}} of How Modern AI Works. See five vague requests answered literally, with stated assumptions and after a clarifying question, then score six outputs with a code rubric and an LLM judge and compare both against human labels."
keywords: [AI ambiguity demo, clarifying questions example, rubric scoring, LLM as judge bias, eval demo]
---

# Lab: Ambiguity, Rubrics and Judges

This lab goes with [Article {{n}}: Did It Do What I Asked?](index.html). Many AI failures are fair answers to a different question, because the request left something out. Once you have outputs, you also need a way to tell good from bad that is better than reading a few and feeling fine about them.

**What you will do:**

* **Answer five vague requests three ways** - literally, with stated assumptions, and after asking a question first.
* **Score six summaries** - with a code rubric and an AI judge, and see how each compares with what people thought.

The answers and judge scores were written for the lab. The rubric checks and the agreement math are real code on this page. Nothing is sent anywhere.

## 1. Five vague requests

You will be handling *ambiguous requests*, ones that leave out something important, in three different ways and comparing the results.

Each request is the kind people type every day, such as "Make this email shorter" or "Find a time for the team to meet." Each is missing something: the audience, a constraint, the scope.

To use it:

1. **Pick a request.**
2. **Pick a strategy** - take it literally, state assumptions, or ask first.
3. **Press Reveal what they wanted** - and see how the strategy did.

<!-- lab: ambiguity -->

Things to try:

* **Same request, all three strategies** - literal is fast and silently wrong when something was left out. Stating assumptions costs nothing and makes a miss easy to fix. Asking costs one extra turn.
* **"Write a script to clean up old files"** - this is the one where a wrong guess cannot be undone. That is when asking first is worth it.

## 2. Score a batch

You will be grading AI answers with a *rubric*, a checklist that code can apply, and with an *LLM judge*, a second model asked to score the first one's work.

Six summaries of the same incident report, all answering this request: "Summarize this incident for the executive team in at most three bullets. Include the customer impact and the cause." A person has labelled each one good or bad.

Two automated graders score them. The code rubric runs five plain checks, such as counting bullets and looking for jargon. The LLM judge is another model asked for a score out of 10. Click an output's letter to read it and see its rubric checks.

<!-- lab: judge -->

Things to try:

* **Look at B** - the longest answer, full of jargon, and the judge's favorite. That is length bias.
* **Move "Judge score counted as good"** - no cut-off makes the judge agree with people on all six.
* **Show the judge the outputs in reverse order** - several scores move, though the outputs did not change. That is position bias.

Code checks do most of the work. Use a judge for the narrow questions code cannot answer, and check it against human labels before trusting it.
