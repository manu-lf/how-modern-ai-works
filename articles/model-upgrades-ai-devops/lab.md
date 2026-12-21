---
title: "Lab: Is It Safe to Upgrade?"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Write the rule that decides which of five changes to an AI feature may ship, then plan a release that undoes itself when errors rise."
keywords: [LLM eval gate demo, model upgrade regression, AI release gate, canary rollout AI, LLMOps example]
---

# Lab: Is It Safe to Upgrade?

This lab goes with [Article {{n}}: Model Upgrades and AI DevOps](index.html). It has two experiments with one AI feature, which reads customer emails and picks out order numbers and refund amounts. Each takes about three minutes.

**What you will do:**

* **Write a release rule** - that lets a good change through and stops the others.
* **Plan a release** - that undoes itself if something goes wrong.

Both have a hint and a worked solution. The results were recorded for the lab, and your rules are applied live.

## 1. Which change is safe to ship?

You will be building an *eval gate*, a fixed set of examples with known answers that every change has to pass before customers see it.

**The problem:** five changes are waiting. Some are cheaper, one is a newer model, and one is something your provider did without telling you. Each looks reasonable. You have twelve test emails, and four of them are ones you can't afford to get wrong.

**What you control:**

* **How many emails** it must get right.
* **The critical ones** - whether breaking any of them stops the release.
* **The cost** - the most it may be, compared with today.

**What to do:**

1. **Press "Try five changes"** and see what would go out.
2. **Tighten the rule** until both goals are met.

<!-- lab: rule -->

**What it showed:** a newer model can score higher and still break something you depend on. The change your provider made is the reason to use exact model versions, so nothing moves until you decide.

## 2. Let it undo itself

You will be planning a *canary release*, where a few customers get a new version first and it is taken back if errors rise.

**The problem:** a version can pass every test and still fail with real customers. If everyone gets it at once, everyone gets the problem. Pull it back at the first blip, though, and nothing good ever ships.

**What you control:**

* **Who gets it, and when** - three plans.
* **The error limit** - when to go back by itself.

**What to do:**

1. **Press "Release both versions"** and see who was affected.
2. **Change the plan and the limit** until both goals are met.

<!-- lab: rollout -->

**What it showed:** the small first group kept the damage small, and the limit did the rest. Decide on that limit before the release, when nobody is under pressure.
