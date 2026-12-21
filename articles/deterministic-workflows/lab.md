---
title: "Lab: A Claims Department"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Decide which steps of an insurance claim go to the AI model, to ordinary code and to a person, then set the rules for which claims skip the queue."
keywords: [LLM workflow demo, claim processing AI, confidence threshold, human review routing, durable execution retry]
---

# Lab: A Claims Department

This lab goes with [Article {{n}}: Deterministic Workflows](index.html). It has two experiments in the claims department of an insurance company. Each takes about three minutes.

**What you will do:**

* **Share out the work** - between an AI model, ordinary code and a person.
* **Decide which claims skip the queue** - without paying one you shouldn't.

Both have a hint and a worked solution. The rules run for real in your browser. What the model read from each claim was written for the lab.

## 1. Who does what?

You will be designing a *deterministic workflow*, a fixed path drawn in advance, where an AI model does some of the steps but never chooses what comes next.

**The problem:** claims arrive as forms, photos and handwritten notes. A model can read almost anything, so it is tempting to give it every step. But some of the steps are rules, and one of them is a decision someone has to answer for.

**What you control:**

* **Who does each of five steps** - the AI model, ordinary code, or a person.

**What to do:**

1. **Press "Run a day of claims"** with the model doing everything.
2. **Move the steps around** until all three goals are met.

<!-- lab: steps -->

**What it showed:** the model does the reading and writing, code applies the rules, and a person makes the judgment. Many good AI systems in business have this shape.

## 2. Which claims skip the queue?

You will be setting a *confidence threshold*, how sure the model has to be before a claim can go through without a person.

**The problem:** six claims are waiting. Three are simple, and those customers could be paid today. The other three need a person, but one of them looks fine to the model.

**What you control:**

* **How sure the model must be** - by its own estimate.
* **The largest claim** to pay without a person.
* **The policy rule** - whether any problem with the policy goes to a person.

**What to do:**

1. **Press "Run six claims"** and see what gets paid.
2. **Change the settings** until both goals are met.

<!-- lab: route -->

**What it showed:** a model can be very sure and still wrong, because it did not know the policy had lapsed. A set of claims with known answers, like these six, is how you test a setting before you use it.

### Follow one claim, step by step

This shows every step of a claim, with what went in and what came out. Switch on the time-out to see the workflow retry one step without starting again.

<!-- lab: pipeline -->
