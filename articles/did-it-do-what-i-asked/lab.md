---
title: "Lab: Fair Answers to the Wrong Question"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Choose how an assistant should handle five vague requests, then find a way to grade six summaries that agrees with what people thought."
keywords: [AI ambiguity demo, clarifying questions example, rubric scoring, LLM as judge bias, eval demo]
---

# Lab: Fair Answers to the Wrong Question

This lab goes with [Article {{n}}: Did It Do What I Asked?](index.html). It has two experiments about getting what you wanted from an AI, and knowing when you did. Each takes about three minutes.

**What you will do:**

* **Handle five vague requests** - the kind people type every day.
* **Grade six summaries** - in a way that agrees with the people who read them.

Both have a hint and a worked solution. The answers and the judge's scores were written for the lab, and the checks are real code.

## 1. Five vague requests

You will be handling *ambiguity*, where a request leaves out something that matters.

**The problem:** "Make this email shorter." How short, and what has to stay? An assistant can guess quietly, say what it guessed, or ask first. Guessing quietly goes wrong without anyone noticing. Asking about everything is tiresome.

**What you control:**

* **How it handles each request** - just do it, do it and say what it assumed, or ask first.

**What to do:**

1. **Press "Send the answers"** and see how many people got what they wanted.
2. **Change how it handles them** until both goals are met.

<!-- lab: vague -->

**What it showed:** saying what you assumed costs one line, and makes a wrong guess easy to fix. Asking is worth it when the mistake can't be undone. You can put both habits in your own instructions to an AI.

## 2. Find a fair way to grade

You will be building a *rubric*, a list of checks for what a good answer must have, and comparing it with an *LLM judge*, a second model that gives scores.

**The problem:** six summaries answer the same request, "Summarize this incident for the executive team in at most three bullets. Include the customer impact and the cause." People marked each one good or bad. You want to grade the next thousand without asking them.

**What you control:**

* **The AI judge** - on or off, and the score that counts as good.
* **Four plain checks** - done by code.

**What to do:**

1. **Press "Grade six summaries"** with only the judge.
2. **Read summary B**, which the judge liked best.
3. **Change the grading** until both goals are met.

<!-- lab: grade -->

**What it showed:** the judge liked the longest answer, and changed some scores when the order changed. Both are known habits of AI judges. Use code for what code can check, and compare any judge with real people first.
