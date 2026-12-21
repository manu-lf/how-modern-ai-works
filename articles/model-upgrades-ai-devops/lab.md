---
title: "Lab: An Eval Gate for a Model Upgrade"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Swap model versions on a recorded eval set, see which cases changed, set release thresholds and watch the gate pass or block, then step through a canary rollout."
keywords: [LLM eval gate demo, model upgrade regression, AI release gate, canary rollout AI, LLMOps example]
---

# Lab: An Eval Gate for a Model Upgrade

This lab goes with [Article {{n}}: Model Upgrades and AI DevOps](index.html). Changing a model, a prompt or a setting is a release, like changing code. The safe way to ship one is the same too: test the change against a fixed set of real cases, block it if it gets worse, and roll it out a little at a time.

**What you will do:**

* **Test candidate changes against an eval set** - and set the rules that decide whether a change ships.
* **Roll a change out in stages** - and watch an automatic rollback.

The eval results were recorded for the lab. The gate logic and the rollout math are real code on this page. Nothing is sent anywhere.

## 1. The release gate

You will be deciding whether a change is safe to ship using an *eval gate*, a set of known cases that a new model or prompt has to pass first.

The feature reads customer support emails and pulls out the order numbers and refund amounts. Its eval set has twelve sample cases, from a polite refund request to an email in Spanish and one with a prompt injection in the body. Some are marked critical, which means a mistake there is not acceptable.

To use it, pick a candidate change, then set the gate's rules:

* **Minimum pass rate** - the share of cases the candidate must get right.
* **Maximum cost vs current** - how much more expensive per request it may be.
* **Block any regression on a critical case** - any critical case that used to pass and now fails stops the release.

The table shows each case under the current setup and the candidate, and which ones changed.

<!-- lab: gate -->

Things to try:

* **Candidate A, a newer model** - it passes 11 of 12 cases, up from 10, but fails one marked critical, so the release rule blocks it. Look at which one.
* **Candidate B, a prompt asking for more concise answers** - a one-line prompt change that breaks things a person would not expect.
* **Candidate C, a smaller and cheaper model** - it costs less and gets more cases wrong.
* **"Provider updated the alias we use"** - the general model name now points at a newer version. Nobody on your side changed anything, and results still moved. This is why the article recommends pinning model versions.

## 2. Canary rollout

You will be releasing a change with a *canary rollout*, a method that gives it to a small share of users first and pulls it back if errors rise.

Suppose a candidate passed the gate. Candidate A does once you switch off the critical-case check, which means a person has reviewed that regression and accepted it. Now roll it out in stages: first in shadow, where it runs on real traffic but nobody sees its answers, then to 1 percent of users, 10, 50 and everyone.

Set the error rate that should trigger a rollback, then press Next stage. The current setup's error rate is 1.2 percent.

<!-- lab: canary -->

Things to try:

* **Keep the default limit of 2 percent** - errors jump at 50 percent of traffic, and the rollout rolls back automatically.
* **Raise the limit to 3 percent** - it goes all the way. Whether that was right depends on what those errors cost.

Problems that only show up under real traffic are why rollouts are staged. The rollback should be automatic, and it should be practiced.
