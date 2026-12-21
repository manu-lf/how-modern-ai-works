---
title: "Lab: An Agent on a Budget"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Set the limits an AI agent works within, including one claim that tries to trick it, then make a twelve-step job reliable over fifty runs."
keywords: [AI agent demo, agent loop example, agent step limit, agent guardrails, prompt injection agent, agent reliability]
---

# Lab: An Agent on a Budget

This lab goes with [Article {{n}}: Agentic Workflows](index.html). An agent is a model that chooses its own next step. This lab has two experiments about keeping one useful and under control, and each takes about three minutes.

**What you will do:**

* **Set an agent's limits** - so it finishes the job and does no harm.
* **Make a long job reliable** - when each step sometimes goes wrong.

Both have a hint and a worked solution. The agent's steps are a recording, and the limits that stop it are real code.

## 1. Set the limits

You will be setting *guardrails*, limits the application puts on an agent and that the agent cannot change.

**The problem:** an agent works on claims that don't fit the usual path. Most go well. One customer's message has a hidden instruction to pay $5,000. On another claim, the agent repeats the same search and never stops. With no limits, you find out from the bill.

**What you control:**

* **The most steps** it may take.
* **The most tokens** it may use, which is what you pay for.
* **Approval** - whether a person agrees before anything changes.

**What to do:**

1. **Press "Run three claims"** with almost no limits.
2. **Tighten them** until all three goals are met.

<!-- lab: guard -->

**What it showed:** the step and token limits stop an agent that is stuck. Only approval stopped the one that was tricked. Article {{n:security-permissions-policy}} is about that second kind of trouble.

## 2. Make it work every time

You will be measuring *reliability over many runs*, which matters for agents because the same job can work once and fail the next time.

**The problem:** a job takes 12 steps, and the agent gets each one right nine times in ten. That sounds good. But one wrong step spoils the run, and the chances multiply.

**What you control:**

* **How good the agent is** at each step.
* **How many steps it decides** - ordinary code does the rest.
* **A check after each step** - with one more try if it was wrong.

**What to do:**

1. **Press "Run it 50 times"** and count the misses.
2. **Try a better model first**, up to 98 percent.
3. **Then change the design**, until the goal is met.

<!-- lab: runs -->

**What it showed:** a demo is one run, so it says little. This is a simple model of the problem, and real mistakes are messier, but fewer steps and a check on each one help there too.

### See the same claim done two ways

A fixed workflow and an agent work on the same handwritten claim. Change the limits at the top and the agent's run changes with them.

<!-- lab: agent -->
