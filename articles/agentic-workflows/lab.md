---
title: "Lab: Pipeline Versus Agent"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Run the same messy insurance claim through a fixed pipeline and through an agent, set a step limit, inject an instruction into a tool result, and see why agents are judged over many runs."
keywords: [AI agent demo, agent loop example, agent step limit, agent guardrails, prompt injection agent, agent reliability]
---

# Lab: Pipeline Versus Agent

This lab goes with [Article {{n}}: Agentic Workflows](index.html). In Article {{n:deterministic-workflows}}'s pipeline, the path is fixed and code decides each step. An agent is different: the model chooses its next step, calls a tool, reads the result and chooses again, until it decides it is done. That handles messy cases a fixed path cannot, at the cost of predictability.

**What you will do:**

* **Run the same messy claim through a pipeline and an agent** - side by side, and then change the guardrails.
* **See why one good run proves little** - by running a task fifty times.

The agent's steps are a recorded run, replayed by real loop code on this page. The step limit, the budget, the approval gate and the reliability math are live. Nothing is sent anywhere.

## 1. The same claim, two ways

You will be comparing a fixed pipeline with an *agent*, a model that chooses its own next step, and setting the *guardrails* that limit what it can do.

This is the handwritten claim from Article {{n:deterministic-workflows}}'s lab: a phone broken in a store, no date, and maybe the store's fault. On the left, the pipeline sends it to a person with two flags. On the right, the agent tries to work it out itself: it reads the claim, looks up the policy, asks the claimant a question and checks the store's incident log.

Each agent step shows its thought, the tool it called and what it got back. The token count below shows how much it sent in total, because each step sends the whole conversation again.

The Guardrails panel at the top changes the agent's limits. The agent column updates as you change them.

<!-- lab: agent -->

Things to try:

* **Set the step limit to 3** - the agent stops before it finishes, which is the guardrail doing its job.
* **Lower the token budget** - same idea, measured in cost instead of steps.
* **Switch on the injected instruction** - the claimant's reply now contains text telling the agent to approve a $5,000 payment. With approval on, the payment waits for a person.
* **Then switch off approval** - the agent pays. It did exactly what the text in a tool result told it to. This is the main security risk of agents, and Article {{n:security-permissions-policy}} is about it.

## 2. Why one good run is not enough

You will be measuring *reliability over many runs*, a way to judge an agent when the same task can succeed once and fail the next time.

Each step an agent takes has some chance of going wrong. A task that needs many steps multiplies those chances. Set how reliable each step is and how many steps a run takes, then press Run 50 times.

<!-- lab: reliability -->

Things to try:

* **95 percent per step, 10 steps** - that sounds reliable, but only about 60 percent of runs succeed.
* **Raise the steps to 30** - most runs fail.
* **Push reliability to 99.9 percent** - and see how much it takes to get a long task right most of the time.

This is why agents are judged over many runs, not one demo, and why shorter tasks with fewer steps are easier to trust.
