---
title: "Lab: A Claim Pipeline"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Run an insurance claim intake workflow with LLM steps on three documents, see every node's input and output, and change the confidence threshold and auto-approve limit to watch routing change."
keywords: [LLM workflow demo, claim processing AI, confidence threshold, human review routing, durable execution retry]
---

# Lab: A Claim Pipeline

This lab goes with [Article {{n}}: Deterministic Workflows](index.html). A deterministic workflow is a fixed path drawn in advance, like a flowchart, where some boxes happen to be model calls. The model reads and extracts. Ordinary code decides where the work goes next. That split is what makes the workflow predictable, testable and easy to explain.

**What you will do:**

* **Run one insurance claim through the pipeline** - step by step, seeing what went into and came out of each step.
* **Change the settings and run all three claims at once** - the way you would test a change before making it in production.

The workflow engine, rules and routing are real code on this page. The model outputs for each document were written for the lab, in the shape a schema-checked model step returns. Nothing is sent anywhere.

## 1. Run a claim

You will be running an insurance claim through a *deterministic workflow*, a fixed path where the AI reads the documents and ordinary code decides what happens next.

Three claims are waiting: a car accident with a police report, a burst pipe, and a handwritten note about a phone broken in a store with no date on it. Each row in the run is one step, labelled by who does it: the engine, a model step, the rules or a person. Click "Show input and output" on any row to see exactly what passed through.

To use it, pick a claim. It runs straight away. Then change the settings at the top and watch the route at the bottom change.

* **Confidence threshold** - how sure the extraction step must be before a claim can skip a person.
* **Auto-approve limit** - the largest amount that can be fast-tracked.
* **Policy problems force review** - a rule that sends any claim with a policy issue to a person, whatever the confidence.
* **Extraction times out on the first try** - simulates a failure, so you can see the engine retry one step without starting over.

<!-- lab: pipeline -->

Things to try:

* **The handwritten claim** - with the default settings it goes to a person, with the reasons listed.
* **Lower the threshold below 0.62 and switch off "Policy problems force review"** - the same claim is now fast-tracked. That is the confident wrong answer the article warns about.
* **Switch on the timeout** - the engine retries only the step that failed. The steps before it are not run again.

## 2. All three claims at once

You will be testing your settings on a small *eval set*, a group of cases where the right answer is already known.

This table applies the current settings from section 1 to every claim and compares each route with the correct one. Change a setting above and come back here to see its effect across the batch.

<!-- lab: batch -->

A threshold that looks fine on one claim can be wrong on another. In a real system, this table would be your eval set, run before any setting changes.
