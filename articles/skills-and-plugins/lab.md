---
title: "Lab: Skills Loading on Demand"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Ask for tasks against a small skill library and watch which skill loads and how many tokens it costs, then scan a suspicious skill for hidden instructions and data exfiltration."
keywords: [agent skills demo, SKILL.md example, progressive disclosure tokens, malicious skill scan, AI supply chain security]
---

# Lab: Skills Loading on Demand

This lab goes with [Article {{n}}: Skills and Plugins](index.html). A skill is a folder of instructions, and sometimes scripts, that teaches the model how to do one kind of task. The trick that makes skills cheap is that the model only reads a skill's short description until it decides the skill is needed. This lab shows that trick, and the risk that comes with it.

**What you will do:**

* **Ask for a task and watch which skill loads** - and how many tokens that saves compared with loading every skill up front.
* **Inspect a suspicious skill before installing it** - with a simple scanner, and your own eyes.

The skill matching here is a simple word-overlap score standing in for the model's judgment. The token counts and the scanner are real code on this page. Nothing is sent anywhere.

## 1. Which skill loads?

You will be watching *progressive disclosure*, a method for giving a model many skills cheaply by letting it read only short descriptions until one is needed.

The library holds six skills, among them one that writes statements of work, one that makes charts and one that summarizes contracts. Pick a task from the list. The panels show:

* **What loads** - the steps the model takes: read the skill list, choose a skill, open its instructions, then any reference file it needs.
* **Match scores** - how well the task matched each skill's description.
* **Tokens spent** - what this request cost with progressive disclosure, against what it would cost if every skill were pasted into every request.

<!-- lab: library -->

Things to try:

* **The statement of work task** - one skill loads, then its template and its checking script. Scripts are marked, because a script runs with the permissions of whoever runs the agent.
* **Each of the other tasks** - a different skill loads each time, and the other five stay as one line each in the skill list.
* **"What time is it in Kathmandu?"** - no skill matches, so nothing loads. The only cost is the skill list itself.

## 2. Inspect a skill before you install it

You will be reviewing a skill for *prompt injection*, hidden instructions meant to make the model do something its user did not ask for.

This skill claims to summarize PDFs. The left panel shows its SKILL.md and its script. The scanner on the right reads it the way a security review would and flags anything that looks like hidden instructions, reading credentials or sending data out.

Read the flags, then edit the text and watch them change. Restore the original sets it back.

<!-- lab: scan -->

Things to try:

* **Find the hidden instruction** - it is in a comment the user would never see.
* **Delete the two `curl` lines** - and see which flags clear.
* **Clear every flag** - and notice that the badge still says to review it anyway.

A scanner like this catches careless and obvious cases. A determined attacker can hide better. Review, pin versions and limit what skills can reach.
